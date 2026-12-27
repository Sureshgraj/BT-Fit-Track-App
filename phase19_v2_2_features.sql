-- FitTrack Phase 19: V2.2.0 Features (Nutrition Sync/Backups + Achievements & Points + Challenges, Rewards & Leaderboards)
-- Adapted to BT FitTrack's existing Supabase schema (public.profiles.full_name + public.client_trainer_links + public.is_live_pair).
-- Safe to re-run. Run in Supabase SQL Editor after phase16_direct_trainer_client_connections.sql (and phase17/phase18).
-- Does NOT alter or drop your existing profiles, client_trainer_links, trainer_client_requests, shared_items, notifications, or saved_workouts.

create extension if not exists pgcrypto;

-- One row per (client, kind, key). kind = food entries of one day, targets, water, ...
create table if not exists public.nutrition_records (
  client_id  uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('entries','goals','goal_history','goal_meta','feedback','profile','water','water_goal','supplements','habits','plans','plan_history','reports','reminders','chat','coach','adjustments')),
  rec_key    text not null check (rec_key ~ '^[A-Za-z0-9_.:-]{1,64}$'),
  data       jsonb not null check (pg_column_size(data) <= 262144),
  version    integer not null default 1,
  deleted    boolean not null default false,
  device_id  text check (char_length(device_id) <= 64),
  updated_by uuid,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (client_id, kind, rec_key)
);
create index if not exists nutrition_records_pull_idx on public.nutrition_records (client_id, updated_at);

-- Every overwritten version is kept (history is never lost).
create table if not exists public.nutrition_record_history (
  id          bigserial primary key,
  client_id   uuid not null,
  kind        text not null,
  rec_key     text not null,
  version     integer not null,
  data        jsonb not null,
  deleted     boolean not null,
  updated_by  uuid,
  updated_at  timestamptz not null,
  archived_at timestamptz not null default now()
);
create index if not exists nutrition_history_idx on public.nutrition_record_history (client_id, kind, rec_key, version);

create table if not exists public.nutrition_backups (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  summary    jsonb not null default '{}'::jsonb,
  snapshot   jsonb not null check (pg_column_size(snapshot) <= 8388608)
);
create index if not exists nutrition_backups_idx on public.nutrition_backups (client_id, created_at desc);

-- ---------- permission helpers ----------
create or replace function public.is_trainer_of(p_client uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_live_pair(p_client, auth.uid());
$$;
-- What a linked trainer may READ: everything except private chat and reminder settings.
create or replace function public.trainer_can_read(p_kind text) returns boolean
language sql immutable as $$ select p_kind not in ('chat','reminders'); $$;
-- What a linked trainer may WRITE: targets, feedback and target-review decisions only.
create or replace function public.trainer_can_write(p_kind text) returns boolean
language sql immutable as $$ select p_kind in ('goals','goal_history','goal_meta','feedback','adjustments'); $$;

-- ---------- validation (the database never trusts the app) ----------
create or replace function public.nutrition_validate() returns trigger
language plpgsql as $$
declare it jsonb; k text; v numeric; n int;
begin
  if new.client_id is null or new.kind is null then raise exception 'invalid record' using errcode = '22023'; end if;
  if new.kind in ('entries','water','feedback','adjustments','goal_history','plan_history','reports','chat') and jsonb_typeof(new.data) <> 'array' then
    raise exception 'data for % must be an array', new.kind using errcode = '22023'; end if;
  if new.kind in ('goals','goal_meta','profile','water_goal','supplements','habits','plans','reminders','coach') and jsonb_typeof(new.data) not in ('object','number','string') then
    raise exception 'data for % must be an object', new.kind using errcode = '22023'; end if;
  if jsonb_typeof(new.data) = 'array' and jsonb_array_length(new.data) > 2000 then raise exception 'too many items' using errcode = '22023'; end if;
  if new.kind = 'entries' then
    for it in select * from jsonb_array_elements(new.data) loop
      if jsonb_typeof(it) <> 'object' then raise exception 'entry must be an object' using errcode = '22023'; end if;
      foreach k in array array['kcal','p','c','f','fb','g'] loop
        if it ? k then
          if jsonb_typeof(it->k) <> 'number' then raise exception 'entry % must be a number', k using errcode = '22023'; end if;
          v := (it->>k)::numeric;
          if v < 0 or v > 20000 then raise exception 'entry % out of range', k using errcode = '22023'; end if;
        end if;
      end loop;
      if char_length(coalesce(it->>'name','')) > 120 then raise exception 'entry name too long' using errcode = '22023'; end if;
    end loop;
  end if;
  if new.kind = 'goals' and jsonb_typeof(new.data) = 'object' and not new.deleted then
    if not (new.data ? 'kcal') or (new.data->>'kcal')::numeric not between 800 and 8000 then raise exception 'calorie target out of range' using errcode = '22023'; end if;
    foreach k in array array['p','c','f','fb'] loop
      if new.data ? k and (new.data->>k)::numeric not between 0 and 1000 then raise exception 'target % out of range', k using errcode = '22023'; end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists nutrition_validate_trg on public.nutrition_records;
create trigger nutrition_validate_trg before insert or update on public.nutrition_records
  for each row execute function public.nutrition_validate();

-- Archive the previous version before every overwrite.
create or replace function public.nutrition_archive() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.nutrition_record_history (client_id, kind, rec_key, version, data, deleted, updated_by, updated_at)
  values (old.client_id, old.kind, old.rec_key, old.version, old.data, old.deleted, old.updated_by, old.updated_at);
  return new;
end $$;
drop trigger if exists nutrition_archive_trg on public.nutrition_records;
create trigger nutrition_archive_trg before update on public.nutrition_records
  for each row execute function public.nutrition_archive();

-- ---------- Row Level Security ----------
alter table public.nutrition_records         enable row level security;
alter table public.nutrition_record_history  enable row level security;
alter table public.nutrition_backups         enable row level security;

-- no insert/update/delete policies: links are created and removed only by the functions below, on behalf of the client.

drop policy if exists nr_select on public.nutrition_records;
create policy nr_select on public.nutrition_records for select to authenticated
  using (client_id = auth.uid() or (public.is_trainer_of(client_id) and public.trainer_can_read(kind)));
drop policy if exists nr_insert on public.nutrition_records;
create policy nr_insert on public.nutrition_records for insert to authenticated
  with check (client_id = auth.uid() or (public.is_trainer_of(client_id) and public.trainer_can_write(kind)));
drop policy if exists nr_update on public.nutrition_records;
create policy nr_update on public.nutrition_records for update to authenticated
  using (client_id = auth.uid() or (public.is_trainer_of(client_id) and public.trainer_can_write(kind)))
  with check (client_id = auth.uid() or (public.is_trainer_of(client_id) and public.trainer_can_write(kind)));
-- no delete policy: records are soft-deleted (deleted = true) so history is preserved.

drop policy if exists nh_select on public.nutrition_record_history;
create policy nh_select on public.nutrition_record_history for select to authenticated using (client_id = auth.uid());

drop policy if exists nb_all on public.nutrition_backups;
create policy nb_all on public.nutrition_backups for all to authenticated using (client_id = auth.uid()) with check (client_id = auth.uid());

-- Table privileges: signed-in users only, and only what the policies allow.
revoke all on public.nutrition_records, public.nutrition_record_history, public.nutrition_backups from anon, public;
grant select on public.nutrition_record_history to authenticated;
grant select, insert, update on public.nutrition_records to authenticated;
grant select, insert, delete on public.nutrition_backups to authenticated;
grant usage on sequence public.nutrition_record_history_id_seq to authenticated;

-- ---------- API functions (SECURITY INVOKER: RLS still applies to every call) ----------
create or replace function public.ensure_profile(p_name text, p_role text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return jsonb_build_object('id', me.id, 'email', me.email, 'name', coalesce(me.full_name, ''), 'role', me.role);
end $$;

-- Links are managed by BT FitTrack Phase 16 (direct connection requests + approval + removal).
create or replace function public.link_trainer(p_email text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return jsonb_build_object('ok', false, 'error', 'Use BT FitTrack trainer connection requests to link a trainer.');
end $$;

create or replace function public.unlink_trainer() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return public.remove_my_trainer();
end $$;

create or replace function public.my_links() returns table (other_id uuid, email text, name text, role text)
language sql stable security definer set search_path = public as $$
  select p.id, p.email, coalesce(p.full_name, p.email), p.role
  from public.profiles p
  where p.id <> auth.uid()
    and (
      exists (
        select 1 from public.client_trainer_links l
        where l.trainer_id = auth.uid() and l.client_id = p.id and l.ended_at is null
          and public.is_live_pair(p.id, auth.uid())
      )
      or exists (
        select 1 from public.client_trainer_links l
        where l.client_id = auth.uid() and l.trainer_id = p.id and l.ended_at is null
          and public.is_live_pair(auth.uid(), p.id)
      )
    );
$$;
create or replace function public.upsert_record(p_client uuid, p_kind text, p_key text, p_data jsonb,
                                                p_base integer default 0, p_device text default null, p_deleted boolean default false)
returns jsonb language plpgsql security invoker as $$
declare cur public.nutrition_records; n integer; me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into cur from public.nutrition_records where client_id = p_client and kind = p_kind and rec_key = p_key for update;
  if found then
    if cur.version <> coalesce(p_base, 0) then
      return jsonb_build_object('ok', false, 'conflict', true, 'version', cur.version, 'data', cur.data, 'deleted', cur.deleted, 'updated_at', cur.updated_at);
    end if;
    update public.nutrition_records set data = p_data, deleted = coalesce(p_deleted, false), version = cur.version + 1,
           device_id = p_device, updated_by = me, updated_at = clock_timestamp()
     where client_id = p_client and kind = p_kind and rec_key = p_key;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'permission denied for this record' using errcode = '42501'; end if;
    return jsonb_build_object('ok', true, 'version', cur.version + 1);
  end if;
  begin
    insert into public.nutrition_records (client_id, kind, rec_key, data, version, deleted, device_id, updated_by)
    values (p_client, p_kind, p_key, p_data, 1, coalesce(p_deleted, false), p_device, me);
  exception when unique_violation then
    -- row exists but is not visible to this user
    raise exception 'permission denied for this record' using errcode = '42501';
  end;
  return jsonb_build_object('ok', true, 'version', 1);
end $$;

create or replace function public.pull_records(p_since timestamptz default 'epoch', p_clients uuid[] default null, p_limit integer default 1000)
returns table (client_id uuid, kind text, rec_key text, data jsonb, version integer, deleted boolean, updated_at timestamptz, updated_text text)
language sql stable security invoker as $$
  select r.client_id, r.kind, r.rec_key, r.data, r.version, r.deleted, r.updated_at, to_char(r.updated_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
  from public.nutrition_records r
  where r.updated_at >= p_since and (p_clients is null or r.client_id = any(p_clients))
  order by r.updated_at, r.client_id, r.kind, r.rec_key
  limit least(greatest(p_limit, 1), 2000);
$$;

create or replace function public.save_backup(p_snapshot jsonb, p_summary jsonb default '{}'::jsonb) returns jsonb
language plpgsql security invoker as $$
declare nid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  insert into public.nutrition_backups (client_id, summary, snapshot) values (auth.uid(), coalesce(p_summary,'{}'::jsonb), p_snapshot) returning id into nid;
  delete from public.nutrition_backups where client_id = auth.uid()
    and id not in (select id from public.nutrition_backups where client_id = auth.uid() order by created_at desc limit 30);
  return jsonb_build_object('ok', true, 'id', nid);
end $$;
create or replace function public.list_backups() returns table (id uuid, created_at timestamptz, summary jsonb)
language sql stable security invoker as $$
  select b.id, b.created_at, b.summary from public.nutrition_backups b where b.client_id = auth.uid() order by b.created_at desc limit 30;
$$;
create or replace function public.get_backup(p_id uuid) returns jsonb
language sql stable security invoker as $$ select b.snapshot from public.nutrition_backups b where b.id = p_id and b.client_id = auth.uid(); $$;

-- Only signed-in users may call the API functions.
do $$ declare f text; begin
  foreach f in array array[
    'ensure_profile(text,text)','link_trainer(text)','unlink_trainer()','my_links()',
    'upsert_record(uuid,text,text,jsonb,integer,text,boolean)','pull_records(timestamptz,uuid[],integer)',
    'save_backup(jsonb,jsonb)','list_backups()','get_backup(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- =====================================================================
-- Achievements & Rewards (Phase 1): trainer awards -> client
-- Writes go ONLY through the functions below (no insert/update/delete policies).
--   * only a trainer who is linked to the client can award; only the awarding trainer can remove an award
--   * a client can only mark their own awards as seen
--   * awards are never hard-deleted (removal = revoked_at), so history is kept
-- =====================================================================
create table if not exists public.achievement_awards (
  id          uuid primary key,
  client_id   uuid not null references public.profiles(id) on delete cascade,
  trainer_id  uuid not null references public.profiles(id) on delete cascade,
  trainer_name text not null default '' check (char_length(trainer_name) <= 80),
  kind        text not null check (kind in ('badge','custom','certificate','reward')),
  badge_key   text check (badge_key is null or badge_key ~ '^[a-z_]{1,32}$'),
  title       text not null check (char_length(title) between 1 and 80),
  message     text not null default '' check (char_length(message) <= 600),
  reward_text text not null default '' check (char_length(reward_text) <= 200),
  icon        text not null default '' check (char_length(icon) <= 16),
  awarded_on  date not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default clock_timestamp(),
  revoked_at  timestamptz,
  seen_at     timestamptz
);
create index if not exists achievement_awards_client_idx  on public.achievement_awards (client_id, updated_at);
create index if not exists achievement_awards_trainer_idx on public.achievement_awards (trainer_id, updated_at);
alter table public.achievement_awards enable row level security;
drop policy if exists aa_select on public.achievement_awards;
create policy aa_select on public.achievement_awards for select to authenticated
  using (client_id = auth.uid() or trainer_id = auth.uid());
revoke all on public.achievement_awards from anon, public;
grant select on public.achievement_awards to authenticated;

create or replace function public.award_achievement(p_id uuid, p_client uuid, p_kind text, p_badge_key text, p_title text,
  p_message text, p_reward text, p_icon text, p_date date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; ex public.achievement_awards;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.role <> 'trainer' then raise exception 'only trainers can award achievements' using errcode = '42501'; end if;
  if not public.is_trainer_of(p_client) then raise exception 'this client has not linked you' using errcode = '42501'; end if;
  if p_date is null or p_date > (current_date + 1) then raise exception 'invalid date' using errcode = '22023'; end if;
  select * into ex from public.achievement_awards where id = p_id;
  if found then                                   -- idempotent replay (same trainer + client only)
    if ex.trainer_id <> me.id or ex.client_id <> p_client then raise exception 'permission denied for this award' using errcode = '42501'; end if;
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;
  insert into public.achievement_awards (id, client_id, trainer_id, trainer_name, kind, badge_key, title, message, reward_text, icon, awarded_on)
  values (p_id, p_client, me.id, coalesce(me.full_name, me.email), p_kind, nullif(p_badge_key,''), btrim(p_title), coalesce(p_message,''), coalesce(p_reward,''), coalesce(p_icon,''), p_date);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.revoke_achievement(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.achievement_awards set revoked_at = coalesce(revoked_at, now()), updated_at = clock_timestamp()
   where id = p_id and trainer_id = auth.uid();
  get diagnostics n = row_count;
  if n = 0 then raise exception 'permission denied for this award' using errcode = '42501'; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.mark_achievements_seen(p_ids uuid[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.achievement_awards set seen_at = now(), updated_at = clock_timestamp()
   where client_id = auth.uid() and seen_at is null and id = any(p_ids);
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'n', n);
end $$;

create or replace function public.pull_achievements(p_since timestamptz default 'epoch')
returns table (id uuid, client_id uuid, trainer_id uuid, trainer_name text, kind text, badge_key text, title text, message text,
               reward_text text, icon text, awarded_on text, created_ms bigint, revoked boolean, seen boolean, updated_text text)
language sql stable security invoker as $$
  select a.id, a.client_id, a.trainer_id, a.trainer_name, a.kind, a.badge_key, a.title, a.message, a.reward_text, a.icon,
         a.awarded_on::text, (extract(epoch from a.created_at) * 1000)::bigint, a.revoked_at is not null, a.seen_at is not null,
         to_char(a.updated_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
  from public.achievement_awards a
  where a.updated_at >= p_since and (a.client_id = auth.uid() or a.trainer_id = auth.uid())
  order by a.updated_at limit 2000;
$$;

do $$ declare f text; begin
  foreach f in array array[
    'award_achievement(uuid,uuid,text,text,text,text,text,text,date)','revoke_achievement(uuid)',
    'mark_achievements_seen(uuid[])','pull_achievements(timestamptz)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- =====================================================================
-- Achievements & Rewards (Phase 2): automatic achievements + points
--   * the app reports ACTIVITY EVENTS (verified completions only) through submit_activity()
--   * the SERVER validates them and calculates points + badges from the rule tables below
--   * nobody can write points / unlocks directly: only recalc_client() (internal) and award_bonus_points() (linked trainer)
--   * duplicates are impossible: unique (client, kind, key) for events, unique (client, dedupe_key) for points,
--     primary key (client, badge_key) for unlocks
--   * rules are DATA (achievement_rules / points_rules): change a row to change a rule, no app update needed
-- =====================================================================
create table if not exists public.achievement_rules (
  badge_key text primary key check (badge_key ~ '^[a-z_]{1,32}$'),
  title text not null, description text not null default '', icon text not null default '',
  metric text not null check (metric in ('workouts_total','streak','month_workouts','weekly_goal','assessments_all','improvement','milestone')),
  params jsonb not null default '{}'::jsonb, active boolean not null default true, sort int not null default 0
);
create table if not exists public.points_rules (
  activity text primary key check (activity in ('workout','weekly_goal','streak','assessment','monthly')),
  points int not null check (points between 0 and 1000), params jsonb not null default '{}'::jsonb, active boolean not null default true
);
insert into public.achievement_rules (badge_key,title,description,icon,metric,params,sort) values
 ('first_workout','First Workout','Complete your first workout',E'\U0001F4AA','workouts_total','{"n":1}',1),
 ('workout_champion','Workout Champion','Complete 10 workouts',E'\U0001F3C6','workouts_total','{"n":10}',2),
 ('fitness_enthusiast','Fitness Enthusiast','Complete 25 workouts',E'\U0001F525','workouts_total','{"n":25}',3),
 ('consistency_star','Consistency Star','Work out 7 days in a row',E'\u2B50','streak','{"days":7}',4),
 ('monthly_champion','Monthly Champion','Complete 20 workouts in a month',E'\U0001F4C5','month_workouts','{"n":20}',5),
 ('weekly_goal_champion','Weekly Goal Champion','Complete the weekly goal your trainer set',E'\U0001F947','weekly_goal','{"n":1}',6),
 ('goal_crusher','Goal Crusher','Complete 3 weekly goals',E'\U0001F3AF','weekly_goal','{"n":3}',7),
 ('assessment_pro','Assessment Pro','Complete all three assessments',E'\U0001F4CB','assessments_all','{}',8),
 ('transformation_pro','Transformation Pro','Measurable body improvement',E'\U0001F98B','improvement','{"bf_drop":2,"fm_drop":2,"waist_drop":3}',9),
 ('milestone_achiever','Milestone Achiever','Reach a personal fitness milestone',E'\U0001F3C1','milestone','{"goal_pct":50,"workouts":50}',10)
on conflict (badge_key) do nothing;
insert into public.points_rules (activity,points,params) values
 ('workout',10,'{}'),('weekly_goal',50,'{}'),('streak',50,'{"days":7}'),('assessment',20,'{}'),('monthly',100,'{"n":20}')
on conflict (activity) do nothing;
-- migration for databases created before "Weekly Goal Champion": only touches rows still at their old defaults
update public.achievement_rules set description = 'Complete 3 weekly goals', params = '{"n":3}', sort = 7 where badge_key = 'goal_crusher' and params = '{"n":1}'::jsonb;
update public.achievement_rules set sort = 8 where badge_key = 'assessment_pro' and sort = 7;
update public.achievement_rules set sort = 9 where badge_key = 'transformation_pro' and sort = 8;
update public.achievement_rules set sort = 10 where badge_key = 'milestone_achiever' and sort = 9;
update public.points_rules set points = 50 where activity = 'weekly_goal' and points = 25;

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('workout','weekly_goal','assess_fitness','assess_comp','assess_meas','weight')),
  ekey text not null check (ekey ~ '^[A-Za-z0-9_.:-]{1,80}$'),
  event_date date not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (client_id, kind, ekey)
);
create table if not exists public.points_ledger (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  dedupe_key text not null check (char_length(dedupe_key) between 1 and 120),
  source text not null check (source in ('workout','weekly_goal','streak','assessment','monthly','bonus')),
  points int not null check (points between 0 and 1000),
  title text not null check (char_length(title) <= 120),
  note text not null default '' check (char_length(note) <= 300),
  trainer_id uuid references public.profiles(id) on delete set null,
  trainer_name text not null default '' check (char_length(trainer_name) <= 80),
  occurred_on date not null,
  created_at timestamptz not null default clock_timestamp(),
  unique (client_id, dedupe_key)
);
create table if not exists public.achievement_unlocks (
  client_id uuid not null references public.profiles(id) on delete cascade,
  badge_key text not null references public.achievement_rules(badge_key),
  unlocked_on date not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (client_id, badge_key)
);
create index if not exists points_ledger_client_idx on public.points_ledger (client_id, created_at);
create index if not exists achievement_unlocks_client_idx on public.achievement_unlocks (client_id, created_at);
create index if not exists activity_events_client_idx on public.activity_events (client_id, kind, event_date);

alter table public.achievement_rules enable row level security; alter table public.points_rules enable row level security;
alter table public.activity_events enable row level security; alter table public.points_ledger enable row level security; alter table public.achievement_unlocks enable row level security;
drop policy if exists ar_select on public.achievement_rules; create policy ar_select on public.achievement_rules for select to authenticated using (true);
drop policy if exists pr_select on public.points_rules;      create policy pr_select on public.points_rules      for select to authenticated using (true);
drop policy if exists ae_select on public.activity_events;   create policy ae_select on public.activity_events   for select to authenticated using (client_id = auth.uid());
drop policy if exists pl_select on public.points_ledger;     create policy pl_select on public.points_ledger     for select to authenticated using (client_id = auth.uid() or public.is_trainer_of(client_id));
drop policy if exists au_select on public.achievement_unlocks; create policy au_select on public.achievement_unlocks for select to authenticated using (client_id = auth.uid() or public.is_trainer_of(client_id));
revoke all on public.achievement_rules, public.points_rules, public.activity_events, public.points_ledger, public.achievement_unlocks from anon, public;
grant select on public.achievement_rules, public.points_rules, public.activity_events, public.points_ledger, public.achievement_unlocks to authenticated;

-- internal: recalculates one client's base points and badges from their stored events (Phase 3 wraps it as recalc_client). Not callable from the API.
create or replace function public.recalc_client_base(p_c uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_pts int; v_n int; r record; v_d date; v_a date; v_b date; v_c date;
        f_bf numeric; l_bf numeric; f_fm numeric; l_fm numeric; f_w numeric; l_w numeric; ld date; wd date; v_prog numeric; v_sw numeric; v_tw numeric; v_cw numeric;
begin
  select points into v_pts from points_rules where activity = 'workout' and active;
  if found then insert into points_ledger (client_id,dedupe_key,source,points,title,occurred_on)
    select p_c, 'wo:' || ekey, 'workout', v_pts, 'Completed a workout', event_date from activity_events where client_id = p_c and kind = 'workout' on conflict (client_id,dedupe_key) do nothing; end if;
  select points into v_pts from points_rules where activity = 'weekly_goal' and active;
  if found then insert into points_ledger (client_id,dedupe_key,source,points,title,occurred_on)
    select p_c, 'wg:' || ekey, 'weekly_goal', v_pts, 'Weekly Goal Champion: weekly goal completed', event_date from activity_events where client_id = p_c and kind = 'weekly_goal' on conflict (client_id,dedupe_key) do nothing; end if;
  select points into v_pts from points_rules where activity = 'assessment' and active;
  if found then insert into points_ledger (client_id,dedupe_key,source,points,title,occurred_on)
    select p_c, 'as:' || wk, 'assessment', v_pts, 'Completed a fitness assessment', d from (select to_char(event_date,'IYYY-IW') wk, min(event_date) d from activity_events where client_id = p_c and kind = 'assess_fitness' group by 1) x on conflict (client_id,dedupe_key) do nothing; end if;
  select points, coalesce((params->>'days')::int, 7) into v_pts, v_n from points_rules where activity = 'streak' and active;
  if found then insert into points_ledger (client_id,dedupe_key,source,points,title,occurred_on)
    select p_c, 'st7:' || isl.s::text || ':' || k, 'streak', v_pts, v_n || '-day workout streak', isl.s + (k * v_n - 1)
    from (select min(d) s, count(*)::int len from (select d, d - (row_number() over (order by d))::int g from (select distinct event_date d from activity_events where client_id = p_c and kind = 'workout') a) b group by g) isl
    cross join lateral generate_series(1, isl.len / v_n) k on conflict (client_id,dedupe_key) do nothing; end if;
  select points, coalesce((params->>'n')::int, 20) into v_pts, v_n from points_rules where activity = 'monthly' and active;
  if found then insert into points_ledger (client_id,dedupe_key,source,points,title,occurred_on)
    select p_c, 'mo:' || m, 'monthly', v_pts, 'Monthly target: ' || v_n || ' workouts', d
    from (select to_char(event_date,'YYYY-MM') m, (array_agg(event_date order by event_date, ekey))[v_n] d from activity_events where client_id = p_c and kind = 'workout' group by 1 having count(*) >= v_n) x on conflict (client_id,dedupe_key) do nothing; end if;

  for r in select * from achievement_rules where active loop
    v_d := null;
    if r.metric = 'workouts_total' then
      select (array_agg(event_date order by event_date, ekey))[(r.params->>'n')::int] into v_d from activity_events where client_id = p_c and kind = 'workout';
    elsif r.metric = 'streak' then
      v_n := coalesce((r.params->>'days')::int, 7);
      select min(isl.s + (v_n - 1)) into v_d from (select min(d) s, count(*)::int len from (select d, d - (row_number() over (order by d))::int g from (select distinct event_date d from activity_events where client_id = p_c and kind = 'workout') a) b group by g) isl where isl.len >= v_n;
    elsif r.metric = 'month_workouts' then
      v_n := coalesce((r.params->>'n')::int, 20);
      select min(d) into v_d from (select (array_agg(event_date order by event_date, ekey))[v_n] d from activity_events where client_id = p_c and kind = 'workout' group by to_char(event_date,'YYYY-MM') having count(*) >= v_n) x;
    elsif r.metric = 'weekly_goal' then
      select (array_agg(event_date order by event_date, ekey))[coalesce((r.params->>'n')::int, 1)] into v_d from activity_events where client_id = p_c and kind = 'weekly_goal';
    elsif r.metric = 'assessments_all' then
      select min(event_date) into v_a from activity_events where client_id = p_c and kind = 'assess_fitness';
      select min(event_date) into v_b from activity_events where client_id = p_c and kind = 'assess_comp';
      select min(event_date) into v_c from activity_events where client_id = p_c and kind = 'assess_meas';
      if v_a is not null and v_b is not null and v_c is not null then v_d := greatest(v_a, v_b, v_c); end if;
    elsif r.metric = 'improvement' then
      select (payload->>'bf')::numeric into f_bf from activity_events where client_id = p_c and kind = 'assess_comp' order by event_date, ekey limit 1;
      select (payload->>'bf')::numeric, event_date into l_bf, ld from activity_events where client_id = p_c and kind = 'assess_comp' order by event_date desc, ekey desc limit 1;
      select (payload->>'fm')::numeric into f_fm from activity_events where client_id = p_c and kind = 'assess_comp' order by event_date, ekey limit 1;
      select (payload->>'fm')::numeric into l_fm from activity_events where client_id = p_c and kind = 'assess_comp' order by event_date desc, ekey desc limit 1;
      if (select count(*) from activity_events where client_id = p_c and kind = 'assess_comp') >= 2 and ((f_bf - l_bf) >= (r.params->>'bf_drop')::numeric or (f_fm - l_fm) >= (r.params->>'fm_drop')::numeric) then v_d := ld; end if;
      select (payload->>'waist')::numeric into f_w from activity_events where client_id = p_c and kind = 'assess_meas' order by event_date, ekey limit 1;
      select (payload->>'waist')::numeric, event_date into l_w, wd from activity_events where client_id = p_c and kind = 'assess_meas' order by event_date desc, ekey desc limit 1;
      if (select count(*) from activity_events where client_id = p_c and kind = 'assess_meas') >= 2 and (f_w - l_w) >= (r.params->>'waist_drop')::numeric then v_d := case when v_d is null then wd else greatest(v_d, wd) end; end if;
    elsif r.metric = 'milestone' then
      select (payload->>'w')::numeric, (payload->>'sw')::numeric, (payload->>'tw')::numeric, event_date into v_cw, v_sw, v_tw, ld from activity_events where client_id = p_c and kind = 'weight' order by event_date desc, ekey desc limit 1;
      if v_sw is not null and v_tw is not null and v_sw <> v_tw then
        v_prog := (v_sw - v_cw) / (v_sw - v_tw) * 100;
        if v_prog >= (r.params->>'goal_pct')::numeric then v_d := ld; end if;
      end if;
      select (array_agg(event_date order by event_date, ekey))[(r.params->>'workouts')::int] into wd from activity_events where client_id = p_c and kind = 'workout';
      if wd is not null then v_d := case when v_d is null then wd else least(v_d, wd) end; end if;
    end if;
    if v_d is not null then insert into achievement_unlocks (client_id, badge_key, unlocked_on) values (p_c, r.badge_key, v_d) on conflict (client_id, badge_key) do nothing; end if;
  end loop;
end $$;
revoke all on function public.recalc_client_base(uuid) from public, anon, authenticated;

create or replace function public.submit_activity(p_events jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; e jsonb; k text; d date; ok int := 0; bad int := 0; pl jsonb; n int;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.role <> 'client' then raise exception 'only clients report their own activity' using errcode = '42501'; end if;
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 300 then raise exception 'invalid events' using errcode = '22023'; end if;
  select count(*) into n from activity_events where client_id = me.id; if n > 6000 then raise exception 'activity limit reached' using errcode = '22023'; end if;
  for e in select * from jsonb_array_elements(p_events) loop
    begin
      k := e->>'kind'; d := (e->>'d')::date; pl := coalesce(e->'p', '{}'::jsonb);
      if k not in ('workout','weekly_goal','assess_fitness','assess_comp','assess_meas','weight') or (e->>'key') !~ '^[A-Za-z0-9_.:-]{1,80}$' or d > current_date + 1 or d < current_date - 800 or jsonb_typeof(pl) <> 'object' then bad := bad + 1; continue; end if;
      if k = 'assess_comp' and not ((pl->>'bf') is not null and (pl->>'bf')::numeric between 1 and 70 and coalesce((pl->>'fm')::numeric, 0) between 0 and 250) then bad := bad + 1; continue; end if;
      if k = 'assess_meas' and not ((pl->>'waist') is not null and (pl->>'waist')::numeric between 30 and 250) then bad := bad + 1; continue; end if;
      if k = 'weight' and not ((pl->>'w')::numeric between 20 and 400 and (pl->>'sw')::numeric between 20 and 400 and (pl->>'tw')::numeric between 20 and 400) then bad := bad + 1; continue; end if;
      if k = 'weight' then
        insert into activity_events (client_id, kind, ekey, event_date, payload) values (me.id, k, 'cur', d, jsonb_build_object('w',(pl->>'w')::numeric,'sw',(pl->>'sw')::numeric,'tw',(pl->>'tw')::numeric))
        on conflict (client_id, kind, ekey) do update set event_date = excluded.event_date, payload = excluded.payload;
      else
        insert into activity_events (client_id, kind, ekey, event_date, payload) values (me.id, k, e->>'key', d,
          case k when 'assess_comp' then jsonb_build_object('bf',(pl->>'bf')::numeric,'fm',coalesce((pl->>'fm')::numeric,0)) when 'assess_meas' then jsonb_build_object('waist',(pl->>'waist')::numeric) else '{}'::jsonb end)
        on conflict (client_id, kind, ekey) do nothing;
      end if;
      ok := ok + 1;
    exception when others then bad := bad + 1; end;
  end loop;
  perform public.recalc_client(me.id);
  return jsonb_build_object('ok', true, 'accepted', ok, 'rejected', bad);
end $$;

create or replace function public.award_bonus_points(p_id uuid, p_client uuid, p_points int, p_message text, p_date date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; tot int;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.role <> 'trainer' then raise exception 'only trainers can award bonus points' using errcode = '42501'; end if;
  if not public.is_trainer_of(p_client) then raise exception 'this client has not linked you' using errcode = '42501'; end if;
  if p_points is null or p_points < 1 or p_points > 500 then raise exception 'bonus points must be between 1 and 500' using errcode = '22023'; end if;
  if p_message is null or char_length(btrim(p_message)) < 1 or char_length(p_message) > 300 then raise exception 'a short message is required' using errcode = '22023'; end if;
  if p_date is null or p_date > current_date + 1 then raise exception 'invalid date' using errcode = '22023'; end if;
  select coalesce(sum(points), 0) into tot from points_ledger where client_id = p_client and source = 'bonus' and trainer_id = me.id and created_at > now() - interval '1 day';
  if tot + p_points > 1000 then raise exception 'daily bonus limit reached' using errcode = '42501'; end if;
  insert into points_ledger (client_id, dedupe_key, source, points, title, note, trainer_id, trainer_name, occurred_on)
  values (p_client, 'bonus:' || p_id::text, 'bonus', p_points, 'Trainer bonus points', btrim(p_message), me.id, coalesce(me.full_name, me.email), p_date)
  on conflict (client_id, dedupe_key) do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.pull_progress(p_since timestamptz default 'epoch') returns jsonb
language sql stable security invoker as $$
  select jsonb_build_object(
    'ledger', coalesce((select jsonb_agg(jsonb_build_object('client_id', l.client_id, 'key', l.dedupe_key, 'src', l.source, 'pts', l.points, 'title', l.title, 'note', l.note, 'tn', l.trainer_name, 'd', l.occurred_on::text, 'c', to_char(l.created_at at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) order by l.created_at) from (select * from public.points_ledger where created_at >= p_since order by created_at limit 3000) l), '[]'::jsonb),
    'unlocks', coalesce((select jsonb_agg(jsonb_build_object('client_id', u.client_id, 'key', u.badge_key, 'd', u.unlocked_on::text, 'c', to_char(u.created_at at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) order by u.created_at) from (select * from public.achievement_unlocks where created_at >= p_since order by created_at limit 3000) u), '[]'::jsonb),
    'rules', coalesce((select jsonb_agg(jsonb_build_object('k', r.badge_key, 't', r.title, 'd', r.description, 'i', r.icon, 'm', r.metric, 'p', r.params, 'on', r.active) order by r.sort) from public.achievement_rules r), '[]'::jsonb),
    'points', coalesce((select jsonb_agg(jsonb_build_object('a', p.activity, 'pts', p.points, 'p', p.params, 'on', p.active)) from public.points_rules p), '[]'::jsonb));
$$;

do $$ declare f text; begin
  foreach f in array array['submit_activity(jsonb)','award_bonus_points(uuid,uuid,integer,text,date)','pull_progress(timestamptz)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ============================================================================
-- Challenges, Reward Redemption & Leaderboards (Phase 3)
-- Writes only through the security-definer functions below; clients can never
-- grant themselves points, approve their own redemptions or edit rewards.
-- Balance = SUM(points_ledger) - SUM(cost of APPROVED/REDEEMED redemptions).
-- Points are deducted only when a trainer approves a request, under a row lock.
-- ============================================================================
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.points_ledger'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%source%' and conname <> 'points_ledger_source_ck' loop
    execute format('alter table public.points_ledger drop constraint %I', c);
  end loop;
  alter table public.points_ledger drop constraint if exists points_ledger_source_ck;
  alter table public.points_ledger add constraint points_ledger_source_ck check (source in ('workout','weekly_goal','streak','assessment','monthly','bonus','challenge'));
end $$;

create table if not exists public.challenges (
  id uuid primary key,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 400),
  metric text not null check (metric in ('workouts','workout_days','streak','weekly_goals')),
  target int not null check (target between 1 and 1000),
  points int not null default 0 check (points between 0 and 500),
  start_date date not null,
  end_date date not null,
  kind text not null default 'individual' check (kind in ('individual','group')),
  group_name text not null default '' check (char_length(group_name) <= 60),
  active boolean not null default true,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  check (end_date >= start_date and end_date - start_date <= 366)
);
create table if not exists public.challenge_participants (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default clock_timestamp(),
  joined_at timestamptz,
  primary key (challenge_id, client_id)
);
create table if not exists public.rewards (
  id uuid primary key,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  icon text not null default 'gift' check (icon in ('gift','trophy','medal','star','tag','dumbbell')),
  cost int not null check (cost between 1 and 100000),
  stock int check (stock is null or stock >= 0),
  per_client_limit int check (per_client_limit is null or per_client_limit >= 1),
  active boolean not null default true,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);
create table if not exists public.reward_redemptions (
  id uuid primary key,
  reward_id uuid not null references public.rewards(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  cost int not null check (cost >= 1),
  status text not null default 'pending' check (status in ('pending','approved','rejected','redeemed')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default clock_timestamp(),
  decided_at timestamptz,
  redeemed_at timestamptz,
  updated_at timestamptz not null default clock_timestamp()
);
create unique index if not exists redemption_one_pending on public.reward_redemptions (client_id, reward_id) where status = 'pending';
create index if not exists redemption_client_idx on public.reward_redemptions (client_id, created_at);
create index if not exists redemption_trainer_idx on public.reward_redemptions (trainer_id, status);
create table if not exists public.leaderboard_prefs (
  client_id uuid primary key references public.profiles(id) on delete cascade,
  show boolean not null default true,
  updated_at timestamptz not null default clock_timestamp()
);

create or replace function public.linked_to_trainer(p_t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_live_pair(auth.uid(), p_t);
$$;
create or replace function public.in_challenge(p_ch uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.challenge_participants where challenge_id = p_ch and client_id = auth.uid());
$$;

alter table public.challenges enable row level security; alter table public.challenge_participants enable row level security;
alter table public.rewards enable row level security; alter table public.reward_redemptions enable row level security; alter table public.leaderboard_prefs enable row level security;
drop policy if exists ch_select on public.challenges; create policy ch_select on public.challenges for select to authenticated using (trainer_id = auth.uid() or public.in_challenge(id));
drop policy if exists cp_select on public.challenge_participants; create policy cp_select on public.challenge_participants for select to authenticated using (client_id = auth.uid() or exists (select 1 from public.challenges c where c.id = challenge_id and c.trainer_id = auth.uid()));
drop policy if exists rw_select on public.rewards; create policy rw_select on public.rewards for select to authenticated using (trainer_id = auth.uid() or public.linked_to_trainer(trainer_id));
drop policy if exists rd_select on public.reward_redemptions; create policy rd_select on public.reward_redemptions for select to authenticated using (client_id = auth.uid() or trainer_id = auth.uid());
drop policy if exists lp_select on public.leaderboard_prefs; create policy lp_select on public.leaderboard_prefs for select to authenticated using (client_id = auth.uid());
revoke all on public.challenges, public.challenge_participants, public.rewards, public.reward_redemptions, public.leaderboard_prefs from anon, public;
grant select on public.challenges, public.challenge_participants, public.rewards, public.reward_redemptions, public.leaderboard_prefs to authenticated;

-- progress of one client in one challenge, computed from verified activity events inside the challenge window
create or replace function public.chal_prog(p_ch uuid, p_c uuid, out prog int, out done_on date)
language plpgsql stable security definer set search_path = public as $$
declare ch public.challenges;
begin
  select * into ch from challenges where id = p_ch;
  prog := 0; done_on := null;
  if ch.id is null then return; end if;
  if ch.metric = 'workouts' then
    select count(*)::int, (array_agg(event_date order by event_date, ekey))[ch.target] into prog, done_on from activity_events where client_id = p_c and kind = 'workout' and event_date between ch.start_date and ch.end_date;
  elsif ch.metric = 'weekly_goals' then
    select count(*)::int, (array_agg(event_date order by event_date, ekey))[ch.target] into prog, done_on from activity_events where client_id = p_c and kind = 'weekly_goal' and event_date between ch.start_date and ch.end_date;
  elsif ch.metric = 'workout_days' then
    select count(*)::int, (array_agg(d order by d))[ch.target] into prog, done_on from (select distinct event_date d from activity_events where client_id = p_c and kind = 'workout' and event_date between ch.start_date and ch.end_date) x;
  elsif ch.metric = 'streak' then
    select coalesce(max(len), 0), min(case when len >= ch.target then s + (ch.target - 1) end)
      into prog, done_on
      from (select min(d) s, count(*)::int len from (select d, d - (row_number() over (order by d))::int g from (select distinct event_date d from activity_events where client_id = p_c and kind = 'workout' and event_date between ch.start_date and ch.end_date) a) b group by g) isl;
  end if;
  if prog > ch.target then prog := ch.target; end if;
end $$;
revoke all on function public.chal_prog(uuid, uuid) from public, anon, authenticated;

create or replace function public.recalc_challenges(p_c uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record; pr record;
begin
  for r in select c.* from challenges c join challenge_participants p on p.challenge_id = c.id where p.client_id = p_c and p.joined_at is not null and c.active and c.points > 0 loop
    select * into pr from public.chal_prog(r.id, p_c);
    if pr.done_on is not null and pr.prog >= r.target then
      insert into points_ledger (client_id, dedupe_key, source, points, title, note, trainer_id, occurred_on)
      values (p_c, 'ch:' || r.id::text, 'challenge', r.points, left('Challenge completed: ' || r.name, 120), '', r.trainer_id, pr.done_on)
      on conflict (client_id, dedupe_key) do nothing;
    end if;
  end loop;
end $$;
revoke all on function public.recalc_challenges(uuid) from public, anon, authenticated;

create or replace function public.recalc_client(p_c uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.recalc_client_base(p_c);
  perform public.recalc_challenges(p_c);
end $$;
revoke all on function public.recalc_client(uuid) from public, anon, authenticated;

create or replace function public.client_balance(p_c uuid, out earned int, out spent int, out pending int)
language sql stable security definer set search_path = public as $$
  select coalesce((select sum(points) from points_ledger where client_id = p_c), 0)::int,
         coalesce((select sum(cost) from reward_redemptions where client_id = p_c and status in ('approved','redeemed')), 0)::int,
         coalesce((select sum(cost) from reward_redemptions where client_id = p_c and status = 'pending'), 0)::int;
$$;
revoke all on function public.client_balance(uuid) from public, anon, authenticated;

create or replace function public.create_challenge(p_id uuid, p_name text, p_desc text, p_metric text, p_target int, p_points int, p_start date, p_end date, p_group text, p_clients uuid[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; cid uuid; n int := 0; v_kind text;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.role <> 'trainer' then raise exception 'only trainers can create challenges' using errcode = '42501'; end if;
  if p_clients is null or coalesce(array_length(p_clients, 1), 0) < 1 or array_length(p_clients, 1) > 100 then raise exception 'select at least one client' using errcode = '22023'; end if;
  if exists (select 1 from challenges where id = p_id and trainer_id <> me.id) then raise exception 'challenge id in use' using errcode = '42501'; end if;
  v_kind := case when array_length(p_clients, 1) > 1 or coalesce(btrim(p_group), '') <> '' then 'group' else 'individual' end;
  insert into challenges (id, trainer_id, name, description, metric, target, points, start_date, end_date, kind, group_name)
  values (p_id, me.id, btrim(p_name), coalesce(p_desc, ''), p_metric, p_target, p_points, p_start, p_end, v_kind, coalesce(btrim(p_group), ''))
  on conflict (id) do nothing;
  foreach cid in array p_clients loop
    if public.is_trainer_of(cid) then
      insert into challenge_participants (challenge_id, client_id) values (p_id, cid) on conflict do nothing;
      n := n + 1;
    end if;
  end loop;
  if n = 0 then raise exception 'none of the selected clients are linked to you' using errcode = '42501'; end if;
  return jsonb_build_object('ok', true, 'assigned', n);
end $$;

create or replace function public.cancel_challenge(p_id uuid, p_active boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  update challenges set active = coalesce(p_active, false), updated_at = clock_timestamp() where id = p_id and trainer_id = auth.uid();
  if not found then raise exception 'challenge not found' using errcode = '42501'; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.join_challenge(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; ch public.challenges;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.role <> 'client' then raise exception 'only clients can join challenges' using errcode = '42501'; end if;
  select * into ch from challenges where id = p_id;
  if ch.id is null or not ch.active or not exists (select 1 from challenge_participants where challenge_id = p_id and client_id = me.id) then raise exception 'challenge not available' using errcode = '42501'; end if;
  if ch.end_date < current_date then raise exception 'this challenge has ended' using errcode = '22023'; end if;
  update challenge_participants set joined_at = coalesce(joined_at, clock_timestamp()) where challenge_id = p_id and client_id = me.id;
  perform public.recalc_client(me.id);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.award_challenge_bonus(p_id uuid, p_challenge uuid, p_client uuid, p_points int, p_message text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; tot int; cname text;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.role <> 'trainer' then raise exception 'only trainers can award challenge bonuses' using errcode = '42501'; end if;
  select name into cname from challenges where id = p_challenge and trainer_id = me.id;
  if cname is null or not exists (select 1 from challenge_participants where challenge_id = p_challenge and client_id = p_client) or not public.is_trainer_of(p_client) then raise exception 'not a participant of your challenge' using errcode = '42501'; end if;
  if p_points is null or p_points < 1 or p_points > 500 then raise exception 'bonus must be between 1 and 500 points' using errcode = '22023'; end if;
  if p_message is null or char_length(btrim(p_message)) < 1 or char_length(p_message) > 300 then raise exception 'a short message is required' using errcode = '22023'; end if;
  select coalesce(sum(points), 0) into tot from points_ledger where client_id = p_client and source = 'challenge' and trainer_id = me.id and dedupe_key like 'chb:%' and created_at > now() - interval '1 day';
  if tot + p_points > 1000 then raise exception 'daily bonus limit reached' using errcode = '42501'; end if;
  insert into points_ledger (client_id, dedupe_key, source, points, title, note, trainer_id, trainer_name, occurred_on)
  values (p_client, 'chb:' || p_id::text, 'challenge', p_points, left('Challenge bonus: ' || cname, 120), btrim(p_message), me.id, coalesce(me.full_name, me.email), current_date)
  on conflict (client_id, dedupe_key) do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.upsert_reward(p_id uuid, p_title text, p_desc text, p_icon text, p_cost int, p_stock int, p_limit int, p_active boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.role <> 'trainer' then raise exception 'only trainers manage rewards' using errcode = '42501'; end if;
  if exists (select 1 from rewards where id = p_id and trainer_id <> me.id) then raise exception 'reward id in use' using errcode = '42501'; end if;
  insert into rewards (id, trainer_id, title, description, icon, cost, stock, per_client_limit, active)
  values (p_id, me.id, btrim(p_title), coalesce(p_desc, ''), coalesce(p_icon, 'gift'), p_cost, p_stock, p_limit, coalesce(p_active, true))
  on conflict (id) do update set title = excluded.title, description = excluded.description, icon = excluded.icon, cost = excluded.cost, stock = excluded.stock, per_client_limit = excluded.per_client_limit, active = excluded.active, updated_at = clock_timestamp()
  where rewards.trainer_id = me.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.request_redemption(p_id uuid, p_reward uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; rw public.rewards; b record; used int; mine int;
begin
  select * into me from public.profiles where id = auth.uid() for update;
  if me.id is null or me.role <> 'client' then raise exception 'only clients can redeem rewards' using errcode = '42501'; end if;
  if exists (select 1 from reward_redemptions where id = p_id) then
    if exists (select 1 from reward_redemptions where id = p_id and client_id = me.id) then return jsonb_build_object('ok', true, 'duplicate', true); end if;
    raise exception 'request id in use' using errcode = '42501';
  end if;
  select * into rw from rewards where id = p_reward;
  if rw.id is null or not rw.active or not public.linked_to_trainer(rw.trainer_id) then raise exception 'reward not available' using errcode = '42501'; end if;
  if exists (select 1 from reward_redemptions where client_id = me.id and reward_id = rw.id and status = 'pending') then raise exception 'you already have a pending request for this reward' using errcode = '23505'; end if;
  select count(*) into mine from reward_redemptions where client_id = me.id and reward_id = rw.id and status in ('pending','approved','redeemed');
  if rw.per_client_limit is not null and mine >= rw.per_client_limit then raise exception 'redemption limit reached for this reward' using errcode = '22023'; end if;
  select count(*) into used from reward_redemptions where reward_id = rw.id and status in ('pending','approved','redeemed');
  if rw.stock is not null and used >= rw.stock then raise exception 'this reward is out of stock' using errcode = '22023'; end if;
  select * into b from public.client_balance(me.id);
  if b.earned - b.spent - b.pending < rw.cost then raise exception 'not enough points' using errcode = '22023'; end if;
  insert into reward_redemptions (id, reward_id, client_id, trainer_id, title, cost) values (p_id, rw.id, me.id, rw.trainer_id, rw.title, rw.cost);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.decide_redemption(p_id uuid, p_status text, p_note text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; rd public.reward_redemptions; b record; rw public.rewards; used int; mine int;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.role <> 'trainer' then raise exception 'only trainers decide redemptions' using errcode = '42501'; end if;
  if p_status not in ('approved','rejected','redeemed') then raise exception 'invalid status' using errcode = '22023'; end if;
  if char_length(coalesce(p_note, '')) > 300 then raise exception 'note too long' using errcode = '22023'; end if;
  select * into rd from reward_redemptions where id = p_id and trainer_id = me.id;
  if rd.id is null then raise exception 'request not found' using errcode = '42501'; end if;
  perform 1 from profiles where id = rd.client_id for update;   -- serialises all balance changes for this client
  select * into rd from reward_redemptions where id = p_id for update;
  if rd.status = p_status then return jsonb_build_object('ok', true, 'duplicate', true); end if;
  if p_status = 'redeemed' then
    if rd.status <> 'approved' then raise exception 'only approved requests can be marked redeemed' using errcode = '22023'; end if;
    update reward_redemptions set status = 'redeemed', redeemed_at = clock_timestamp(), updated_at = clock_timestamp(), note = case when btrim(coalesce(p_note,'')) = '' then note else btrim(p_note) end where id = p_id;
  else
    if rd.status <> 'pending' then raise exception 'this request was already decided' using errcode = '22023'; end if;
    if p_status = 'approved' then
      select * into b from public.client_balance(rd.client_id);
      if b.earned - b.spent < rd.cost then raise exception 'the client no longer has enough points' using errcode = '22023'; end if;
      select * into rw from rewards where id = rd.reward_id;
      if rw.id is null or not public.is_trainer_of(rd.client_id) then raise exception 'reward or client link no longer valid' using errcode = '42501'; end if;
      select count(*) into used from reward_redemptions where reward_id = rd.reward_id and status in ('approved','redeemed');
      if rw.stock is not null and used >= rw.stock then raise exception 'this reward is out of stock' using errcode = '22023'; end if;
      select count(*) into mine from reward_redemptions where client_id = rd.client_id and reward_id = rd.reward_id and status in ('approved','redeemed');
      if rw.per_client_limit is not null and mine >= rw.per_client_limit then raise exception 'redemption limit reached for this client' using errcode = '22023'; end if;
    end if;
    update reward_redemptions set status = p_status, decided_at = clock_timestamp(), updated_at = clock_timestamp(), note = btrim(coalesce(p_note, '')) where id = p_id;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.set_rank_visibility(p_show boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'client') then raise exception 'only clients' using errcode = '42501'; end if;
  insert into leaderboard_prefs (client_id, show) values (auth.uid(), coalesce(p_show, true))
  on conflict (client_id) do update set show = excluded.show, updated_at = clock_timestamp();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.get_leaderboard(p_period text, p_trainer uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me public.profiles; t uuid; d1 date; d2 date; res jsonb;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if p_period not in ('weekly','monthly','all') then raise exception 'invalid period' using errcode = '22023'; end if;
  if me.role = 'trainer' then t := me.id;
  else
    select l.trainer_id into t from client_trainer_links l where l.client_id = me.id and l.ended_at is null and (p_trainer is null or l.trainer_id = p_trainer) and public.is_live_pair(me.id, l.trainer_id) limit 1;
    if t is null then return jsonb_build_object('period', p_period, 'rows', '[]'::jsonb, 'me', null); end if;
  end if;
  d1 := case p_period when 'weekly' then date_trunc('week', current_date)::date when 'monthly' then date_trunc('month', current_date)::date else date '1970-01-01' end;
  d2 := case p_period when 'weekly' then (date_trunc('week', current_date)::date + 6) when 'monthly' then (date_trunc('month', current_date) + interval '1 month - 1 day')::date else date '2999-12-31' end;
  with base as (
    select p.id, coalesce(p.full_name, p.email) as name, p.email, coalesce(lp.show, true) as show,
           coalesce((select sum(l.points) from points_ledger l where l.client_id = p.id and l.occurred_on between d1 and d2), 0)::int pts,
           (select count(*) from achievement_unlocks u where u.client_id = p.id)::int badges
    from client_trainer_links tc join profiles p on p.id = tc.client_id left join leaderboard_prefs lp on lp.client_id = p.id
    where tc.trainer_id = t and tc.ended_at is null and public.is_live_pair(p.id, t)
  ), vis as (
    select * from base where me.role = 'trainer' or show or id = me.id
  ), ranked as (
    select *, rank() over (order by pts desc)::int rk from vis
  )
  select jsonb_build_object('period', p_period, 'from', d1::text, 'to', d2::text,
    'rows', coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', case when me.role = 'trainer' or id = me.id then name else split_part(btrim(name), ' ', 1) || case when position(' ' in btrim(name)) > 0 then ' ' || left(split_part(btrim(name), ' ', 2), 1) || '.' else '' end end,
      'email', case when me.role = 'trainer' or id = me.id then email else null end, 'pts', pts, 'badges', badges, 'rank', rk, 'me', id = me.id, 'hidden', not show) order by rk, name), '[]'::jsonb),
    'me', (select rk from ranked where id = me.id)) into res from ranked;
  return res;
end $$;

create or replace function public.pull_phase3() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me public.profiles; res jsonb; b record;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if me.role = 'trainer' then
    res := jsonb_build_object('role', 'trainer',
      'challenges', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'desc', c.description, 'metric', c.metric, 'target', c.target, 'points', c.points, 's', c.start_date::text, 'e', c.end_date::text, 'kind', c.kind, 'group', c.group_name, 'on', c.active, 'c', c.created_at,
          'parts', coalesce((select jsonb_agg(jsonb_build_object('cid', p.client_id, 'email', pr.email, 'name', coalesce(pr.full_name, pr.email), 'joined', p.joined_at is not null, 'prog', (public.chal_prog(c.id, p.client_id)).prog, 'done', (public.chal_prog(c.id, p.client_id)).done_on is not null) order by coalesce(pr.full_name, pr.email)) from challenge_participants p join profiles pr on pr.id = p.client_id where p.challenge_id = c.id), '[]'::jsonb)) order by c.created_at) from challenges c where c.trainer_id = me.id), '[]'::jsonb),
      'rewards', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'title', r.title, 'desc', r.description, 'icon', r.icon, 'cost', r.cost, 'stock', r.stock, 'limit', r.per_client_limit, 'on', r.active,
          'used', (select count(*) from reward_redemptions d where d.reward_id = r.id and d.status in ('pending','approved','redeemed'))) order by r.created_at) from rewards r where r.trainer_id = me.id), '[]'::jsonb),
      'redemptions', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'rid', d.reward_id, 'cid', d.client_id, 'email', pr.email, 'name', coalesce(pr.full_name, pr.email), 'title', d.title, 'cost', d.cost, 'st', d.status, 'note', d.note, 'c', d.created_at, 'dd', d.decided_at, 'rd', d.redeemed_at,
          'bal', (select (x.earned - x.spent) from public.client_balance(d.client_id) x)) order by d.created_at) from reward_redemptions d join profiles pr on pr.id = d.client_id where d.trainer_id = me.id), '[]'::jsonb));
  else
    select * into b from public.client_balance(me.id);
    res := jsonb_build_object('role', 'client',
      'balance', jsonb_build_object('earned', b.earned, 'spent', b.spent, 'pending', b.pending),
      'show', coalesce((select show from leaderboard_prefs where client_id = me.id), true),
      'challenges', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'desc', c.description, 'metric', c.metric, 'target', c.target, 'points', c.points, 's', c.start_date::text, 'e', c.end_date::text, 'kind', c.kind, 'group', c.group_name, 'on', c.active, 'te', t.email, 'tn', coalesce(t.full_name, t.email), 'tid', c.trainer_id, 'a', p.assigned_at, 'j', p.joined_at,
          'prog', (public.chal_prog(c.id, me.id)).prog, 'done', (public.chal_prog(c.id, me.id)).done_on is not null) order by c.start_date) from challenge_participants p join challenges c on c.id = p.challenge_id join profiles t on t.id = c.trainer_id where p.client_id = me.id and c.active), '[]'::jsonb),
      'rewards', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'title', r.title, 'desc', r.description, 'icon', r.icon, 'cost', r.cost, 'stock', r.stock, 'limit', r.per_client_limit, 'on', r.active, 'te', t.email, 'tid', r.trainer_id,
          'used', (select count(*) from reward_redemptions d where d.reward_id = r.id and d.status in ('pending','approved','redeemed')),
          'mine', (select count(*) from reward_redemptions d where d.reward_id = r.id and d.client_id = me.id and d.status in ('pending','approved','redeemed'))) order by r.cost) from rewards r join profiles t on t.id = r.trainer_id where r.active and public.linked_to_trainer(r.trainer_id)), '[]'::jsonb),
      'redemptions', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'rid', d.reward_id, 'title', d.title, 'cost', d.cost, 'st', d.status, 'note', d.note, 'c', d.created_at, 'dd', d.decided_at, 'rd', d.redeemed_at) order by d.created_at) from reward_redemptions d where d.client_id = me.id), '[]'::jsonb));
  end if;
  return res;
end $$;

do $$ declare f text; begin
  foreach f in array array['create_challenge(uuid,text,text,text,integer,integer,date,date,text,uuid[])','cancel_challenge(uuid,boolean)','join_challenge(uuid)','award_challenge_bonus(uuid,uuid,uuid,integer,text)','upsert_reward(uuid,text,text,text,integer,integer,integer,boolean)','request_redemption(uuid,uuid)','decide_redemption(uuid,text,text)','set_rank_visibility(boolean)','get_leaderboard(text,uuid)','pull_phase3()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
