# BahayLink Design Spec

**Date:** 2026-12-01 (Asia/Manila)  
**Product:** BahayLink — booking ops for Philippine home resorts  
**Status:** Slice 1 approved for autonomous build (background cloud agent; assumptions locked below)

## 1. Problem

Philippine home resorts (private-pool villas, staycation houses) mostly take bookings on Facebook Messenger. The owner negotiates dates, collects a GCash/bank deposit, then confirms verbally. There is no durable confirmation page for the guest and no operational board or accounting view for the owner.

## 2. Product positioning

**BahayLink turns a Facebook deposit into a shareable booking confirmation and gives the resort owner a post-it style ops board plus a simple peso ledger.**

This is **not** an Airbnb marketplace. Slice 1 serves **one resort business** per deployment.

## 3. Scope decomposition

| Slice | What | Who / when |
| --- | --- | --- |
| **1 · Web core** | Landing, public confirmation link, owner dashboard, kanban board, accounting, Make webhook API, seed data | **This project — now** |
| **2 · Make + Facebook bot** | Messenger AI chatbot, payment acknowledgment, call webhook, send link | Owner builds later in Make (contract defined here) |
| **3 · Later** | In-app GCash/Maya, guest accounts, multi-property marketplace | Out of scope |

## 4. Goals (Slice 1)

1. Public resort landing that feels like a Philippine home resort, not a SaaS template.
2. Public `/b/[token]` page proving the stay is reserved and the **initial payment was recorded**.
3. Owner can see dashboard, move bookings on a post-it board through the stay lifecycle, and review accounting in PHP.
4. Make (later) can create a confirmed booking via authenticated webhook and receive the share URL.
5. App is demoable with seed data before Make is connected.

### Non-goals (Slice 1)

- Building the Make scenario or Facebook app in this repo
- Online payment capture inside the web app
- Guest login / guest dashboard
- Multi-resort search or marketplace
- Channel manager / Airbnb sync
- SMS / email providers (Make can send messages later)

## 5. Users

| Actor | Needs |
| --- | --- |
| **Guest** | Clear confirmation they can screenshot/share; dates, guests, paid vs due |
| **Resort owner** | See today’s flow, move cards, track deposits/balances |
| **Make bot** | One reliable API to create a paid reservation and get a link |

**Publish visibility (from feasibility review):** Cursor publish is all-or-nothing. **Public** is required so guests can open `/` and `/b/[token]`. Owner routes use a dual gate: Cursor identity when present (private/team), otherwise `OWNER_ACCESS_SECRET` via `/owner/login` cookie (or `x-owner-secret`). No full auth product.

## 6. Architecture approaches

### A — Next.js monolith + Postgres + Make webhook (**chosen**)

Single App Router app: public pages + owner pages + route handlers. Cursor apps-database (Postgres in publish, PGlite locally). Make posts to `/api/webhooks/make/bookings`.

- Pros: one deploy, shared types, fast MVP, matches Cursor publish path  
- Cons: webhook and UI share a process (acceptable for single resort)

### B — Separate booking API + static landing

- Pros: cleaner boundary  
- Cons: two deploys, slower for Slice 1, no product win yet

### C — Google Sheets as system of record

- Pros: owner familiarity  
- Cons: weak kanban, weak shareable tokens, race conditions

**Decision:** Approach A.

## 7. System context

```
Facebook Messenger
        │
        ▼
Make.com AI Chatbot (Slice 2 — later)
        │  payment confirmed outside app
        ▼
POST /api/webhooks/make/bookings  (shared secret)
        │
        ▼
BahayLink (Next.js + Postgres)
   ├── /                 public landing
   ├── /b/[token]        guest confirmation
   ├── /dashboard        owner
   ├── /board            owner kanban
   └── /accounting       owner ledger
```

## 8. Booking status machine

Allowed statuses and transitions:

| Status | Meaning | Typical entry |
| --- | --- | --- |
| `inquiry` | Dates discussed; no payment yet | Manual / future bot |
| `reserved` | Initial payment recorded | **Make webhook (default)** |
| `confirmed` | Fully ready for arrival (balance optional policy) | Owner moves card |
| `checked_in` | Guest on property | Owner |
| `checked_out` | Stay complete | Owner |
| `cancelled` | Released | Owner |

Rules:

- Make webhook creates bookings in `reserved` when `deposit_amount > 0` and `payment_confirmed: true`.
- Owner may drag cards between columns except: cancelled cards are not returned to active columns without an explicit “restore” action (Slice 1: cancel is terminal on the board UI; restore can be a button on the card detail).
- Confirmation page shows a **payment confirmed** state only if at least one `deposit` ledger entry exists with status `cleared`.

## 9. Data model

### `resort`

| Column | Type | Notes |
| --- | --- | --- |
| id | text PK | uuid |
| name | text | e.g. “Silong Private Pool” |
| tagline | text | |
| description | text | |
| location_label | text | “Sta. Rosa, Laguna” |
| facebook_url | text | Messenger / page link |
| contact_phone | text | |
| hero_image_url | text | |
| currency | text | always `PHP` in Slice 1 |
| timezone | text | `Asia/Manila` |
| owner_sub | text | Cursor identity `sub` when claimed; empty = any signed-in owner in demo |
| created_at | timestamptz | |

### `bookings`

| Column | Type | Notes |
| --- | --- | --- |
| id | text PK | uuid |
| resort_id | text FK | |
| public_token | text unique | opaque share token |
| status | text | enum above |
| guest_name | text | |
| guest_phone | text | |
| guest_facebook_name | text | optional |
| check_in | date | Manila calendar date |
| check_out | date | |
| guests_count | int | |
| unit_label | text | “Whole villa” / “Pool house” |
| total_amount_centavos | int | store money as integer centavos |
| deposit_amount_centavos | int | |
| notes | text | |
| source | text | `make` \| `manual` \| `seed` |
| external_ref | text | Make execution / conversation id |
| board_order | int | sort within column |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `ledger_entries`

| Column | Type | Notes |
| --- | --- | --- |
| id | text PK | |
| booking_id | text FK | |
| kind | text | `deposit` \| `balance` \| `extra` \| `refund` |
| label | text | |
| amount_centavos | int | positive money in; refunds negative or kind=refund |
| status | text | `cleared` \| `pending` |
| paid_at | timestamptz | |
| method | text | `gcash` \| `bank` \| `cash` \| `other` |
| created_at | timestamptz | |

Derived: `amount_paid` = sum cleared; `balance_due` = total − paid.

## 10. Make webhook contract

`POST /api/webhooks/make/bookings`  
Header: `Authorization: Bearer <MAKE_WEBHOOK_SECRET>`  
Content-Type: `application/json`

### Request

```json
{
  "guest_name": "Ana Reyes",
  "guest_phone": "+639171234567",
  "guest_facebook_name": "Ana R.",
  "check_in": "2026-12-20",
  "check_out": "2026-12-22",
  "guests_count": 6,
  "unit_label": "Whole villa",
  "total_amount": 12000,
  "deposit_amount": 6000,
  "payment_confirmed": true,
  "payment_method": "gcash",
  "notes": "Late check-in ~3pm",
  "external_ref": "make-exec-123"
}
```

Amounts in the JSON body are **PHP pesos** (whole pesos). The API converts to centavos.

### Success response `201`

```json
{
  "booking_id": "…",
  "public_token": "…",
  "status": "reserved",
  "confirmation_url": "https://<host>/b/…",
  "amount_paid": 6000,
  "balance_due": 6000
}
```

### Errors

- `401` invalid/missing secret  
- `400` validation (missing dates, `payment_confirmed` false, deposit ≤ 0, checkout ≤ checkin)  
- `409` duplicate `external_ref`  
- `500` unexpected

Idempotency: same `external_ref` returns the existing booking (`200`) instead of creating a duplicate.

Local/dev secret fallback: `dev-make-webhook-secret` when `MAKE_WEBHOOK_SECRET` is unset (documented in README). Publish binds real secret via Cursor app secrets.

## 11. Routes & UI

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Resort landing |
| `/b/[token]` | Public | Confirmation |
| `/dashboard` | Owner (identity) | Overview |
| `/board` | Owner | Post-it kanban |
| `/accounting` | Owner | Ledger |
| `/api/webhooks/make/bookings` | Secret | Create booking |
| `/api/bookings/[id]/status` | Owner | Move status |
| `/api/bookings` | Owner | List / create manual |

### Landing (first viewport)

- Brand: resort name is the hero signal (**Silong Private Pool**); BahayLink stays product chrome only on owner pages
- Headline: “Your tropa’s private staycation” · Support: whole-house, private pool, no hotel lobby energy
- CTA group: Check dates / Message on Facebook (Viber optional if URL set)
- Full-bleed tropical atmosphere (lagoon pool + bamboo shade); no cards, badges, or stat strips in the hero
- Visual tokens & motion: see `2026-12-01-bahaylink-visual-ux-brief.md` (Fraunces + Figtree; lagoon/palm/sand)

### Confirmation page hierarchy

1. Resort name + “Booking confirmed” / status  
2. Guest name, dates, nights, guests, unit  
3. Payment summary: deposit paid (method), balance due  
4. Notes / house rules blurb  
5. Contact / Facebook

### Board columns

`Inquiry` · `Reserved` · `Confirmed` · `Checked in` · `Checked out` · (`Cancelled` compact lane or filter)

Card shows: guest, dates, guests count, deposit/balance chips, unit.

### Visual direction

- Atmosphere: lagoon teal, deep leaf green, sunlit sand — avoid purple SaaS, cream+terracotta cliché, broadsheet  
- Fonts: expressive display + readable body (e.g. **Fraunces** + **Source Sans 3**, or designer-revised pairing)  
- Motion: soft hero fade/rise; sticky-note lift on board hover/drag; confirmation stamp appearance

## 12. Demo seed

Resort: **Silong Private Pool** — Sta. Rosa, Laguna · sleeps 12 · private lagoon-style pool · bamboo lanai.  
Landing blurb: “Buong bahay for your tropa—private pool, grill-ready yard, quiet cul-de-sac. Book the dates, send the deposit, we’re good.”  
Seed 6–8 bookings across columns with ledger rows (include Reyes arrival with ₱3,000 balance and Santos departure settled) so dashboard, board, accounting, and one sample `/b/[token]` work offline.

## 13. Security

- Webhook bearer secret required in production (`MAKE_WEBHOOK_SECRET`)  
- Owner pages/mutations require Cursor identity **or** `OWNER_ACCESS_SECRET`  
- Publish as **public** for guest confirmation links; protect ops with the owner secret  
- Webhook rejects overlapping active stays (`409`) and idempotent `external_ref`  
- Public token is unguessable (`nanoid`)  
- No PII in client logs; confirmation page shows only what the guest already shared on FB

## 14. Testing

- Unit: money helpers, status transition guards, webhook validation  
- Integration: webhook create → confirmation page renders paid state; status move updates board  
- Manual: landing, board drag/click move, accounting totals

## 15. Open decisions locked for Slice 1

| Topic | Decision |
| --- | --- |
| Multi-currency | PHP only |
| Partial deposits | Allowed; confirmation requires deposit > 0 cleared |
| Manual booking in UI | Yes — simple form on board |
| Drag-and-drop | Click-to-move acceptable if DnD slips; prefer DnD |
| Claiming resort to `owner_sub` | First signed-in viewer may operate demo resort |

## 16. Handoff

After this spec: implementation plan at `docs/superpowers/plans/2026-12-01-bahaylink-slice1.md`, then build Slice 1.
