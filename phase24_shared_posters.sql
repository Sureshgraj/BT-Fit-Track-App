-- FitTrack Phase 24 (v2.3.3): Shared Transformation Posters & Trainer Opinions (Strict Privacy)
-- Safe to re-run. Run in Supabase SQL Editor after phase23_full_cloud_persistence.sql.
-- Does NOT modify, delete, or expose any client's private gallery, raw photos, or existing records.
--
-- Privacy guarantees:
--   1. The client's 4-angle Photo Gallery stays 100% private on the client's device (NEVER uploaded here).
--   2. ONLY posters/collages explicitly shared by the client are stored in public.shared_posters.
--   3. Trainers can ONLY view shared posters for actively linked clients (public.is_live_pair)
--      and submit a reaction + comment opinion via submit_poster_opinion().
--      Trainers CANNOT edit, delete, or change social media permission on any poster.
--   4. allow_social defaults to FALSE (sharing for opinion is NOT marketing/social media permission).
--   5. When a client unshares/deletes a poster, the row is hard-deleted immediately so it vanishes
--      from the Trainer App at once.

create table if not exists public.shared_posters (
  id               text primary key check (char_length(id) between 4 and 120),
  client_id        uuid not null references public.profiles(id) on delete cascade,
  trainer_id       uuid not null references public.profiles(id) on delete cascade,
  kind             text not null default 'poster' check (kind in ('poster', 'collage')),
  title            text not null default 'Body Transformation',
  start_date       text not null default '',
  end_date         text not null default '',
  duration         text not null default '',
  weight_change    text not null default '',
  template_id      text not null default '',
  size_ratio       text not null default '4:5',
  image_data       text not null,
  allow_social     boolean not null default false,
  trainer_reaction text not null default '',
  trainer_comment  text not null default '',
  opinion_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint sp_img_size check (octet_length(image_data) <= 2097152)
);

create index if not exists sp_client_idx on public.shared_posters (client_id, created_at desc);
create index if not exists sp_trainer_client_idx on public.shared_posters (trainer_id, client_id, created_at desc);

alter table public.shared_posters enable row level security;

drop policy if exists "read own or live shared posters" on public.shared_posters;
create policy "read own or live shared posters"
  on public.shared_posters for select to authenticated
  using (
    client_id = auth.uid()
    or (trainer_id = auth.uid() and public.is_live_pair(client_id, trainer_id))
  );

revoke all on public.shared_posters from public, anon, authenticated;
grant select on public.shared_posters to authenticated;

-- 1. Client shares a rendered poster or 4-angle collage with their currently connected trainer.
create or replace function public.share_transformation_poster(
  p_id            text,
  p_kind          text,
  p_title         text,
  p_start_date    text,
  p_end_date      text,
  p_duration      text,
  p_weight_change text,
  p_template_id   text,
  p_size_ratio    text,
  p_image_data    text,
  p_allow_social  boolean default false
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid        uuid := auth.uid();
  v_trainer_id uuid;
  v_now        timestamptz := clock_timestamp();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not public.is_account_active(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Account is not active.');
  end if;
  if p_image_data is null or p_image_data not like 'data:image/%' then
    return jsonb_build_object('ok', false, 'error', 'Invalid poster image.');
  end if;
  if octet_length(p_image_data) > 2097152 then
    return jsonb_build_object('ok', false, 'error', 'Poster image is too large to share.');
  end if;

  select l.trainer_id into v_trainer_id
  from public.client_trainer_links l
  where l.client_id = v_uid and l.ended_at is null
    and public.is_live_pair(v_uid, l.trainer_id)
  limit 1;

  if v_trainer_id is null then
    return jsonb_build_object('ok', false, 'error', 'Connect with a trainer first to share a poster.');
  end if;

  insert into public.shared_posters (
    id, client_id, trainer_id, kind, title, start_date, end_date, duration,
    weight_change, template_id, size_ratio, image_data, allow_social, created_at, updated_at
  ) values (
    left(btrim(p_id), 120),
    v_uid,
    v_trainer_id,
    case when p_kind = 'collage' then 'collage' else 'poster' end,
    left(coalesce(nullif(btrim(p_title), ''), 'Body Transformation'), 120),
    left(coalesce(p_start_date, ''), 30),
    left(coalesce(p_end_date, ''), 30),
    left(coalesce(p_duration, ''), 40),
    left(coalesce(p_weight_change, ''), 40),
    left(coalesce(p_template_id, ''), 40),
    left(coalesce(p_size_ratio, '4:5'), 16),
    p_image_data,
    coalesce(p_allow_social, false),
    v_now,
    v_now
  )
  on conflict (id) do update set
    trainer_id    = excluded.trainer_id,
    title         = excluded.title,
    start_date    = excluded.start_date,
    end_date      = excluded.end_date,
    duration      = excluded.duration,
    weight_change = excluded.weight_change,
    template_id   = excluded.template_id,
    size_ratio    = excluded.size_ratio,
    image_data    = excluded.image_data,
    allow_social  = excluded.allow_social,
    updated_at    = v_now
  where public.shared_posters.client_id = v_uid;

  return jsonb_build_object('ok', true, 'id', p_id, 'trainer_id', v_trainer_id, 'updated_at', v_now);
end $$;

-- 2. Client toggles social media permission on an already-shared poster (default false).
create or replace function public.set_poster_social_permission(
  p_id           text,
  p_allow_social boolean
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  update public.shared_posters
  set allow_social = coalesce(p_allow_social, false), updated_at = v_now
  where id = p_id and client_id = v_uid;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Poster not found.');
  end if;
  return jsonb_build_object('ok', true, 'id', p_id, 'allow_social', coalesce(p_allow_social, false), 'updated_at', v_now);
end $$;

-- 3. Client unshares & permanently removes a shared poster from Trainer App.
create or replace function public.unshare_transformation_poster(p_id text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  delete from public.shared_posters where id = p_id and client_id = v_uid;
  return jsonb_build_object('ok', true, 'id', p_id);
end $$;

-- 4. Connected trainer submits opinion comment + reaction (cannot edit, delete, or change permissions).
create or replace function public.submit_poster_opinion(
  p_id       text,
  p_reaction text,
  p_comment  text
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_now     timestamptz := clock_timestamp();
  v_client  uuid;
  v_trainer uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  select client_id, trainer_id into v_client, v_trainer
  from public.shared_posters where id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Poster is no longer shared.');
  end if;
  if v_trainer <> v_uid or not public.is_live_pair(v_client, v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Access denied.');
  end if;

  update public.shared_posters
  set trainer_reaction = left(btrim(coalesce(p_reaction, '')), 40),
      trainer_comment  = left(btrim(coalesce(p_comment, '')), 1000),
      opinion_at       = v_now,
      updated_at       = v_now
  where id = p_id;

  return jsonb_build_object('ok', true, 'id', p_id, 'opinion_at', v_now);
end $$;

-- 5. Lists shared posters visible to the signed-in user (client owns; trainer sees only actively linked client's shared posters).
create or replace function public.list_shared_posters(p_client_email text default null)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_rows jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',               s.id,
    'client_id',        s.client_id,
    'client_email',     lower(c.email),
    'client_name',      c.full_name,
    'trainer_id',       s.trainer_id,
    'trainer_name',     t.full_name,
    'kind',             s.kind,
    'title',            s.title,
    'start_date',       s.start_date,
    'end_date',         s.end_date,
    'duration',         s.duration,
    'weight_change',    s.weight_change,
    'template_id',      s.template_id,
    'size_ratio',       s.size_ratio,
    'image_data',       s.image_data,
    'allow_social',     s.allow_social,
    'trainer_reaction', s.trainer_reaction,
    'trainer_comment',  s.trainer_comment,
    'opinion_at',       s.opinion_at,
    'created_at',       s.created_at,
    'updated_at',       s.updated_at
  ) order by s.created_at desc), '[]'::jsonb)
  into v_rows
  from public.shared_posters s
  join public.profiles c on c.id = s.client_id
  join public.profiles t on t.id = s.trainer_id
  where (
    (s.client_id = v_uid)
    or (s.trainer_id = v_uid and public.is_live_pair(s.client_id, s.trainer_id))
  )
  and (p_client_email is null or btrim(p_client_email) = '' or lower(c.email) = lower(btrim(p_client_email)));

  return jsonb_build_object('ok', true, 'items', v_rows);
end $$;

revoke all on function
  public.share_transformation_poster(text, text, text, text, text, text, text, text, text, text, boolean),
  public.set_poster_social_permission(text, boolean),
  public.unshare_transformation_poster(text),
  public.submit_poster_opinion(text, text, text),
  public.list_shared_posters(text)
from public, anon;

grant execute on function
  public.share_transformation_poster(text, text, text, text, text, text, text, text, text, text, boolean),
  public.set_poster_social_permission(text, boolean),
  public.unshare_transformation_poster(text),
  public.submit_poster_opinion(text, text, text),
  public.list_shared_posters(text)
to authenticated;
