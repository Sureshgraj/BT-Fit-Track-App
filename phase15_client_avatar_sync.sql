-- FitTrack Phase 15: sync client profile picture (cavatar) to their assigned trainer.
-- Safe to re-run (also includes all Phase 14 kinds). Run in Supabase SQL Editor after phase10_shared_data.sql.
-- Trainer-owned (client read-only): plan, assign, goals, remind, clientrec, tprofile, wsch, ds, dsset, wimg.
-- Client-owned (trainer read-only): cavatar.
-- Either side of the live pair may write: session, comp, wlog, wprog, wchk, prog, dslog.

do $$
declare r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.shared_items'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%kind%'
  loop
    execute format('alter table public.shared_items drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.shared_items
  add constraint shared_items_kind_check
  check (kind in (
    'plan','assign','goals','remind','session','clientrec','comp','wlog','wprog','wchk','prog','tprofile',
    'wsch','ds','dslog','dsset','wimg','cavatar'
  ));

drop policy if exists "pair writes shared items" on public.shared_items;
create policy "pair writes shared items" on public.shared_items for insert to authenticated
  with check (
    (client_id = auth.uid() or trainer_id = auth.uid())
    and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec','tprofile','wsch','ds','dsset','wimg') or trainer_id = auth.uid())
    and (kind <> 'cavatar' or client_id = auth.uid())
  );

drop policy if exists "pair updates shared items" on public.shared_items;
create policy "pair updates shared items" on public.shared_items for update to authenticated
  using (
    (client_id = auth.uid() or trainer_id = auth.uid())
    and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec','tprofile','wsch','ds','dsset','wimg') or trainer_id = auth.uid())
    and (kind <> 'cavatar' or client_id = auth.uid())
  )
  with check (
    (client_id = auth.uid() or trainer_id = auth.uid())
    and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec','tprofile','wsch','ds','dsset','wimg') or trainer_id = auth.uid())
    and (kind <> 'cavatar' or client_id = auth.uid())
  );
