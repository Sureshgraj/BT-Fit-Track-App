-- FitTrack Phase 21 (v2.2.3): Permanent Historical Progress Records, One Latest Entry Per Day, & Permanent Review Status
-- Safe to re-run. Run in Supabase SQL Editor after phase20_profile_storage_sync.sql.
-- Does NOT delete, modify, or reset any existing client/trainer records.
--
-- What this adds:
--   1. public.progress_records: permanent cloud store for all 6 sections (log, life, health, comp, meas, assess).
--      Primary key (user_id, section, record_date) guarantees EXACTLY ONE latest entry per day per section!
--      Records are kept permanently until the client explicitly deletes them.
--      Survives app restarts, cache clears, reinstalls, logout/login, device switches, and trainer removal/reconnection.
--   2. public.progress_reviews: permanent trainer review ledger keyed by (client_id, section, record_date).
--      Stores submission_sig (canonical hash of the reviewed payload) so a reviewed submission NEVER reverts to Pending
--      across restarts, logout/login, or devices unless the client submits genuinely new/changed data.
--   3. Strict RLS:
--      - Clients can read/write/delete ONLY their own progress_records.
--      - Actively linked trainers (public.is_live_pair) can READ their client's progress_records and mark reviews via RPC.
--      - Unrelated users cannot access another user's records or reviews.

create table if not exists public.progress_records (
  user_id      uuid not null references public.profiles(id) on delete cascade,
  section      text not null check (section in ('log','life','health','comp','meas','assess')),
  record_date  date not null,
  record_id    text not null,
  payload      jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, section, record_date),
  constraint pr_payload_obj check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 100000)
);

create index if not exists pr_user_sec_date_idx on public.progress_records (user_id, section, record_date desc);

alter table public.progress_records enable row level security;

drop policy if exists "read own or live client progress records" on public.progress_records;
create policy "read own or live client progress records"
  on public.progress_records for select to authenticated
  using (user_id = auth.uid() or public.is_live_pair(user_id, auth.uid()) or public.is_admin());

revoke all on public.progress_records from public, anon, authenticated;
grant select on public.progress_records to authenticated;

create table if not exists public.progress_reviews (
  client_id      uuid not null references public.profiles(id) on delete cascade,
  trainer_id     uuid not null references public.profiles(id) on delete cascade,
  section        text not null check (section in ('log','life','health','comp','meas','assess')),
  record_date    date not null,
  submission_sig text not null,
  note           text not null default '',
  reviewed_at    timestamptz not null default now(),
  primary key (client_id, section, record_date)
);

create index if not exists prv_client_idx on public.progress_reviews (client_id, section, record_date desc);

alter table public.progress_reviews enable row level security;

drop policy if exists "read own or live client progress reviews" on public.progress_reviews;
create policy "read own or live client progress reviews"
  on public.progress_reviews for select to authenticated
  using (client_id = auth.uid() or trainer_id = auth.uid() or public.is_live_pair(client_id, auth.uid()) or public.is_admin());

revoke all on public.progress_reviews from public, anon, authenticated;
grant select on public.progress_reviews to authenticated;

-- 1. Client saves/replaces their single latest entry for a section + date.
create or replace function public.save_progress_record(
  p_section      text,
  p_record_date  date,
  p_record_id    text,
  p_payload      jsonb,
  p_submitted_at timestamptz default null
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_sub timestamptz := coalesce(p_submitted_at, v_now);
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not public.is_account_active(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Account is not active.');
  end if;
  if p_section not in ('log','life','health','comp','meas','assess') then
    return jsonb_build_object('ok', false, 'error', 'Invalid section.');
  end if;
  if p_record_date is null then
    return jsonb_build_object('ok', false, 'error', 'Invalid date.');
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'Invalid payload.');
  end if;

  insert into public.progress_records (user_id, section, record_date, record_id, payload, submitted_at, updated_at)
  values (v_uid, p_section, p_record_date, coalesce(nullif(btrim(p_record_id), ''), p_section || '_' || p_record_date::text), p_payload, v_sub, v_now)
  on conflict (user_id, section, record_date)
  do update set
    record_id    = excluded.record_id,
    payload      = excluded.payload,
    submitted_at = excluded.submitted_at,
    updated_at   = v_now;

  return jsonb_build_object('ok', true, 'section', p_section, 'record_date', p_record_date, 'updated_at', v_now);
end $$;

-- 2. Explicit client deletion (records are otherwise retained permanently).
create or replace function public.delete_progress_record(
  p_section     text,
  p_record_date date
)
returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  delete from public.progress_records
  where user_id = auth.uid() and section = p_section and record_date = p_record_date;
  delete from public.progress_reviews
  where client_id = auth.uid() and section = p_section and record_date = p_record_date;
  return jsonb_build_object('ok', true);
end $$;

-- 3. Client fetches all permanent records + their permanent review statuses.
create or replace function public.get_my_progress_records(p_section text default null)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_recs jsonb;
  v_revs jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'section',      r.section,
    'record_date',  r.record_date,
    'record_id',    r.record_id,
    'payload',      r.payload,
    'submitted_at', r.submitted_at,
    'updated_at',   r.updated_at
  ) order by r.record_date asc, r.updated_at asc), '[]'::jsonb)
  into v_recs
  from public.progress_records r
  where r.user_id = v_uid
    and (p_section is null or r.section = p_section);

  select coalesce(jsonb_agg(jsonb_build_object(
    'section',        v.section,
    'record_date',    v.record_date,
    'submission_sig', v.submission_sig,
    'note',           v.note,
    'reviewed_at',    v.reviewed_at,
    'trainer_id',     v.trainer_id
  ) order by v.record_date asc), '[]'::jsonb)
  into v_revs
  from public.progress_reviews v
  where v.client_id = v_uid
    and (p_section is null or v.section = p_section);

  return jsonb_build_object('ok', true, 'records', v_recs, 'reviews', v_revs);
end $$;

-- 4. Active trainer fetches all permanent records + review statuses for an actively connected client.
create or replace function public.get_client_progress_records(
  p_client_id uuid,
  p_section   text default null
)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_recs jsonb;
  v_revs jsonb;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not (auth.uid() = p_client_id or public.is_live_pair(p_client_id, auth.uid()) or public.is_admin()) then
    return jsonb_build_object('ok', false, 'error', 'Access denied.');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'section',      r.section,
    'record_date',  r.record_date,
    'record_id',    r.record_id,
    'payload',      r.payload,
    'submitted_at', r.submitted_at,
    'updated_at',   r.updated_at
  ) order by r.record_date asc, r.updated_at asc), '[]'::jsonb)
  into v_recs
  from public.progress_records r
  where r.user_id = p_client_id
    and (p_section is null or r.section = p_section);

  select coalesce(jsonb_agg(jsonb_build_object(
    'section',        v.section,
    'record_date',    v.record_date,
    'submission_sig', v.submission_sig,
    'note',           v.note,
    'reviewed_at',    v.reviewed_at,
    'trainer_id',     v.trainer_id
  ) order by v.record_date asc), '[]'::jsonb)
  into v_revs
  from public.progress_reviews v
  where v.client_id = p_client_id
    and (p_section is null or v.section = p_section);

  return jsonb_build_object('ok', true, 'records', v_recs, 'reviews', v_revs);
end $$;

-- 5. Active trainer permanently marks a submission reviewed (prevents duplicate review of the same submission_sig).
create or replace function public.mark_progress_reviewed(
  p_client_id      uuid,
  p_section        text,
  p_record_date    date,
  p_submission_sig text,
  p_note           text default ''
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_tid uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_existing public.progress_reviews%rowtype;
begin
  if v_tid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not public.is_live_pair(p_client_id, v_tid) then
    return jsonb_build_object('ok', false, 'error', 'You are not connected to this client.');
  end if;
  if p_section not in ('log','life','health','comp','meas','assess') then
    return jsonb_build_object('ok', false, 'error', 'Invalid section.');
  end if;
  if p_record_date is null or nullif(btrim(coalesce(p_submission_sig, '')), '') is null then
    return jsonb_build_object('ok', false, 'error', 'Invalid submission reference.');
  end if;

  select * into v_existing
  from public.progress_reviews
  where client_id = p_client_id and section = p_section and record_date = p_record_date;

  if found and v_existing.submission_sig = p_submission_sig then
    return jsonb_build_object(
      'ok',          true,
      'already',     true,
      'reviewed_at', v_existing.reviewed_at,
      'note',        v_existing.note
    );
  end if;

  insert into public.progress_reviews (client_id, trainer_id, section, record_date, submission_sig, note, reviewed_at)
  values (p_client_id, v_tid, p_section, p_record_date, p_submission_sig, left(btrim(coalesce(p_note, '')), 200), v_now)
  on conflict (client_id, section, record_date)
  do update set
    trainer_id     = excluded.trainer_id,
    submission_sig = excluded.submission_sig,
    note           = excluded.note,
    reviewed_at    = v_now;

  return jsonb_build_object('ok', true, 'already', false, 'reviewed_at', v_now, 'note', left(btrim(coalesce(p_note, '')), 200));
end $$;

-- 6. Trainer helper: look up a connected client's UUID from their email (only for active pairs).
create or replace function public.get_my_client_uuid(p_client_email text)
returns uuid
language sql stable security definer set search_path = public as $$
  select p.id
  from public.client_trainer_links l
  join public.profiles p on p.id = l.client_id
  where l.trainer_id = auth.uid()
    and l.ended_at is null
    and lower(p.email) = lower(trim(coalesce(p_client_email, '')))
    and public.is_live_pair(p.id, auth.uid())
  limit 1;
$$;

revoke all on function
  public.save_progress_record(text, date, text, jsonb, timestamptz),
  public.delete_progress_record(text, date),
  public.get_my_progress_records(text),
  public.get_client_progress_records(uuid, text),
  public.mark_progress_reviewed(uuid, text, date, text, text),
  public.get_my_client_uuid(text)
from public, anon;

grant execute on function
  public.save_progress_record(text, date, text, jsonb, timestamptz),
  public.delete_progress_record(text, date),
  public.get_my_progress_records(text),
  public.get_client_progress_records(uuid, text),
  public.mark_progress_reviewed(uuid, text, date, text, text),
  public.get_my_client_uuid(text)
to authenticated;
