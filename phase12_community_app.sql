-- FitTrack Phase 12 (step 3b): the Client app's community feed (posts, comments, likes, reports) on the tables the admin moderates. Safe to re-run. Run after phase11.
-- The permissions for clients (read published posts, post/comment/like/report as yourself, edit or delete your own) already exist from phase 5.
-- This adds: a place for the app's extra post fields, size limits, and a way to show other members' NAMES (and nothing else about them).

alter table public.posts add column if not exists meta jsonb;
alter table public.posts drop constraint if exists posts_meta_size;
alter table public.posts add constraint posts_meta_size check (meta is null or pg_column_size(meta) <= 20000);
alter table public.posts drop constraint if exists posts_content_len;
alter table public.posts add constraint posts_content_len check (char_length(content) <= 10000) not valid;      -- existing rows are not rechecked
alter table public.post_comments drop constraint if exists comments_content_len;
alter table public.post_comments add constraint comments_content_len check (char_length(content) <= 2000) not valid;
alter table public.reports drop constraint if exists reports_reason_len;
alter table public.reports add constraint reports_reason_len check ((reason is null or char_length(reason) <= 300) and (details is null or char_length(details) <= 1000)) not valid;

-- Display names of the community members whose posts/comments you can see. Only: id + display name. No email, no role details, no health data.
-- Works only for an active community client; returns nothing for blocked/suspended accounts, trainers and signed-out visitors.
create or replace function public.community_authors(p_ids uuid[]) returns table (id uuid, full_name text)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name
  from public.profiles p
  where p.id = any (p_ids) and p.role = 'client' and p.account_status = 'active' and p.community_status = 'active'
    and public.is_community_client(auth.uid())
  limit 300;
$$;
revoke all on function public.community_authors(uuid[]) from public, anon;
grant execute on function public.community_authors(uuid[]) to authenticated;

-- Platform switches the apps read (read-only for everyone signed in; only the project owner changes them, in the SQL editor).
-- The Client app keeps Community behind a "Coming soon" lock until community_enabled is true. Turn it on with:
--   insert into public.app_flags (key, value) values ('community_enabled', true) on conflict (key) do update set value = excluded.value, updated_at = now();
create table if not exists public.app_flags (
  key text primary key check (char_length(key) between 1 and 60),
  value boolean not null,
  updated_at timestamptz not null default now()
);
alter table public.app_flags enable row level security;
drop policy if exists "signed-in users read flags" on public.app_flags;
create policy "signed-in users read flags" on public.app_flags for select to authenticated using (true);
revoke all on public.app_flags from anon, authenticated;
grant select on public.app_flags to authenticated;
