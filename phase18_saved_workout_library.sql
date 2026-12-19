-- FitTrack Phase 18: Trainer Saved Workout Library (reusable templates separate from assigned client workouts).
-- Safe to re-run. Run in Supabase SQL Editor after phase9_app_access.sql (and phase14/phase15 for workout sync).
--
-- Privacy & safety guarantees:
--   - Templates belong strictly to trainer_id (clients cannot read/modify a trainer's reusable library).
--   - Individual client assignments continue to live separately in public.shared_items (ds, wsch, assign, plan).
--   - Editing or deleting a saved template NEVER alters or deletes assigned workouts or client workout history.
--   - Partial unique index on (trainer_id, fingerprint) prevents duplicate active templates when saving.

create table if not exists public.saved_workouts (
  id           text primary key check (char_length(id) between 1 and 100),
  trainer_id   uuid not null references public.profiles(id) on delete cascade,
  kind         text not null check (kind in ('workout','weekly')),
  title        text not null check (char_length(title) between 1 and 120),
  muscles      jsonb not null default '[]'::jsonb,
  notes        text not null default '' check (char_length(notes) <= 2000),
  payload      jsonb not null default '{}'::jsonb check (pg_column_size(payload) <= 262144),
  fingerprint  text not null default '' check (char_length(fingerprint) <= 128),
  deleted      boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists saved_workouts_trainer_idx
  on public.saved_workouts (trainer_id, updated_at desc)
  where deleted = false;

create unique index if not exists saved_workouts_trainer_fp_uidx
  on public.saved_workouts (trainer_id, fingerprint)
  where deleted = false and length(fingerprint) > 0;

alter table public.saved_workouts enable row level security;

drop policy if exists "trainer reads own saved workouts" on public.saved_workouts;
create policy "trainer reads own saved workouts"
  on public.saved_workouts for select to authenticated
  using (
    trainer_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      left join public.trainer_profiles tp on tp.user_id = p.id
      where p.id = auth.uid()
        and p.role = 'trainer'
        and p.account_status = 'active'
        and coalesce(tp.status, 'pending') <> 'suspended'
    )
  );

drop policy if exists "trainer inserts own saved workouts" on public.saved_workouts;
create policy "trainer inserts own saved workouts"
  on public.saved_workouts for insert to authenticated
  with check (
    trainer_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      left join public.trainer_profiles tp on tp.user_id = p.id
      where p.id = auth.uid()
        and p.role = 'trainer'
        and p.account_status = 'active'
        and coalesce(tp.status, 'pending') <> 'suspended'
    )
  );

drop policy if exists "trainer updates own saved workouts" on public.saved_workouts;
create policy "trainer updates own saved workouts"
  on public.saved_workouts for update to authenticated
  using (
    trainer_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      left join public.trainer_profiles tp on tp.user_id = p.id
      where p.id = auth.uid()
        and p.role = 'trainer'
        and p.account_status = 'active'
        and coalesce(tp.status, 'pending') <> 'suspended'
    )
  )
  with check (
    trainer_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      left join public.trainer_profiles tp on tp.user_id = p.id
      where p.id = auth.uid()
        and p.role = 'trainer'
        and p.account_status = 'active'
        and coalesce(tp.status, 'pending') <> 'suspended'
    )
  );

create or replace function public.saved_workouts_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists trg_saved_workouts_stamp on public.saved_workouts;
create trigger trg_saved_workouts_stamp
  before insert or update on public.saved_workouts
  for each row execute function public.saved_workouts_stamp();

-- Soft deletes preserve audit safety and prevent accidental history loss.
revoke all on public.saved_workouts from anon;
revoke all on public.saved_workouts from authenticated;
grant select, insert, update on public.saved_workouts to authenticated;
