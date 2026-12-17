-- FitTrack Phase 9 (step 1 of app integration): what the Trainer/Client app itself may do. Safe to re-run. Run after phase8_hardening.sql.
-- The app signs people up with Supabase Auth, then writes ONE profile row for the new user. These policies let it do exactly that and nothing more.
-- Everything admin-only (status, verification, links) is still protected by the triggers/functions from phases 3-4.

alter table public.profiles enable row level security;
alter table public.trainer_profiles enable row level security;

-- a user can create only their own profile, and read/update only their own row
drop policy if exists "app insert own profile" on public.profiles;
create policy "app insert own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "app update own profile" on public.profiles;
create policy "app update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- (select own: "clients read own profile" from phase 4)

drop policy if exists "app insert own trainer profile" on public.trainer_profiles;
create policy "app insert own trainer profile" on public.trainer_profiles for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'trainer'));
drop policy if exists "app read own trainer profile" on public.trainer_profiles;
create policy "app read own trainer profile" on public.trainer_profiles for select to authenticated using (user_id = auth.uid());
drop policy if exists "app update own trainer profile" on public.trainer_profiles;
create policy "app update own trainer profile" on public.trainer_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- status / is_active / review fields: protected by trg_protect_trainer_review_fields (phase 3), so a trainer can never approve themselves.

-- nobody but an admin can change their role after sign-up (otherwise a client could turn themselves into a trainer)
create or replace function public.protect_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.role is distinct from old.role and auth.role() in ('anon','authenticated') and not public.is_admin() then
    raise exception 'Only admins can change the role' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role before update on public.profiles for each row execute function public.protect_profile_role();

-- The signed-in client's current trainer (name + email only). Clients cannot read trainer rows directly.
create or replace function public.my_trainer() returns table (trainer_id uuid, full_name text, email text)
language sql stable security definer set search_path = public as $$
  select t.id, t.full_name, t.email
  from public.client_trainer_links l
  join public.profiles t on t.id = l.trainer_id
  join public.trainer_profiles tp on tp.user_id = l.trainer_id
  where l.client_id = auth.uid() and l.ended_at is null
    and public.is_account_active(auth.uid()) and tp.status = 'verified' and tp.is_active;
$$;
-- The signed-in trainer's current clients (name + email only). Same rules as the "trainers read assigned clients" policy.
create or replace function public.my_clients() returns table (client_id uuid, full_name text, email text)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.email from public.profiles p where p.role = 'client' and public.is_assigned_trainer(p.id);
$$;
-- The caller's own account state, so the app can lock out a suspended account. Never raises, never returns another user's data.
create or replace function public.my_account_state() returns table (account_status text, role text, trainer_status text)
language sql stable security definer set search_path = public as $$
  select p.account_status, p.role, (select tp.status from public.trainer_profiles tp where tp.user_id = p.id)
  from public.profiles p where p.id = auth.uid();
$$;
revoke all on function public.my_trainer(), public.my_clients(), public.my_account_state() from public, anon;
grant execute on function public.my_trainer(), public.my_clients(), public.my_account_state() to authenticated;
