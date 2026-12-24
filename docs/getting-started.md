# Getting started

Get Umaykan running locally and complete one useful admin action. About 10 minutes.

## Prerequisites

* Node.js 20+
* npm

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Start the dev server without a remote database:

```bash
env -u DATABASE_URL -u SUPABASE_DB_URL npm run dev
```

3. Open [http://127.0.0.1:3457](http://127.0.0.1:3457).

You should see the platform home at `/`.

## Sign in (seeded demo)

| Role | Email | Password |
| --- | --- | --- |
| Platform admin | `admin@umaykan.local` | `Admin123!local` |
| Resort owner | `owner@silong.local` | `Owner123!local` |

PGlite seeds these automatically. Against Supabase, set `UMAYKAN_SEED_DEMO=1` then `npm run seed:demo`.

1. Open `/login`.
2. Sign in as platform admin or the demo owner.
3. Admin → `/admin`. Owner → `/owner/dashboard` (live bookings from the DB).

## Try one guest path

1. Open `/silong-private-pool/book`.
2. Enter stay details, accept terms, type your full name as signature.
3. Note the 8-character booking number on the confirmation.
4. Open `/guest` and look it up with that number + last name.

Demo lookup without booking: `REYES7K2` + `Reyes`.

## First admin actions

1. **Admin → Owners**: create an owner (Resend sends the temp password when `RESEND_API_KEY` is set; otherwise the toast shows it once).
2. **Admin → Resorts**: create a resort with PSGC location and assign an owner.
3. Open the new `/{slug}` page.

## Production path

1. Complete [Supabase setup](supabase-setup.md).
2. Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`.
3. Set Resend secrets for owner invites.
4. Confirm `GET /api/health` shows `database: "supabase"` and `resendConfigured: true`.

## Next steps

* Wire Make: [Make webhooks](make-webhooks.md)
* Owner console: `/owner/dashboard` after owner login
