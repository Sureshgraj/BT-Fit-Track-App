-- FitTrack Phase 11 (step 3a): trainer profile saved in the cloud (so it follows the trainer to a new phone). Safe to re-run. Run after phase10.
-- The columns speciality / certification / phone / experience_years / bio already exist (phases 1 and 3) and are what the ADMIN sees.
-- app_data keeps the rest of what the app stores for the trainer (qualifications, gym name, specialisations list...) so a new phone can restore it.
-- The profile photo is NOT stored here. Certificate FILES go to the private bucket trainer-certificates (phase 3).
alter table public.trainer_profiles add column if not exists app_data jsonb;
alter table public.trainer_profiles drop constraint if exists trainer_profiles_app_data_size;
alter table public.trainer_profiles add constraint trainer_profiles_app_data_size check (app_data is null or pg_column_size(app_data) <= 100000);
-- Read/update of one's own row already exists (phase 9). Verification fields stay admin-only (trigger from phase 3).
