-- FitTrack Phase 16: Direct Trainer-Client Connection Request System (no Admin assignment required for normal links).
-- Safe to re-run. Run in Supabase SQL Editor after phase10_shared_data.sql (and phase15 if using V2 workout sync / avatars).
-- Admin functionality and suspension controls remain intact.
--
-- Statuses:
--   pending   -> waiting for the intended client to approve or reject
--   approved  -> active connection established (linked in client_trainer_links)
--   rejected  -> client declined the request
--   removed   -> client removed the trainer connection (access immediately revoked via RLS)
--   cancelled -> trainer withdrew a pending request

create table if not exists public.trainer_client_requests (
  id           uuid primary key default gen_random_uuid(),
  trainer_id   uuid not null references public.profiles(id) on delete cascade,
  client_id    uuid not null references public.profiles(id) on delete cascade,
  status       text not null check (status in ('pending','approved','rejected','removed','cancelled')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  updated_at   timestamptz not null default now()
);

create index if not exists tcr_trainer_idx on public.trainer_client_requests (trainer_id, updated_at desc);
create index if not exists tcr_client_idx  on public.trainer_client_requests (client_id, updated_at desc);

-- Prevent duplicate pending requests between the same trainer and client while preserving history.
create unique index if not exists tcr_unique_pending
  on public.trainer_client_requests (trainer_id, client_id)
  where status = 'pending';

alter table public.trainer_client_requests enable row level security;

drop policy if exists "read own connection requests" on public.trainer_client_requests;
create policy "read own connection requests"
  on public.trainer_client_requests for select to authenticated
  using (trainer_id = auth.uid() or client_id = auth.uid() or public.is_admin());

-- All mutations go through strictly checked SECURITY DEFINER RPCs below.
revoke all on public.trainer_client_requests from anon;
revoke all on public.trainer_client_requests from authenticated;
grant select on public.trainer_client_requests to authenticated;

-- Allow direct active trainer-client connections when neither account is suspended (Admin can still suspend anytime).
create or replace function public.is_live_pair(p_client uuid, p_trainer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.client_trainer_links l
    join public.profiles c on c.id = l.client_id
    join public.profiles tp on tp.id = l.trainer_id
    left join public.trainer_profiles t on t.user_id = l.trainer_id
    where l.client_id = p_client
      and l.trainer_id = p_trainer
      and l.ended_at is null
      and c.account_status = 'active'
      and tp.account_status = 'active'
      and tp.role = 'trainer'
      and coalesce(t.status, 'pending') <> 'suspended'
  );
$$;

create or replace function public.my_trainer() returns table (trainer_id uuid, full_name text, email text)
language sql stable security definer set search_path = public as $$
  select t.id, t.full_name, t.email
  from public.client_trainer_links l
  join public.profiles t on t.id = l.trainer_id
  left join public.trainer_profiles tp on tp.user_id = l.trainer_id
  where l.client_id = auth.uid()
    and l.ended_at is null
    and public.is_account_active(auth.uid())
    and t.account_status = 'active'
    and t.role = 'trainer'
    and coalesce(tp.status, 'pending') <> 'suspended'
  limit 1;
$$;

create or replace function public.my_clients() returns table (client_id uuid, full_name text, email text)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.email
  from public.client_trainer_links l
  join public.profiles p on p.id = l.client_id
  where l.trainer_id = auth.uid()
    and l.ended_at is null
    and p.role = 'client'
    and public.is_live_pair(p.id, auth.uid());
$$;

-- 1. Trainer searches registered Client accounts only (never Trainers or Admins; never exposes private fitness data).
create or replace function public.search_registered_clients(p_query text)
returns table (
  client_id uuid,
  full_name text,
  email text,
  has_active_trainer boolean,
  connected_to_me boolean,
  pending_from_me boolean
)
language sql stable security definer set search_path = public as $$
  select
    p.id,
    p.full_name,
    p.email,
    exists (
      select 1 from public.client_trainer_links l
      where l.client_id = p.id and l.ended_at is null
    ) as has_active_trainer,
    exists (
      select 1 from public.client_trainer_links l
      where l.client_id = p.id and l.trainer_id = auth.uid() and l.ended_at is null
    ) as connected_to_me,
    exists (
      select 1 from public.trainer_client_requests r
      where r.client_id = p.id and r.trainer_id = auth.uid() and r.status = 'pending'
    ) as pending_from_me
  from public.profiles p
  where length(trim(coalesce(p_query, ''))) >= 2
    and exists (
      select 1 from public.profiles me
      left join public.trainer_profiles mt on mt.user_id = me.id
      where me.id = auth.uid()
        and me.role = 'trainer'
        and me.account_status = 'active'
        and coalesce(mt.status, 'pending') <> 'suspended'
    )
    and p.role = 'client'
    and p.account_status = 'active'
    and (
      p.full_name ilike '%' || trim(p_query) || '%'
      or p.email ilike '%' || trim(p_query) || '%'
    )
  order by p.full_name asc, p.email asc
  limit 10;
$$;

-- 2. Trainer sends a direct connection request to a registered client.
create or replace function public.send_client_connection_request(p_client_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_tid uuid := auth.uid();
  v_req_id uuid;
begin
  if v_tid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not exists (
    select 1 from public.profiles p
    left join public.trainer_profiles tp on tp.user_id = p.id
    where p.id = v_tid and p.role = 'trainer' and p.account_status = 'active'
      and coalesce(tp.status, 'pending') <> 'suspended'
  ) then
    return jsonb_build_object('ok', false, 'error', 'Only active trainer accounts can send requests.');
  end if;
  if p_client_id = v_tid then
    return jsonb_build_object('ok', false, 'error', 'You cannot connect with your own account.');
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = p_client_id and p.role = 'client' and p.account_status = 'active'
  ) then
    return jsonb_build_object('ok', false, 'error', 'Client account not found. Ask the client to register first.');
  end if;
  if exists (
    select 1 from public.client_trainer_links l
    where l.client_id = p_client_id and l.trainer_id = v_tid and l.ended_at is null
  ) then
    return jsonb_build_object('ok', false, 'error', 'This client is already connected to you.');
  end if;
  if exists (
    select 1 from public.client_trainer_links l
    where l.client_id = p_client_id and l.ended_at is null
  ) then
    return jsonb_build_object('ok', false, 'error', 'This client is already connected to another trainer.');
  end if;
  if exists (
    select 1 from public.trainer_client_requests r
    where r.trainer_id = v_tid and r.client_id = p_client_id and r.status = 'pending'
  ) then
    return jsonb_build_object('ok', false, 'error', 'A request is already pending for this client.');
  end if;

  insert into public.trainer_client_requests (trainer_id, client_id, status)
  values (v_tid, p_client_id, 'pending')
  returning id into v_req_id;

  return jsonb_build_object('ok', true, 'id', v_req_id);
end $$;

-- 3. Trainer cancels their own pending request.
create or replace function public.cancel_client_connection_request(p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  update public.trainer_client_requests
  set status = 'cancelled', responded_at = now(), updated_at = now()
  where id = p_request_id and trainer_id = auth.uid() and status = 'pending';
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Pending request not found.');
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- 4. Client approves or rejects an incoming request addressed to them.
create or replace function public.respond_client_connection_request(p_request_id uuid, p_accept boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_cid uuid := auth.uid();
  v_req public.trainer_client_requests%rowtype;
begin
  if v_cid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  select * into v_req
  from public.trainer_client_requests
  where id = p_request_id and client_id = v_cid and status = 'pending'
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'This request is no longer pending.');
  end if;

  if not coalesce(p_accept, false) then
    update public.trainer_client_requests
    set status = 'rejected', responded_at = now(), updated_at = now()
    where id = v_req.id;
    return jsonb_build_object('ok', true, 'status', 'rejected');
  end if;

  if exists (
    select 1 from public.client_trainer_links
    where client_id = v_cid and ended_at is null
  ) then
    return jsonb_build_object('ok', false, 'error', 'You already have a connected trainer. Remove your current trainer first.');
  end if;

  if not exists (
    select 1 from public.profiles tp
    left join public.trainer_profiles t on t.user_id = tp.id
    where tp.id = v_req.trainer_id
      and tp.role = 'trainer'
      and tp.account_status = 'active'
      and coalesce(t.status, 'pending') <> 'suspended'
  ) then
    return jsonb_build_object('ok', false, 'error', 'This trainer account is no longer active.');
  end if;

  insert into public.client_trainer_links (client_id, trainer_id)
  values (v_cid, v_req.trainer_id);

  update public.trainer_client_requests
  set status = 'approved', responded_at = now(), updated_at = now()
  where id = v_req.id;

  -- Reject any other pending requests for this client automatically.
  update public.trainer_client_requests
  set status = 'rejected', responded_at = now(), updated_at = now()
  where client_id = v_cid and id <> v_req.id and status = 'pending';

  return jsonb_build_object('ok', true, 'status', 'approved', 'trainer_id', v_req.trainer_id);
end $$;

-- 5. Client removes their current trainer connection (immediately revokes RLS access while keeping all history).
create or replace function public.remove_my_trainer()
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_cid uuid := auth.uid();
  v_tids uuid[];
begin
  if v_cid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in again.');
  end if;
  if not exists (
    select 1 from public.profiles where id = v_cid and role = 'client'
  ) then
    return jsonb_build_object('ok', false, 'error', 'Only client accounts can remove a trainer.');
  end if;

  select array_agg(trainer_id) into v_tids
  from public.client_trainer_links
  where client_id = v_cid and ended_at is null;

  if v_tids is null or array_length(v_tids, 1) is null then
    return jsonb_build_object('ok', false, 'error', 'No active trainer connection found.');
  end if;

  update public.client_trainer_links
  set ended_at = now()
  where client_id = v_cid and ended_at is null;

  update public.trainer_client_requests
  set status = 'removed', responded_at = now(), updated_at = now()
  where client_id = v_cid and trainer_id = any(v_tids) and status = 'approved';

  -- Also ensure a history row exists if the link was originally created by Admin without a request row.
  insert into public.trainer_client_requests (trainer_id, client_id, status, responded_at)
  select tid, v_cid, 'removed', now()
  from unnest(v_tids) as tid
  where not exists (
    select 1 from public.trainer_client_requests r
    where r.trainer_id = tid and r.client_id = v_cid and r.status = 'removed'
      and r.updated_at >= now() - interval '5 seconds'
  );

  return jsonb_build_object('ok', true);
end $$;

-- 6. List connection requests for the signed-in trainer or client (including history).
create or replace function public.list_my_connection_requests()
returns table (
  id uuid,
  trainer_id uuid,
  trainer_name text,
  trainer_email text,
  client_id uuid,
  client_name text,
  client_email text,
  status text,
  created_at timestamptz,
  responded_at timestamptz,
  updated_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select
    r.id,
    r.trainer_id,
    tp.full_name as trainer_name,
    tp.email     as trainer_email,
    r.client_id,
    cp.full_name as client_name,
    cp.email     as client_email,
    r.status,
    r.created_at,
    r.responded_at,
    r.updated_at
  from public.trainer_client_requests r
  join public.profiles tp on tp.id = r.trainer_id
  join public.profiles cp on cp.id = r.client_id
  where r.trainer_id = auth.uid() or r.client_id = auth.uid()
  order by r.updated_at desc
  limit 100;
$$;

revoke all on function
  public.is_live_pair(uuid, uuid),
  public.my_trainer(),
  public.my_clients(),
  public.search_registered_clients(text),
  public.send_client_connection_request(uuid),
  public.cancel_client_connection_request(uuid),
  public.respond_client_connection_request(uuid, boolean),
  public.remove_my_trainer(),
  public.list_my_connection_requests()
from public, anon;

grant execute on function
  public.is_live_pair(uuid, uuid),
  public.my_trainer(),
  public.my_clients(),
  public.search_registered_clients(text),
  public.send_client_connection_request(uuid),
  public.cancel_client_connection_request(uuid),
  public.respond_client_connection_request(uuid, boolean),
  public.remove_my_trainer(),
  public.list_my_connection_requests()
to authenticated;
