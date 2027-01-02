-- FitTrack Phase 23 (v2.3.1): Complete Owner-Scoped Cloud Persistence & Cross-Device Restore
-- Safe to re-run. Run in Supabase SQL Editor after phase22_body_transformations.sql.
-- Does NOT modify, delete, or reset any existing user, profile, workout, nutrition, or progress records.
--
-- What this adds:
--   1. public.user_app_state: permanent per-user cloud store (keyed by (user_id, state_key)) for ALL
--      app data, settings, photos, and history so updating, reinstalling, clearing cache, or logging
--      in from another phone ALWAYS restores the user's exact saved state automatically:
--        - Profile picture (client fit_avatar & trainer fit_tprofile.photo)
--        - Trainer Home banner photo, title, subtitle, and show/hide toggle (fit_tbanner)
--        - Client & Trainer settings & notification preferences
--        - Trainer My Clients mirror, custom Exercise Library (fit_wlib), exercise photos (fit_wimg),
--          schedules, workouts, goals, sessions, reminders, reports, tasks, Progress Tracking & badges
--        - Client Weekly Check-ins, Weekly Goals, My Workout + History + Timer + Calories,
--          Assessments (Body Composition, Body Measurements, Fitness Assessments), Today's Log,
--          Nutrition Log safety backup (meals, targets, water, supplements, habits),
--          Achievements, Points, Streaks & Awards, unit preferences & TDEE history.
--   2. Strict owner-only RLS: each authenticated user can read/write/delete ONLY their own rows.
--   3. Timestamp-safe atomic upsert RPCs (saving one key never touches or overwrites another).

create table if not exists public.user_app_state (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  state_key  text not null check (char_length(state_key) between 1 and 80),
  payload    jsonb not null default '{}'::jsonb,
  client_ts  bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, state_key),
  constraint uas_payload_size check (pg_column_size(payload) <= 2097152)
);

create index if not exists uas_user_updated_idx on public.user_app_state (user_id, updated_at desc);

alter table public.user_app_state enable row level security;

drop policy if exists "read own app state" on public.user_app_state;
create policy "read own app state"
  on public.user_app_state for select to authenticated
  using (user_id = auth.uid());

revoke all on public.user_app_state from public, anon, authenticated;
grant select on public.user_app_state to authenticated;

-- 1. Returns all cloud app-state keys owned by auth.uid().
create or replace function public.get_my_app_state()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_rows jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'state_key',  s.state_key,
    'payload',    s.payload,
    'client_ts',  s.client_ts,
    'updated_at', s.updated_at
  ) order by s.state_key), '[]'::jsonb)
  into v_rows
  from public.user_app_state s
  where s.user_id = v_uid;

  return jsonb_build_object('ok', true, 'items', v_rows);
end $$;

-- 2. Atomically saves one state_key for auth.uid() without overwriting newer cloud edits.
create or replace function public.save_my_app_state(
  p_state_key text,
  p_payload   jsonb,
  p_client_ts bigint default 0
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_key   text := left(btrim(coalesce(p_state_key, '')), 80);
  v_now   timestamptz := clock_timestamp();
  v_nowms bigint := floor(extract(epoch from v_now) * 1000)::bigint;
  v_ts    bigint := greatest(coalesce(p_client_ts, 0), v_nowms);
  v_prev  bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not public.is_account_active(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Account is not active.');
  end if;
  if v_key = '' then
    return jsonb_build_object('ok', false, 'error', 'Invalid state key.');
  end if;
  if p_payload is null then
    return jsonb_build_object('ok', false, 'error', 'Invalid payload.');
  end if;
  if pg_column_size(p_payload) > 2097152 then
    return jsonb_build_object('ok', false, 'error', 'Data exceeds 2 MB cloud limit.');
  end if;

  select s.client_ts into v_prev
  from public.user_app_state s
  where s.user_id = v_uid and s.state_key = v_key;

  if v_prev is not null and coalesce(p_client_ts, 0) > 0 and p_client_ts < v_prev then
    return jsonb_build_object('ok', true, 'skipped', true, 'state_key', v_key, 'client_ts', v_prev, 'updated_at', v_now);
  end if;

  insert into public.user_app_state (user_id, state_key, payload, client_ts, updated_at)
  values (v_uid, v_key, p_payload, v_ts, v_now)
  on conflict (user_id, state_key)
  do update set
    payload    = excluded.payload,
    client_ts  = greatest(public.user_app_state.client_ts, excluded.client_ts),
    updated_at = v_now;

  return jsonb_build_object('ok', true, 'state_key', v_key, 'client_ts', v_ts, 'updated_at', v_now);
end $$;

-- 3. Explicitly deletes one state_key owned by auth.uid() (used only for explicit reset/remove actions).
create or replace function public.delete_my_app_state(p_state_key text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_key text := left(btrim(coalesce(p_state_key, '')), 80);
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not public.is_account_active(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Account is not active.');
  end if;
  delete from public.user_app_state
  where user_id = v_uid and state_key = v_key;

  return jsonb_build_object('ok', true, 'state_key', v_key);
end $$;

revoke all on function
  public.get_my_app_state(),
  public.save_my_app_state(text, jsonb, bigint),
  public.delete_my_app_state(text)
from public, anon;

grant execute on function
  public.get_my_app_state(),
  public.save_my_app_state(text, jsonb, bigint),
  public.delete_my_app_state(text)
to authenticated;
