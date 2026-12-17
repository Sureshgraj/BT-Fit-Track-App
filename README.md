# BT Fit Track: Android app + cloud accounts

`www/index.html` is the app. `www/ft-cloud.js` adds Supabase sign-up/sign-in and the trainer–client link. `www/ft-config.js` holds your Supabase URL and anon key.

## Turn on cloud accounts (so two phones share accounts)
1. In Supabase, run the admin project's SQL files in order (`schema.sql` … `phase8_hardening.sql`), then **`phase9_app_access.sql`** and **`phase10_shared_data.sql`** (copies are in this folder).
2. Supabase → Authentication → Providers → Email: for testing, turn **Confirm email** off (or keep it on: the app handles both).
3. Edit `www/ft-config.js`: put your **Project URL** and **anon public** key. Never the service_role key.
4. Commit and push; GitHub builds a new APK (see `.github/workflows/android.yml`).
Until step 3 is done the app behaves exactly as before.

## What is shared in this step
Accounts (sign-up, sign-in from any phone), trainer registration (appears as Pending in the admin site), suspension lock-out, and the trainer–client link made by the admin: the trainer's client list shows the linked client, and the client's "My trainer" shows the trainer.
## Step 2: plans and workout logs shared between a trainer and their client (`www/ft-sync.js`)
Shared: workout plans, assigned workouts, weekly goals and their progress, reminders, sessions, the client's workout logs and completion, check-ins, the shared progress record, and the trainer's client record (goal, start/target weight).
- Trainer-owned (client cannot change them, enforced by the database): plans, assigned workouts, weekly goals, reminders, the client record.
- Syncs about 1.5 s after a change, every 20 s while the app is open, and when the app comes back to the screen. Works from several phones for the same account.
- Only the client and their currently assigned trainer can see a pair's data. Admins cannot. If the admin unlinks or suspends someone, sharing stops at once. A new trainer starts with none of the old trainer's data.
- If two phones change the same item at the same time, the one that syncs last wins. Items changed while offline are sent when the phone is back online.
- A screen refresh after incoming changes waits until you are not typing.
## Step 3a: trainer profile and certificate uploads (`www/ft-trainer.js`)
Run `phase11_trainer_profile.sql` in the Supabase SQL editor first (after phases 9 and 10).
- Professional Details (specialities, experience, qualification, certificates list, gym, bio) is saved to the cloud and restored on a new phone. Admin-visible columns (specialities, experience, bio, certifications) are filled so the admin site shows them. Photo and personal sound file are NOT uploaded.
- A new "Certificate files" box in Professional Details uploads JPG/PNG/WebP/PDF up to 10 MB to the trainer's private folder; admin reviews them and the trainer sees Pending / Verified / Rejected.
## Step 3b: community posts (`www/ft-community.js`)
Run `phase12_community_app.sql` (after phase 11). Then turn Community on for every client (the in-app switch is overridden by the cloud value):
`insert into public.app_flags (key, value) values ('community_enabled', true) on conflict (key) do update set value = excluded.value, updated_at = now();`
- Shared between clients: public posts, comments, likes, reports. Admin removal/blocking reaches every phone. Other members show under a made-up address + display name; real e-mails are never shared.
- NOT shared: photos/videos, stories, messages, follows/friends, groups, challenges, "friends only" posts, posts of private accounts. Trainers do not take part.
- The first sync publishes the client's existing public local posts.
## Still only on each phone
Exercise videos and their trainer reviews, photos, notifications, the "Nutrition/diet" data, and the items listed as not shared above.

## Tests
`node tests/cloud.test.mjs`, `sync.test.mjs`, `trainer.test.mjs`, `community.test.mjs`; Playwright, fake Supabase. The database rules are tested in the admin project (`npm run test:sql`).
