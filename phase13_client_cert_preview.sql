-- FitTrack Phase 13: allow an actively linked client to preview their verified trainer's uploaded certificates.
-- Safe to re-run. Run in Supabase SQL Editor after phase10_shared_data.sql.
-- Access rule: SELECT only, strictly limited to objects in bucket "trainer-certificates" whose first folder
-- segment matches a trainer currently paired with auth.uid() via public.is_live_pair(...) (verified + active trainer,
-- active client, active link with ended_at IS NULL).

drop policy if exists "linked clients read trainer certificates" on storage.objects;
create policy "linked clients read trainer certificates"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'trainer-certificates'
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_live_pair(auth.uid(), ((storage.foldername(name))[1])::uuid)
    else false
  end
);
