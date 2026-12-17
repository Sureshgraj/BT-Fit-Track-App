-- FitTrack Phase 10 (step 2 of app integration): data shared between ONE client and THEIR assigned trainer (plans, workouts, logs, check-ins).
-- Safe to re-run. Run after phase9_app_access.sql.
-- Rules: only the client and their currently assigned, verified+active trainer can read or write a pair's rows, while both accounts are active.
-- Admins are intentionally NOT able to read this table (same privacy rule as other fitness data). Rows are never deleted: "deleted" is a flag.
-- When a client is reassigned, the new trainer starts with nothing: rows belong to the (client, trainer) pair.

create table if not exists public.shared_items (
  client_id  uuid not null references public.profiles(id) on delete cascade,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('plan','assign','goals','remind','session','clientrec','comp','wlog','wprog','wchk','prog')),
  item_id    text not null check (char_length(item_id) between 1 and 200),
  data       jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 262144),
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (client_id, trainer_id, kind, item_id)
);
create index if not exists shared_items_trainer_updated on public.shared_items (trainer_id, updated_at);
create index if not exists shared_items_client_updated on public.shared_items (client_id, updated_at);
alter table public.shared_items enable row level security;

-- Is (client, trainer) a live pair? Both accounts active, link current, trainer verified and active.
create or replace function public.is_live_pair(p_client uuid, p_trainer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.client_trainer_links l
    join public.trainer_profiles t on t.user_id = l.trainer_id
    join public.profiles c on c.id = l.client_id
    join public.profiles tp on tp.id = l.trainer_id
    where l.client_id = p_client and l.trainer_id = p_trainer and l.ended_at is null
      and t.status = 'verified' and t.is_active and c.account_status = 'active' and tp.account_status = 'active');
$$;
revoke all on function public.is_live_pair(uuid, uuid) from public, anon;
grant execute on function public.is_live_pair(uuid, uuid) to authenticated;

drop policy if exists "pair reads shared items" on public.shared_items;
create policy "pair reads shared items" on public.shared_items for select to authenticated
  using ((client_id = auth.uid() or trainer_id = auth.uid()) and public.is_live_pair(client_id, trainer_id));

-- Plans, assigned workouts, weekly goals and reminders can only be written by the trainer. The rest by either side of the pair.
drop policy if exists "pair writes shared items" on public.shared_items;
create policy "pair writes shared items" on public.shared_items for insert to authenticated
  with check ((client_id = auth.uid() or trainer_id = auth.uid()) and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec') or trainer_id = auth.uid()));
drop policy if exists "pair updates shared items" on public.shared_items;
create policy "pair updates shared items" on public.shared_items for update to authenticated
  using ((client_id = auth.uid() or trainer_id = auth.uid()) and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec') or trainer_id = auth.uid()))
  with check ((client_id = auth.uid() or trainer_id = auth.uid()) and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec') or trainer_id = auth.uid()));

-- The server decides the time and the author, never the app.
create or replace function public.shared_items_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := clock_timestamp(); new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists trg_shared_items_stamp on public.shared_items;
create trigger trg_shared_items_stamp before insert or update on public.shared_items for each row execute function public.shared_items_stamp();

-- Rows are never deleted through the API.
revoke all on public.shared_items from anon;
revoke all on public.shared_items from authenticated;
grant select, insert, update on public.shared_items to authenticated;
