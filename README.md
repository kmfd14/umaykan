# Umaykan

**Umaykan** (Tagalog: *come over* / *come here*) is multi-tenant booking ops for Philippine home resorts that sell on Facebook, not an Airbnb marketplace. Future home: `umaykan.ai`. Platform admins onboard clients; each resort gets a public `/{slug}` page, owner console, and Make bot APIs.

## Run locally

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open [http://127.0.0.1:3457](http://127.0.0.1:3457).

| Surface | Path |
| --- | --- |
| Platform home | `/` |
| Sample resort | `/silong-private-pool` |
| Sample confirmation | `/b/demo-silong-reyes` |
| Review-eligible stay | `/b/demo-silong-santos` |
| Login | `/login` |
| Admin | `/admin` |
| Owner | `/owner/dashboard` |
| Owner photos + landing preview | `/owner/media` |
| Owner BIR seal | `/owner/bir` |
| Owner terms & payment QR | `/owner/payment` |
| Guest book hold (terms → QR) | `/{slug}/book` |
| Guest Booking lookup (8-char number + last name) | `/guest` |

Booking references are **8 alphanumeric characters** (e.g. local demo `REYES7K2` + last name `Reyes`).

### Local seed accounts

- Platform admin: `admin@umaykan.local` / `Admin123!local`
- Resort owner: `owner@silong.local` / `Owner123!local`

Published hosts require `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` (no local defaults). Per-resort bot API keys and webhook secrets are generated in **Admin → resort → Secrets** (shown once).

### Backend (Supabase Postgres)

Locally the app uses in-process **PGlite** when no remote URL is set. For a real backend, create a Supabase project and set:

| Secret | Purpose |
| --- | --- |
| `SUPABASE_DB_URL` | Transaction pooler URI (Dashboard → Connect → Transaction pooler, port `6543`) |
| `SUPABASE_DB_URL_UNPOOLED` | Session / direct URI for migrations (port `5432`) |
| `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` | First platform admin on published hosts |

Then run migrations once against the unpooled URL:

```bash
SUPABASE_DB_URL_UNPOOLED='postgresql://…' SUPABASE_DB_URL='postgresql://…' npm run build
```

Or paste each file under `migrations/` (in order) into the Supabase SQL editor. Details: `docs/supabase-setup.md`.

MCP OAuth is optional. This Cloud Agent path does not need the Supabase MCP sign-in link; the connection string is enough.

### Email invites (Resend)

Creating an owner generates a temporary password and sends it with Resend when `RESEND_API_KEY` is set. Optional `RESEND_FROM_EMAIL` (e.g. `Umaykan <noreply@yourdomain.com>`). Get a key at [resend.com/api-keys](https://resend.com/api-keys). Without the key, local/dev shows the temp password once in the admin toast.

## Make integrations

Auth is **per resort**: rotate secrets in the admin console, then send `Authorization: Bearer <plaintext>`.

### Rates

`GET /api/resorts/{slug}/rates`

### Bot personality

`GET /api/resorts/{slug}/bot-profile`

### Create booking (payment confirmed)

`POST /api/webhooks/make/bookings`

```bash
curl -s -X POST http://127.0.0.1:3457/api/webhooks/make/bookings \
  -H "Authorization: Bearer <webhook-secret-from-admin>" \
  -H "Content-Type: application/json" \
  -d '{
    "resort_slug": "silong-private-pool",
    "guest_name": "Ana Reyes",
    "guest_phone": "+639171234567",
    "check_in": "2026-12-20",
    "check_out": "2026-12-22",
    "guests_count": 6,
    "total_amount": 12000,
    "deposit_amount": 6000,
    "payment_confirmed": true,
    "payment_method": "gcash",
    "external_ref": "make-demo-1"
  }'
```

Returns `confirmation_url`. Same `external_ref` is idempotent **per resort** (scoped to `resort_slug`). Empty webhook hash → `503 webhook_not_configured`.

Local-only seed bookings and guessable demo confirmation tokens are not created on published hosts.

## Stack

Next.js · TypeScript · Tailwind · shadcn/ui · Postgres (PGlite locally, Supabase remotely) · Resend · email/password sessions · scrypt passwords · hashed bot/webhook secrets

Specs: `docs/superpowers/specs/`. Plan: `docs/superpowers/plans/2026-12-01-bahaylink-multitenant.md`.

## Tests

```bash
npm test
env -u DATABASE_URL npm run build
```
