-- FitTrack Phase 14: extend shared_items to sync V2 Workout Management data
-- (weekly schedules, date-wise daily workouts, daily workout settings, custom exercise thumbnails, and client workout logs).
-- Safe to re-run. Run in Supabase SQL Editor after phase10_shared_data.sql.
-- Trainer-owned (client read-only): plan, assign, goals, remind, clientrec, tprofile, wsch, ds, dsset, wimg.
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
    'wsch','ds','dslog','dsset','wimg'
  ));

drop policy if exists "pair writes shared items" on public.shared_items;
create policy "pair writes shared items" on public.shared_items for insert to authenticated
  with check (
    (client_id = auth.uid() or trainer_id = auth.uid())
    and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec','tprofile','wsch','ds','dsset','wimg') or trainer_id = auth.uid())
  );

drop policy if exists "pair updates shared items" on public.shared_items;
create policy "pair updates shared items" on public.shared_items for update to authenticated
  using (
    (client_id = auth.uid() or trainer_id = auth.uid())
    and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec','tprofile','wsch','ds','dsset','wimg') or trainer_id = auth.uid())
  )
  with check (
    (client_id = auth.uid() or trainer_id = auth.uid())
    and public.is_live_pair(client_id, trainer_id)
    and (kind not in ('plan','assign','goals','remind','clientrec','tprofile','wsch','ds','dsset','wimg') or trainer_id = auth.uid())
  );
