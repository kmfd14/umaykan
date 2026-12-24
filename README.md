# Umaykan

<p align="center">
  <img src="docs/assets/umaykan-mark.svg" alt="Umaykan wordmark." width="480" />
</p>

**Umaykan** (Tagalog: *come over* / *come here*) is multi-tenant booking ops for Philippine home resorts that sell on Facebook.

Use it when you need confirmation links, owner boards, peso ledgers, and Make bot APIs without building an Airbnb clone. It provides:

* Public `/{slug}` resort pages and guest booking holds
* Owner console (board, rates, media, terms, payment QR, BIR seal)
* Platform admin for owners and resorts (one owner, many resorts)
* Resend owner invites and Supabase Postgres in production

> [!IMPORTANT]
> Umaykan is **ops software for resorts you already sell**, not a public marketplace. Guests do not browse inventory across properties.

## Tech stack

<p align="left">
  <img src="https://cdn.simpleicons.org/nextdotjs/000000" width="32" height="32" alt="Next.js">
  <img src="https://cdn.simpleicons.org/typescript/3178C6" width="32" height="32" alt="TypeScript">
  <img src="https://cdn.simpleicons.org/react/61DAFB" width="32" height="32" alt="React">
  <img src="https://cdn.simpleicons.org/tailwindcss/06B6D4" width="32" height="32" alt="Tailwind CSS">
  <img src="https://cdn.simpleicons.org/postgresql/4169E1" width="32" height="32" alt="PostgreSQL">
  <img src="https://cdn.simpleicons.org/supabase/3FCF8E" width="32" height="32" alt="Supabase">
  <img src="https://cdn.simpleicons.org/resend/000000" width="32" height="32" alt="Resend">
</p>

Next.js 16 · TypeScript · React 19 · Tailwind · shadcn/ui · PGlite (local) / Supabase (remote) · Resend · Vitest

## Install

About 2 minutes on a laptop with Node 20+.

1. Clone this repository and enter it.
2. Install dependencies:

```bash
npm install
```

3. Start the app on port `3457` without a remote database:

```bash
env -u DATABASE_URL -u SUPABASE_DB_URL npm run dev
```

4. Open [http://127.0.0.1:3457](http://127.0.0.1:3457).

## Quick start

1. Sign in as platform admin:
   * Email: `admin@umaykan.local`
   * Password: `Admin123!local`
2. Open `/admin` or the sample resort `/silong-private-pool`.
3. Owner demo login: `owner@silong.local` / `Owner123!local` (PGlite auto; Supabase: `UMAYKAN_SEED_DEMO=1` then `npm run seed:demo`).

| Goal | Path |
| --- | --- |
| Platform home | `/` |
| Sample resort | `/silong-private-pool` |
| Guest book hold | `/silong-private-pool/book` |
| Guest lookup (8-char ref + last name) | `/guest` |
| Sample confirmation | `/b/demo-silong-reyes` |
| Login | `/login` |
| Admin | `/admin` |
| Owner dashboard | `/owner/dashboard` |

> [!TIP]
> Local Guest Booking demo: booking number `REYES7K2`, last name `Reyes`.

<!-- VISUAL SUGGESTION [SCREENSHOT]:
Add a screenshot of /silong-private-pool hero here.
Show brand name, headline, and one CTA.
Purpose: Show the consumer-facing resort landing in one glance.
-->

## Features

* Platform landing (`/`) separate from each resort `/{slug}` page
* Inquiry hold flow: terms checkbox + typed signature → payment QR → owner confirms deposit
* 8-character booking references and `/guest` lookup by number + last name
* PSGC address picker (region → barangay) for resorts
* Make webhooks for rates, bot profile, and paid bookings
* `GET /api/health` for database / Resend / bootstrap status (no secrets)

## Configuration

Copy [`.env.example`](.env.example) to `.env.local` and fill what you need.

Local PGlite needs no secrets. Production (or any remote Postgres) needs these environment variables:

| Name | Required when | Purpose |
| --- | --- | --- |
| `SUPABASE_DB_URL` | Remote DB | Transaction pooler URI (port `6543`) |
| `SUPABASE_DB_URL_UNPOOLED` | Migrations | Direct / session URI (port `5432`) |
| `BOOTSTRAP_ADMIN_EMAIL` | Remote / published | First platform admin email |
| `BOOTSTRAP_ADMIN_PASSWORD` | Remote / published | First platform admin password |
| `RESEND_API_KEY` | Owner invites | Resend sending key |
| `RESEND_FROM_EMAIL` | Owner invites | e.g. `Umaykan <noreply@YOUR-DOMAIN>` |

Full Supabase steps: [docs/supabase-setup.md](docs/supabase-setup.md).

## Make webhooks

Auth is per resort. Rotate secrets in **Admin → resort → Secrets**, then send `Authorization: Bearer YOUR-PLAINTEXT-SECRET`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/resorts/{slug}/rates` | Active rates |
| `GET` | `/api/resorts/{slug}/bot-profile` | Bot personality |
| `POST` | `/api/webhooks/make/bookings` | Create booking when payment is confirmed |

Example create (replace the bearer token):

```bash
curl -s -X POST http://127.0.0.1:3457/api/webhooks/make/bookings \
  -H "Authorization: Bearer YOUR-WEBHOOK-SECRET" \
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

Same `external_ref` is idempotent per resort. Empty webhook hash returns `503 webhook_not_configured`.

Details: [docs/make-webhooks.md](docs/make-webhooks.md).

## Documentation

| Guide | Description |
| --- | --- |
| [Getting started](docs/getting-started.md) | Local run, demos, first admin actions |
| [Branding](docs/branding.md) | Colors, Fredoka / Nunito, wordmark assets |
| [Supabase setup](docs/supabase-setup.md) | Connection strings, migrations, RLS |
| [Make webhooks](docs/make-webhooks.md) | Bot and booking API payloads |
| [Contributing](CONTRIBUTING.md) | Branch, test, PR checklist |

Design notes live under `docs/superpowers/`.

## Tests

```bash
npm test
env -u DATABASE_URL npm run build
```

## Contributing

1. Read [CONTRIBUTING.md](CONTRIBUTING.md).
2. Open a feature branch from `main`.
3. Run `npm test` before you open a pull request.

## License

[MIT](LICENSE)
