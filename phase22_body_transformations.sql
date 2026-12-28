-- FitTrack Phase 22: Client App Body Transformations (Permanent Cloud Storage, Photos & Saved Posters)
-- Safe to re-run. Run in Supabase SQL Editor after phase21_permanent_history_and_reviews.sql.
-- Does NOT modify, delete, or reset any existing user, profile, workout, or progress records.
--
-- What this adds:
--   1. Private Storage bucket 'body-transformations' (max 10 MB per image; JPEG/PNG/WebP only).
--      Owner-only policies: authenticated users can upload, read, update, and delete ONLY inside their own '<auth.uid()>/' folder.
--   2. public.body_transformations table: permanent per-client metadata & measurements store.
--      Stores before_month / after_month (YYYY-MM), weight_unit ('kg'|'lbs'), length_unit ('cm'|'in'),
--      measurements jsonb (weight mandatory on client; bf, waist, chest, arms, thighs, hips optional),
--      note, Storage paths for cropped before/after photos & auto-saved poster, and timestamps.
--      Owner-only RLS: users can only read/write/delete their own transformation records.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'body-transformations',
  'body-transformations',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public             = false,
  file_size_limit    = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "bt own select" on storage.objects;
create policy "bt own select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'body-transformations'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "bt own insert" on storage.objects;
create policy "bt own insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'body-transformations'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "bt own update" on storage.objects;
create policy "bt own update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'body-transformations'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'body-transformations'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "bt own delete" on storage.objects;
create policy "bt own delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'body-transformations'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create table if not exists public.body_transformations (
  user_id       uuid not null references public.profiles(id) on delete cascade,
  id            text not null,
  client_name   text not null,
  title         text not null,
  before_month  text not null,
  after_month   text not null,
  weight_unit   text not null default 'kg' check (weight_unit in ('kg', 'lbs')),
  length_unit   text not null default 'cm' check (length_unit in ('cm', 'in')),
  measurements  jsonb not null default '{}'::jsonb,
  note          text not null default '',
  before_path   text,
  after_path    text,
  poster_path   text,
  before_w      int not null default 0,
  before_h      int not null default 0,
  after_w       int not null default 0,
  after_h       int not null default 0,
  deleted       boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, id),
  constraint bt_meas_obj check (jsonb_typeof(measurements) = 'object' and pg_column_size(measurements) <= 20000)
);

create index if not exists bt_user_updated_idx on public.body_transformations (user_id, updated_at desc);

alter table public.body_transformations enable row level security;

drop policy if exists "bt read own rows" on public.body_transformations;
create policy "bt read own rows"
  on public.body_transformations for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "bt insert own rows" on public.body_transformations;
create policy "bt insert own rows"
  on public.body_transformations for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "bt update own rows" on public.body_transformations;
create policy "bt update own rows"
  on public.body_transformations for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "bt delete own rows" on public.body_transformations;
create policy "bt delete own rows"
  on public.body_transformations for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.body_transformations from public, anon;
grant select, insert, update, delete on public.body_transformations to authenticated;
