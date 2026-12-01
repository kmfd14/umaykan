# BahayLink Multi-Tenant Platform Design

**Date:** 2026-12-01 (Asia/Manila)  
**Status:** Implemented (Slice 2 multi-tenant); plan at `docs/superpowers/plans/2026-12-01-bahaylink-multitenant.md`  
**Supersedes (auth / tenancy):** single-resort assumptions in `2026-12-01-bahaylink-design.md` §5 and §13 for Slice 2+  
**Keeps:** Silong visual language (`2026-12-01-bahaylink-visual-ux-brief.md`), booking lifecycle, PHP / Asia/Manila, Make webhook pattern (now per-resort)

## 1. Product positioning

BahayLink is **your** platform for Philippine home-resort clients:

- **You (platform admin)** onboard each client business, configure that resort’s **AI chatbot personality / presentation**, and run Make workflows that call **your** APIs.
- **Owners** run ops (board, accounting, photos) and own **pricing**.
- **Guests** see a per-resort site at `/{slug}`, get payment-confirmed booking links, and may leave a review **only via that booking token after checkout**.

This is still **not** an Airbnb marketplace search product.

## 2. Roles

| Role | Auth | Responsibilities |
| --- | --- | --- |
| `platform_admin` | Email + password | Register owners & resorts; set slug; configure bot personality/presentation notes; issue/rotate **bot API keys** and **webhook secrets** per resort; deactivate accounts |
| `owner` | Email + password | Edit pricelist; upload facility/room photos; booking board; accounting; resort profile copy that guests see (tagline, description) within bounds |
| Guest | None | Public `/{slug}`, `/b/[token]`; review submit only with eligible token |
| Make bot | Per-resort API key / webhook secret | `GET` live rates; `POST` confirmed bookings |

Session: server-side session cookie after email/password login (httpOnly). Passwords hashed (scrypt/bcrypt). No Cursor-identity requirement for owner/admin. **`OWNER_ACCESS_SECRET` is removed** once email/password ships.

## 3. Goals (Slice 2)

1. Platform home `/` (keep current marketing vibe) with **no** owner login CTA.
2. `/login` for admins and owners; role-based redirect (`/admin` vs `/owner`).
3. Admin can create owner user + resort with unique `slug`.
4. Public resort landing at `/{slug}` with gallery + reviews sections.
5. Owner manages pricelist and uploads photos (stored in Postgres).
6. Admin edits bot personality / presentation brief per resort (text fields Make can also fetch).
7. Bot rates API: authenticated read of that resort’s pricelist.
8. Make booking webhook is **per-resort** (secret or key scoped to resort); **no hardcoded fallback secrets in shipped code**.
9. Review eligibility state machine tied to booking + token.
10. Reserved paths never collide with slugs (`admin`, `owner`, `login`, `b`, `api`, etc.).

### Non-goals (Slice 2)

- Building the Make scenarios themselves inside this repo  
- In-app GCash capture  
- Guest accounts  
- Subdomains  
- Full CMS / drag-drop page builder  
- Multi-currency  
- Image CDN / S3 (photos are Postgres bytea with size limits)

## 4. Architecture

Single Next.js App Router app + Postgres (PGlite locally).

```
/{slug}  public resort site
/login   email+password
/admin/* platform admin
/owner/* resort owner console
/b/[token] confirmation + review gate
/api/resorts/[slug]/rates     bot reads pricelist
/api/resorts/[slug]/bot-profile  bot reads personality
/api/webhooks/make/bookings   creates booking (resort-scoped auth)
```

### Reserved first path segments

`admin`, `owner`, `login`, `logout`, `b`, `api`, `dashboard`, `board`, `accounting`, `_next`, `favicon.ico`, `assets`

Slug rules: lowercase kebab-case, 3–48 chars, `[a-z0-9-]+`, unique, not reserved.

## 5. Data model

### `users`

| Column | Notes |
| --- | --- |
| id | text PK |
| email | unique, citext-normalized lowercase |
| password_hash | |
| name | |
| role | `platform_admin` \| `owner` |
| active | boolean |
| created_at | |

### `resorts`

| Column | Notes |
| --- | --- |
| id | text PK |
| owner_user_id | FK users |
| slug | unique |
| name, tagline, description, location_label | |
| facebook_url, contact_phone | |
| currency | `PHP` |
| timezone | `Asia/Manila` |
| bot_personality | text — admin-managed tone/style |
| bot_presentation_notes | text — how owner wants brand presented |
| webhook_secret_hash | hash of Make booking secret (store hash; compare on request) |
| bot_api_key_hash | hash of rates API key |
| active | boolean |
| created_at | |

Secrets: generate plaintext once in admin UI, show once, store only hash. Local seed uses known test secrets only when `NODE_ENV !== production` **and** not when `VERCEL`/`CURSOR_APP_ID` set — prefer env-only seed keys for demos documented in README as **local** values, never as production fallbacks inside `getSecret()` helpers.

### `rate_items` (owner pricelist)

| Column | Notes |
| --- | --- |
| id | |
| resort_id | |
| name | e.g. Whole villa |
| description | |
| capacity | int |
| weekday_rate_centavos | |
| weekend_rate_centavos | |
| active | |
| sort_order | |

### `media_assets`

| Column | Notes |
| --- | --- |
| id | |
| resort_id | |
| section | `hero` \| `room` \| `facility` \| `other` |
| title, caption | |
| content_type | `image/jpeg` \| `image/png` \| `image/webp` |
| bytes | bytea |
| byte_size | int; max **2_000_000** per file |
| sort_order | |
| created_at | |

Serve via authenticated-or-public route `GET /api/media/[id]` (public for active resorts).

### `bookings` / `ledger_entries`

Extend existing model with required `resort_id` (already present). Status machine unchanged for stay ops:

`inquiry → reserved → confirmed → checked_in → checked_out` (+ `cancelled`)

Reviews use a separate `reviews` table:

### `reviews`

| Column | Notes |
| --- | --- |
| id | |
| booking_id | unique |
| resort_id | |
| rating | 1–5 |
| body | text, max 2000 |
| guest_display_name | from booking guest_name by default |
| status | `pending_moderation` \| `published` \| `hidden` |
| created_at | |

Slice 2: submit sets `status = published`. Owner hide/moderation UI is out of Slice 2 (column retained for later).

## 6. Review state machine (booking-scoped)

Derived eligibility (not a free-floating guest login):

| Booking status | Review |
| --- | --- |
| before `checked_out` | form hidden; API rejects |
| `checked_out` and no review row | **review_open** — `/b/[token]` shows form |
| review row exists | **review_submitted** — thank-you; no second submit |
| `cancelled` | never eligible |

Optional later: `review_expired` after N days — **out of Slice 2** (no expiry).

## 7. Bot APIs

### `GET /api/resorts/[slug]/rates`

Header: `Authorization: Bearer <bot_api_key>`  
Returns active `rate_items` + currency + resort name.  
`401` bad key; `404` unknown/inactive slug.

### `GET /api/resorts/[slug]/bot-profile`

Same auth. Returns `bot_personality`, `bot_presentation_notes`, contact, slug — for Make system prompt assembly.

### `POST /api/webhooks/make/bookings`

Header: `Authorization: Bearer <webhook_secret>`  
Body: existing booking payload **plus** `resort_slug` (required).  
Server resolves resort, verifies secret hash, creates `reserved` booking + deposit ledger (payment_confirmed required).  
Idempotent on `external_ref` per resort.  
Overlap check within that resort.  
**No default secret string in source.** If secret unset/unhashed for resort → `503` misconfigured.

## 8. UI map

**Component system:** shadcn/ui (radix-nova). Admin/owner/login UIs compose `Card`, `Field`/`FieldGroup`, `Table`, `Tabs`, `Dialog`, `AlertDialog`, `Alert`, `Empty`, `Badge`, `Button`, `sonner` — semantic theme tokens only (Bahay lagoon/mist mapped in `globals.css`). No AI-slop: no raw hex in JSX, no `space-y-*`, no custom modals/tables, no purple gradient chrome, no emoji ornamentation. Public `/` and `/{slug}` may keep a full-bleed tropical hero; CTAs still use `Button`.

### Public

- `/` — platform BahayLink marketing (current hero energy); no login in the first viewport; small `/login` link in the footer only
- `/{slug}` — resort name hero, description, facility/room gallery, published reviews (`Card`/`Badge` for ratings), contact/FB CTA
- `/b/[token]` — confirmation; review form (`FieldGroup`) when eligible

### Auth

- `/login` — `Card` + `FieldGroup` email/password; `/logout`

### Admin (`platform_admin`)

- List resorts/owners (`Table` / `Empty`)  
- Create owner (email, temp password or set password) via `Dialog` or page + `FieldGroup`  
- Create/edit resort (slug, assign owner)  
- Bot personality + presentation notes (`Tabs` + `Textarea`)  
- Generate bot API key + webhook secret (show once in `Alert` + toast)  
- Activate/deactivate (`AlertDialog`)

### Owner

- Overview dashboard, board, accounting (scoped to their resort; stats as calm `Card`s, ledger as `Table`)  
- Pricelist CRUD (`Table` + `Dialog`)  
- Media upload by section  
- Basic profile fields (description, phone, FB)  
- Link to public `/{slug}`

## 9. Migration from Slice 1

1. Seed one `platform_admin` (email from env `BOOTSTRAP_ADMIN_EMAIL` + `BOOTSTRAP_ADMIN_PASSWORD` **required in production**; local-only defaults allowed in seed when not published).  
2. Migrate Silong into a resort with slug `silong-private-pool`, attach demo owner.  
3. Remove `OWNER_ACCESS_SECRET` cookie gate and `/owner/login` secret form.  
4. Remove hardcoded `dev-make-webhook-secret` from production code paths; local README may document generating secrets via admin UI or a `npm run seed` that prints one-time local keys.  
5. Redirect old `/dashboard` → `/owner` (or keep aliases under `/owner/*`).

## 10. Security

- Password hashing; session cookies httpOnly / SameSite=lax / secure in production  
- Bot keys and webhook secrets stored hashed  
- Rate API and webhook brute-force: constant-time compare; basic rate limit later (not Slice 2 blocker)  
- Media: validate content-type + size; no SVG upload  
- SQL parameterized  
- Owners can only mutate their `resort_id`  
- Admins full access  
- Publish as **public** so guest slugs and tokens work

## 11. Testing

- Auth: admin vs owner route guards  
- Slug reserved-name rejection  
- Rates API 401/200  
- Webhook creates booking for correct resort; wrong secret 401  
- Review reject before checkout; accept after; idempotent second post  
- Photo upload size reject  
- Public `/{slug}` renders gallery + reviews  

## 12. Implementation order (for the forthcoming plan)

1. Schema migration + auth sessions  
2. Admin CRUD owners/resorts + secret issuance  
3. Slug public page + move Silong content  
4. Owner pricelist + media  
5. Bot rates + bot-profile APIs  
6. Per-resort webhook  
7. Review flow on confirmation page  
8. Remove legacy owner-secret gate + hardcoded Make fallback  
9. README + publish  

## 13. Open decisions locked

| Topic | Decision |
| --- | --- |
| Admin model | Multiple `platform_admin` users in DB |
| Sign-in | Email + password |
| Photos | Postgres bytea, 2MB cap |
| Pricing | Owner-owned pricelist; bot reads via API |
| Bot personality | Admin-owned |
| Reviews | Post-`checked_out` via booking token only |
| Routing | Path slug `/{slug}` |
| Make | External; consumes rates + webhook APIs |
