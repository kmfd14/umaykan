# BahayLink — Silong Private Pool

Ops web app for a Philippine home resort that books on Facebook: public landing, shareable payment-confirmed booking links, owner dashboard, post-it reservation board, and peso accounting.

Make.com (Facebook chatbot) is **out of this repo for now**. When payment is confirmed in chat, Make should `POST` to the webhook below and share the returned confirmation URL with the guest.

## Run locally

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open [http://127.0.0.1:3457](http://127.0.0.1:3457).

- Landing: `/`
- Sample confirmation: `/b/demo-silong-reyes`
- Owner login: `/owner/login` → `/dashboard`, `/board`, `/accounting`

**Publish as public** so guests can open confirmation links. Owner tools use `OWNER_ACCESS_SECRET` (local fallback `dev-owner-access`). On private/team Cursor apps, signed-in identity also unlocks owner routes.

## Make webhook

`POST /api/webhooks/make/bookings`  
Header: `Authorization: Bearer <MAKE_WEBHOOK_SECRET>`  
Local fallback secret: `dev-make-webhook-secret`

Example:

```bash
curl -s -X POST http://127.0.0.1:3457/api/webhooks/make/bookings \
  -H "Authorization: Bearer dev-make-webhook-secret" \
  -H "Content-Type: application/json" \
  -d '{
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

Returns `confirmation_url` for the guest. Same `external_ref` is idempotent.

## Stack

Next.js · TypeScript · Tailwind · shadcn/ui · Postgres (PGlite locally) · Cursor app identity

Design notes live in `docs/superpowers/specs/`. Implementation plan: `docs/superpowers/plans/2026-12-01-bahaylink-slice1.md`.

## Tests

```bash
npm test
env -u DATABASE_URL npm run build
```
