# harmony


## Office app (website tour requests + phone alerts)
- `/office/` is a small installable app for the owner: tour requests from the website, availability/announcement settings, and **instant push alerts** (iPhone via Safari → Share → Add to Home Screen; Android via Chrome → Install app). Short install link: **harmonylivinghouse.com/app**.
- Signs in with the existing **website PIN** (same as the Website section in staff.html). The staff portal itself is unchanged.
- One-time setup in Supabase: run `supabase/harmony_office_setup.sql`, deploy `supabase/functions/harmony-push/index.ts` as the Edge Function **harmony-push**, and add the secrets `HARMONY_VAPID_PUBLIC` / `HARMONY_VAPID_PRIVATE`.

## My Inbox (developer app)
- `/inbox/` combines website tour requests from **Precious Gift** and **Harmony** with instant alerts (installable on iPhone/Android). Sign in with each site's password once; they are stored only on that device.
- Harmony and Precious Gift share one alert key pair (set `HARMONY_VAPID_*` to the same values as `PRECIOUS_VAPID_*`) so a single phone subscription can receive both sites' alerts.
