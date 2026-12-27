-- FitTrack Phase 20 (v2.2.1): Permanent Cloud Storage for Client & Trainer Profiles, Settings & Automatic Name Sync
-- Safe to re-run. Run in Supabase SQL Editor after phase16_direct_trainer_client_connections.sql.
-- Does NOT modify, delete, or reset any existing user, profile, workout, body composition, or progress records.
--
-- What this adds:
--   1. public.user_profile_data: permanent per-user cloud storage (keyed by auth.uid()) for:
--        - basic             (Client Basic Update: fname, lname, cc, mobile, dob, gender, height, weight, startW, targetW, level, lang, country, tz, bc)
--        - lifestyle         (Client Lifestyle Profile: activity level, occupation, sleep/work hours, habits)
--        - health            (Client Health Profile: blood group, BP, HR, diabetes, cholesterol, vitamin deficiency, allergies, meds, injuries, conditions, note)
--        - goals             (Client Daily Goal Set: steps, burn, wmin, water, sleep)
--        - trainer_settings  (Trainer App settings: theme, lang, sound, vibe, push, inactive, remind, weekly)
--        - client_settings   (Client App settings: theme, accent, notification toggles, sound, vib)
--        - ds_settings       (Trainer Daily Workout display settings for clients)
--      Each section has its own independent updated timestamp (*_at) so saving one section NEVER overwrites another.
--   2. Strict RLS:
--        - Users can only read their own row directly.
--        - All writes go through save_my_profile_section() SECURITY DEFINER RPC (checks active auth.uid()).
--        - Actively connected trainers (public.is_live_pair) can read ONLY basic/lifestyle/health/goals via get_client_profile_data().
--   3. Atomic full name sync:
--        - Saving 'basic' with p_full_name automatically updates public.profiles.full_name for auth.uid().
--        - Trainer App my_clients() & list_my_connection_requests() already read live public.profiles.full_name,
--          so Trainer App -> My Clients automatically shows the updated name with the same client ID and history.

create table if not exists public.user_profile_data (
  user_id             uuid primary key references public.profiles(id) on delete cascade,
  basic               jsonb not null default '{}'::jsonb,
  lifestyle           jsonb not null default '{}'::jsonb,
  health              jsonb not null default '{}'::jsonb,
  goals               jsonb not null default '{}'::jsonb,
  trainer_settings    jsonb not null default '{}'::jsonb,
  client_settings     jsonb not null default '{}'::jsonb,
  ds_settings         jsonb not null default '{}'::jsonb,
  basic_at            timestamptz,
  lifestyle_at        timestamptz,
  health_at           timestamptz,
  goals_at            timestamptz,
  trainer_settings_at timestamptz,
  client_settings_at  timestamptz,
  ds_settings_at      timestamptz,
  updated_at          timestamptz not null default now(),
  constraint upd_basic_obj   check (jsonb_typeof(basic) = 'object' and pg_column_size(basic) <= 50000),
  constraint upd_life_obj    check (jsonb_typeof(lifestyle) = 'object' and pg_column_size(lifestyle) <= 50000),
  constraint upd_health_obj  check (jsonb_typeof(health) = 'object' and pg_column_size(health) <= 50000),
  constraint upd_goals_obj   check (jsonb_typeof(goals) = 'object' and pg_column_size(goals) <= 20000),
  constraint upd_tset_obj    check (jsonb_typeof(trainer_settings) = 'object' and pg_column_size(trainer_settings) <= 20000),
  constraint upd_cset_obj    check (jsonb_typeof(client_settings) = 'object' and pg_column_size(client_settings) <= 20000),
  constraint upd_dsset_obj   check (jsonb_typeof(ds_settings) = 'object' and pg_column_size(ds_settings) <= 20000)
);

alter table public.user_profile_data enable row level security;

drop policy if exists "read own profile data" on public.user_profile_data;
create policy "read own profile data"
  on public.user_profile_data for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

revoke all on public.user_profile_data from public, anon, authenticated;
grant select on public.user_profile_data to authenticated;

-- Returns the signed-in user's full cloud profile data plus their authoritative profiles.full_name.
create or replace function public.get_my_profile_data()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_prof public.profiles%rowtype;
  v_data public.user_profile_data%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_prof from public.profiles where id = v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'profile_missing');
  end if;

  select * into v_data from public.user_profile_data where user_id = v_uid;

  return jsonb_build_object(
    'ok',                  true,
    'user_id',             v_prof.id,
    'full_name',           v_prof.full_name,
    'email',               v_prof.email,
    'role',                v_prof.role,
    'basic',               coalesce(v_data.basic, '{}'::jsonb),
    'lifestyle',           coalesce(v_data.lifestyle, '{}'::jsonb),
    'health',              coalesce(v_data.health, '{}'::jsonb),
    'goals',               coalesce(v_data.goals, '{}'::jsonb),
    'trainer_settings',    coalesce(v_data.trainer_settings, '{}'::jsonb),
    'client_settings',     coalesce(v_data.client_settings, '{}'::jsonb),
    'ds_settings',         coalesce(v_data.ds_settings, '{}'::jsonb),
    'basic_at',            v_data.basic_at,
    'lifestyle_at',        v_data.lifestyle_at,
    'health_at',           v_data.health_at,
    'goals_at',            v_data.goals_at,
    'trainer_settings_at', v_data.trainer_settings_at,
    'client_settings_at',  v_data.client_settings_at,
    'ds_settings_at',      v_data.ds_settings_at,
    'updated_at',          v_data.updated_at
  );
end $$;

-- Saves one section atomically for auth.uid() without touching any other section.
-- Rejects empty/invalid payloads and enforces active account status.
-- When p_section = 'basic' and p_full_name is provided, updates public.profiles.full_name atomically.
create or replace function public.save_my_profile_section(
  p_section   text,
  p_data      jsonb,
  p_full_name text default null
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_now  timestamptz := clock_timestamp();
  v_name text := left(btrim(coalesce(p_full_name, '')), 100);
  v_clean jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not public.is_account_active(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Account is not active.');
  end if;
  if p_section not in ('basic', 'lifestyle', 'health', 'goals', 'trainer_settings', 'client_settings', 'ds_settings') then
    return jsonb_build_object('ok', false, 'error', 'Invalid profile section.');
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'Invalid profile payload.');
  end if;

  -- Never store raw photo/audio blobs inside profile JSON columns.
  v_clean := p_data - 'photo' - 'soundFile';

  -- Ensure row exists without overwriting any existing section.
  insert into public.user_profile_data (user_id, updated_at)
  values (v_uid, v_now)
  on conflict (user_id) do nothing;

  if p_section = 'basic' then
    update public.user_profile_data
    set basic = v_clean, basic_at = v_now, updated_at = v_now
    where user_id = v_uid;
    if v_name <> '' then
      update public.profiles
      set full_name = v_name
      where id = v_uid;
    end if;
  elsif p_section = 'lifestyle' then
    update public.user_profile_data
    set lifestyle = v_clean, lifestyle_at = v_now, updated_at = v_now
    where user_id = v_uid;
  elsif p_section = 'health' then
    update public.user_profile_data
    set health = v_clean, health_at = v_now, updated_at = v_now
    where user_id = v_uid;
  elsif p_section = 'goals' then
    update public.user_profile_data
    set goals = v_clean, goals_at = v_now, updated_at = v_now
    where user_id = v_uid;
  elsif p_section = 'trainer_settings' then
    update public.user_profile_data
    set trainer_settings = v_clean, trainer_settings_at = v_now, updated_at = v_now
    where user_id = v_uid;
  elsif p_section = 'client_settings' then
    update public.user_profile_data
    set client_settings = v_clean, client_settings_at = v_now, updated_at = v_now
    where user_id = v_uid;
  elsif p_section = 'ds_settings' then
    update public.user_profile_data
    set ds_settings = v_clean, ds_settings_at = v_now, updated_at = v_now
    where user_id = v_uid;
  end if;

  return jsonb_build_object('ok', true, 'section', p_section, 'updated_at', v_now);
end $$;

-- Updates ONLY the authenticated user's authoritative display name (used by Trainer Personal Info & Client Basic Update).
create or replace function public.update_my_full_name(p_full_name text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_name text := left(btrim(coalesce(p_full_name, '')), 100);
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not public.is_account_active(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Account is not active.');
  end if;
  if v_name = '' then
    return jsonb_build_object('ok', false, 'error', 'Name cannot be empty.');
  end if;

  update public.profiles
  set full_name = v_name
  where id = v_uid;

  return jsonb_build_object('ok', true, 'full_name', v_name);
end $$;

-- Lets an actively approved trainer (public.is_live_pair) read ONLY permitted client sections (never private app settings).
create or replace function public.get_client_profile_data(p_client_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_prof public.profiles%rowtype;
  v_data public.user_profile_data%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not (auth.uid() = p_client_id or public.is_live_pair(p_client_id, auth.uid()) or public.is_admin()) then
    return jsonb_build_object('ok', false, 'error', 'Access denied.');
  end if;

  select * into v_prof from public.profiles where id = p_client_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Client not found.');
  end if;

  select * into v_data from public.user_profile_data where user_id = p_client_id;

  return jsonb_build_object(
    'ok',        true,
    'client_id', v_prof.id,
    'full_name', v_prof.full_name,
    'email',     v_prof.email,
    'basic',     coalesce(v_data.basic, '{}'::jsonb),
    'lifestyle', coalesce(v_data.lifestyle, '{}'::jsonb),
    'health',    coalesce(v_data.health, '{}'::jsonb),
    'goals',     coalesce(v_data.goals, '{}'::jsonb),
    'updated_at', v_data.updated_at
  );
end $$;

-- Allow trainers to read/update their own full_name cleanly via RPC while keeping account_status & role protected.
revoke all on function
  public.get_my_profile_data(),
  public.save_my_profile_section(text, jsonb, text),
  public.update_my_full_name(text),
  public.get_client_profile_data(uuid)
from public, anon;

grant execute on function
  public.get_my_profile_data(),
  public.save_my_profile_section(text, jsonb, text),
  public.update_my_full_name(text),
  public.get_client_profile_data(uuid)
to authenticated;
