-- FitTrack Phase 17: Idempotent Notification Status Tracking (prevents duplicate notifications across restarts, logins & devices).
-- Safe to re-run. Run in Supabase SQL Editor after phase9_app_access.sql.
--
-- Status lifecycle (strictly forward-only):
--   pending   -> recorded for the recipient, not yet sent/displayed
--   sent      -> claimed for delivery by a device (prevents concurrent double-delivery)
--   delivered -> successfully displayed to the recipient (never re-sent again)
--   read      -> opened or marked read by the recipient (history preserved)

create table if not exists public.notifications (
  id           uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  event_key    text not null check (char_length(event_key) between 1 and 240),
  title        text not null default 'BT Fit Track' check (char_length(title) <= 200),
  body         text not null default '' check (char_length(body) <= 1000),
  status       text not null default 'pending' check (status in ('pending','sent','delivered','read')),
  meta         jsonb not null default '{}'::jsonb check (pg_column_size(meta) <= 16384),
  created_at   timestamptz not null default now(),
  sent_at      timestamptz,
  delivered_at timestamptz,
  read_at      timestamptz,
  updated_at   timestamptz not null default now(),
  unique (recipient_id, event_key)
);

create index if not exists notifications_recipient_status_idx
  on public.notifications (recipient_id, status, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "read own notifications" on public.notifications;
create policy "read own notifications"
  on public.notifications for select to authenticated
  using (recipient_id = auth.uid());

-- No direct delete or arbitrary status downgrade from clients; all mutations go through SECURITY DEFINER RPCs.
revoke all on public.notifications from anon;
revoke all on public.notifications from authenticated;
grant select on public.notifications to authenticated;

-- Helper ranking for strictly forward-only status transitions.
create or replace function public.notif_status_rank(p_status text) returns int
language sql immutable as $$
  select case p_status
    when 'pending'   then 1
    when 'sent'      then 2
    when 'delivered' then 3
    when 'read'      then 4
    else 0
  end;
$$;

-- 1. Idempotently register candidate notification events for the signed-in user.
-- Existing rows are NEVER reset to pending; returns canonical status for each requested event_key.
create or replace function public.register_notifications(p_items jsonb)
returns table (
  id uuid,
  event_key text,
  status text,
  created_at timestamptz,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz
)
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_keys text[];
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return;
  end if;

  with src as (
    select
      left(trim(coalesce(x->>'event_key', '')), 240) as event_key,
      left(coalesce(x->>'title', 'BT Fit Track'), 200) as title,
      left(coalesce(x->>'body', ''), 1000) as body,
      case when jsonb_typeof(x->'meta') = 'object' then x->'meta' else '{}'::jsonb end as meta,
      case
        when (x->>'status') in ('pending','sent','delivered','read') then x->>'status'
        else 'pending'
      end as init_status
    from jsonb_array_elements(p_items) as x
    where length(trim(coalesce(x->>'event_key', ''))) > 0
  )
  insert into public.notifications (
    recipient_id, event_key, title, body, status, meta,
    sent_at, delivered_at, read_at
  )
  select
    v_uid, s.event_key, s.title, s.body, s.init_status, s.meta,
    case when s.init_status in ('sent','delivered','read') then now() else null end,
    case when s.init_status in ('delivered','read') then now() else null end,
    case when s.init_status = 'read' then now() else null end
  from src s
  on conflict (recipient_id, event_key) do nothing;

  select array_agg(distinct left(trim(coalesce(x->>'event_key', '')), 240))
    into v_keys
  from jsonb_array_elements(p_items) as x
  where length(trim(coalesce(x->>'event_key', ''))) > 0;

  return query
  select n.id, n.event_key, n.status, n.created_at, n.sent_at, n.delivered_at, n.read_at
  from public.notifications n
  where n.recipient_id = v_uid
    and n.event_key = any(v_keys);
end $$;

-- 2. List the signed-in user's notifications (optionally only undelivered pending/sent ones).
create or replace function public.list_my_notifications(
  p_limit int default 200,
  p_only_undelivered boolean default false
)
returns table (
  id uuid,
  event_key text,
  title text,
  body text,
  status text,
  meta jsonb,
  created_at timestamptz,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select
    n.id, n.event_key, n.title, n.body, n.status, n.meta,
    n.created_at, n.sent_at, n.delivered_at, n.read_at
  from public.notifications n
  where n.recipient_id = auth.uid()
    and (not coalesce(p_only_undelivered, false) or n.status in ('pending','sent'))
  order by n.created_at desc
  limit least(greatest(coalesce(p_limit, 200), 1), 500);
$$;

-- 3. Forward-only status transition for one or more event_keys. Never downgrades delivered/read back to pending/sent.
create or replace function public.mark_notifications_status(
  p_event_keys text[],
  p_status text
)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_rank int := public.notif_status_rank(p_status);
  v_cnt int := 0;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if v_rank = 0 then
    raise exception 'Invalid notification status' using errcode = '22023';
  end if;
  if p_event_keys is null or array_length(p_event_keys, 1) is null then
    return 0;
  end if;

  update public.notifications n
  set
    status = p_status,
    sent_at = case
      when v_rank >= 2 then coalesce(n.sent_at, now())
      else n.sent_at
    end,
    delivered_at = case
      when v_rank >= 3 then coalesce(n.delivered_at, now())
      else n.delivered_at
    end,
    read_at = case
      when v_rank >= 4 then coalesce(n.read_at, now())
      else n.read_at
    end,
    updated_at = now()
  where n.recipient_id = v_uid
    and n.event_key = any(p_event_keys)
    and public.notif_status_rank(n.status) < v_rank;

  get diagnostics v_cnt = row_count;
  return v_cnt;
end $$;

-- 4. Mark all notifications for the signed-in user as read (forward-only).
create or replace function public.mark_all_notifications_read()
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_cnt int := 0;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  update public.notifications n
  set
    status = 'read',
    sent_at = coalesce(n.sent_at, now()),
    delivered_at = coalesce(n.delivered_at, now()),
    read_at = coalesce(n.read_at, now()),
    updated_at = now()
  where n.recipient_id = v_uid
    and n.status <> 'read';

  get diagnostics v_cnt = row_count;
  return v_cnt;
end $$;

revoke all on function
  public.notif_status_rank(text),
  public.register_notifications(jsonb),
  public.list_my_notifications(int, boolean),
  public.mark_notifications_status(text[], text),
  public.mark_all_notifications_read()
from public, anon;

grant execute on function
  public.notif_status_rank(text),
  public.register_notifications(jsonb),
  public.list_my_notifications(int, boolean),
  public.mark_notifications_status(text[], text),
  public.mark_all_notifications_read()
to authenticated;
