# BahayLink Multi-Tenant Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn BahayLink into a multi-tenant platform where platform admins onboard resort clients, owners manage rates/photos/ops, guests visit `/{slug}`, and Make bots read live pricelists then create payment-confirmed bookings — with post-stay reviews via booking token only.

**Architecture:** Single Next.js App Router app + Postgres/PGlite. Email/password sessions replace `OWNER_ACCESS_SECRET`. Per-resort hashed bot API keys and webhook secrets. Photos as Postgres bytea. Public resort pages at `/{slug}` with reserved-path protection.

**Tech Stack:** Next.js 16, TypeScript, Tailwind v4, shadcn/ui (**radix-nova**, `base: radix`, icons: `lucide-react`), `pg` + PGlite, Node `crypto` (scrypt + random tokens), Vitest, Zod.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-12-01-bahaylink-multitenant-design.md`
- Visual: BahayLink brand via **theme tokens** in `src/app/globals.css` (map lagoon/palm/sand into `--primary`, `--background`, `--muted`, etc.). Keep Fraunces display + Figtree body. Public resort heroes may use atmospheric backgrounds; **app chrome (admin/owner/login) is shadcn semantic surfaces only**.
- Currency PHP centavos; timezone Asia/Manila
- Slugs: kebab-case `[a-z0-9-]{3,48}`, unique, not reserved
- Reserved paths: `admin`, `owner`, `login`, `logout`, `b`, `api`, `dashboard`, `board`, `accounting`, `_next`, `favicon.ico`, `assets`
- Media max 2_000_000 bytes; jpeg/png/webp only
- **No hardcoded production secrets** in `getMakeWebhookSecret`-style helpers; hashed secrets only
- Remove `OWNER_ACCESS_SECRET` cookie flow after email auth ships
- Work on `main`; commit per task; no PR unless asked
- Dev port **3457**; `env -u DATABASE_URL` for local PGlite
- Bootstrap admin in production requires `BOOTSTRAP_ADMIN_EMAIL` + `BOOTSTRAP_ADMIN_PASSWORD`

### UI / shadcn (mandatory — no AI-slop)

Follow the project shadcn skill on every UI task:

1. **Compose from `@/components/ui/*`** — do not invent card/button/badge/table/form chrome with raw `div` + custom colors.
2. **Semantic tokens only in JSX** — `bg-background`, `text-muted-foreground`, `bg-primary`, `text-destructive`. No `bg-[#0B6E6B]`, no `text-emerald-600`, no purple SaaS gradients, no glow stacks, no emoji decoration.
3. **`className` is for layout** (`flex`, `gap-*`, `grid`, `max-w-*`) — not for re-skinning component colors/typography.
4. **Spacing:** `flex flex-col gap-*` / `flex gap-*` — **never** `space-y-*` / `space-x-*`.
5. **Forms:** `FieldGroup` + `Field` + `FieldLabel` (+ `FieldDescription` / `FieldError`). Never bare `Label`+`Input` stacks in new forms.
6. **Status:** `Badge` variants — not custom colored spans.
7. **Feedback:** `Alert` for callouts; `Empty` for empty lists; `Skeleton` for loading; `sonner` toasts for success/errors; `Spinner` in buttons (`disabled` + Spinner) — no custom pulse divs.
8. **Overlays:** `Dialog` / `AlertDialog` / `Sheet` with required titles; no hand-rolled modals.
9. **Tables:** shadcn `Table` for accounting, admin lists, rates.
10. **Icons:** `lucide-react` with `data-icon="inline-start|inline-end"` inside `Button` — no `size-4` on icons inside buttons.
11. **Before coding UI:** `npx shadcn@latest docs <component>` and install missing pieces with `npx shadcn@latest add …` (do not re-add installed: badge, button, card, input, label, select, separator, textarea).
12. **Public marketing pages** (`/`, `/{slug}`): may keep one full-bleed hero composition, but CTAs use `Button`, sections use `Separator`/`Card` only where interaction needs a container, review list uses `Card` or stacked typography + `Badge` for ratings — still no pill-stat clutter or fake dashboards in the hero.

## File map

| Path | Responsibility |
| --- | --- |
| `migrations/002_multitenant.sql` | users, sessions, rate_items, media_assets, reviews; alter resorts |
| `src/lib/password.ts` | hashPassword, verifyPassword (scrypt) |
| `src/lib/secrets.ts` | hashToken, verifyToken, generateToken |
| `src/lib/slugs.ts` | RESERVED_SLUGS, assertValidSlug |
| `src/lib/auth.ts` | createSession, destroySession, getSessionUser, requireRole |
| `src/lib/resorts.ts` | CRUD resorts by slug / owner |
| `src/lib/rates.ts` | pricelist CRUD + bot list |
| `src/lib/media.ts` | upload/list/get bytes |
| `src/lib/reviews.ts` | eligibility + submit + list published |
| `src/lib/seed.ts` | rewrite for admin, owner, Silong slug, rates, sample secrets (local only) |
| `src/lib/webhook-auth.ts` | **delete** hardcoded fallback; resort-scoped verify |
| `src/lib/owner-auth.ts` | **delete** after migration |
| `src/app/login/page.tsx` | email/password form |
| `src/app/logout/route.ts` | clear session |
| `src/app/admin/**` | admin console |
| `src/app/owner/**` | owner console (move dashboard/board/accounting) |
| `src/app/[slug]/page.tsx` | public resort site |
| `src/app/api/resorts/[slug]/rates/route.ts` | bot rates |
| `src/app/api/resorts/[slug]/bot-profile/route.ts` | bot personality |
| `src/app/api/media/[id]/route.ts` | serve image bytes |
| `src/app/api/webhooks/make/bookings/route.ts` | per-resort webhook |
| `src/app/page.tsx` | platform home; remove owner CTA from hero |
| `src/app/b/[token]/page.tsx` | + review form |
| `README.md` | multi-tenant + Make API docs |
| `src/app/globals.css` | Map Bahay brand → shadcn semantic CSS variables |
| `src/components/ui/*` | Expand shadcn set (see Task 0) |

---

### Task 0: Theme bridge + install shadcn primitives

**Files:**
- Modify: `src/app/globals.css` — set `--primary` to lagoon, `--background` to mist, `--secondary` to sand, `--destructive` to bahay-danger; keep Fraunces/Figtree font CSS variables wired to `--font-heading` / `--font-sans`
- Add via CLI (not hand-rolled):

```bash
npx shadcn@latest add field table tabs dialog alert-dialog alert empty skeleton spinner sonner breadcrumb dropdown-menu sheet avatar scroll-area -y
```

- Verify with `npx shadcn@latest info --json` that components are listed
- Optional for owner/admin shells later in Tasks 4–6: `npx shadcn@latest add sidebar` **only if** composing a real sidebar layout; otherwise use a top `nav` with `Button variant="ghost"` links (no fake dashboard chrome)

**Interfaces:**
- Produces: usable `@/components/ui/field`, `table`, `dialog`, `alert`, `empty`, `skeleton`, `spinner`, `sonner`, etc.

- [ ] **Step 1: Run shadcn add** (command above)

- [ ] **Step 2: Wire Toaster** in `src/app/layout.tsx`:

```tsx
import { Toaster } from "@/components/ui/sonner";
// … inside body:
<Toaster />
```

- [ ] **Step 3: Remap theme tokens** in `globals.css` so `Button`/`Card`/`Badge` pick up Bahay lagoon/mist without hex in components

- [ ] **Step 4: Spot-check** — temporary page or Story-free check that `Button`, `Card`, `Field`+`Input` render with brand colors

- [ ] **Step 5: Commit**

```bash
git add src/components/ui src/app/globals.css src/app/layout.tsx components.json
git commit -m "chore: expand shadcn primitives and map Bahay theme tokens"
```

**UI acceptance (all later tasks):** reviewer rejects PRs that introduce `space-y-*`, raw hex text colors in JSX, or custom modal/table markup when a shadcn primitive exists.

---

### Task 1: Schema migration 002 + password/secret/slug libs

**Files:**
- Create: `migrations/002_multitenant.sql`
- Create: `src/lib/password.ts`, `src/lib/secrets.ts`, `src/lib/slugs.ts`
- Test: `src/lib/password.test.ts`, `src/lib/slugs.test.ts`, `src/lib/secrets.test.ts`

**Interfaces:**
- Produces:
  - `hashPassword(plain: string): Promise<string>`
  - `verifyPassword(plain: string, hash: string): Promise<boolean>`
  - `generateToken(bytes?: number): string` (url-safe)
  - `hashToken(token: string): string` (sha256 hex)
  - `verifyToken(token: string, hash: string): boolean` (timing-safe)
  - `RESERVED_SLUGS: Set<string>`
  - `assertValidSlug(slug: string): string` (throws Error with message)

- [ ] **Step 1: Write failing slug + password tests**

```ts
// src/lib/slugs.test.ts
import { describe, expect, it } from "vitest";
import { assertValidSlug } from "./slugs";

describe("assertValidSlug", () => {
  it("accepts silong-private-pool", () => {
    expect(assertValidSlug("silong-private-pool")).toBe("silong-private-pool");
  });
  it("rejects reserved admin", () => {
    expect(() => assertValidSlug("admin")).toThrow(/reserved/i);
  });
  it("rejects uppercase", () => {
    expect(() => assertValidSlug("Silong")).toThrow();
  });
});
```

```ts
// src/lib/password.test.ts
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password", () => {
  it("round-trips", async () => {
    const hash = await hashPassword("correct-horse");
    expect(await verifyPassword("correct-horse", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

Run: `npm test -- src/lib/slugs.test.ts src/lib/password.test.ts`  
Expected: FAIL module not found

- [ ] **Step 3: Implement libs + migration**

`migrations/002_multitenant.sql`:

```sql
create table if not exists users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  name text not null default '',
  role text not null check (role in ('platform_admin', 'owner')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Expand resort for multi-tenant (Slice 1 table already exists)
alter table resort rename to resorts;
alter table resorts add column if not exists owner_user_id text references users (id);
alter table resorts add column if not exists slug text;
alter table resorts add column if not exists bot_personality text not null default '';
alter table resorts add column if not exists bot_presentation_notes text not null default '';
alter table resorts add column if not exists webhook_secret_hash text not null default '';
alter table resorts add column if not exists bot_api_key_hash text not null default '';
alter table resorts add column if not exists active boolean not null default true;
create unique index if not exists resorts_slug_uidx on resorts (slug);

create table if not exists rate_items (
  id text primary key,
  resort_id text not null references resorts (id) on delete cascade,
  name text not null,
  description text not null default '',
  capacity integer not null default 1,
  weekday_rate_centavos integer not null,
  weekend_rate_centavos integer not null,
  active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists media_assets (
  id text primary key,
  resort_id text not null references resorts (id) on delete cascade,
  section text not null check (section in ('hero', 'room', 'facility', 'other')),
  title text not null default '',
  caption text not null default '',
  content_type text not null,
  bytes bytea not null,
  byte_size integer not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists reviews (
  id text primary key,
  booking_id text not null unique references bookings (id) on delete cascade,
  resort_id text not null references resorts (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  body text not null,
  guest_display_name text not null,
  status text not null default 'published',
  created_at timestamptz not null default now()
);
```

Note: PGlite may not support all `alter ... if not exists` variants — if migrate fails, use additive columns only and keep table name `resort` aliased in code as `resorts` via SQL `from resort` until a careful rename, **or** keep physical name `resort` and map in queries. **Decision for implementer:** if rename is fragile on PGlite, **do not rename** — keep `resort` table name; update plan references to `resort` in SQL. Prefer keeping `resort` to avoid breaking Slice 1 seed mid-flight.

Password implementation uses `crypto.scrypt` with random salt encoded as `scrypt$<salt_b64>$<hash_b64>`.

- [ ] **Step 4: Run tests — expect PASS**

Run: `npm test`

- [ ] **Step 5: Commit**

```bash
git add migrations/002_multitenant.sql src/lib/password.ts src/lib/secrets.ts src/lib/slugs.ts src/lib/*.test.ts
git commit -m "feat: multitenant schema helpers for auth, secrets, and slugs"
```

---

### Task 2: Session auth (`auth.ts`) + login/logout pages

**Files:**
- Create: `src/lib/auth.ts`, `src/app/login/page.tsx`, `src/app/login/login-form.tsx`, `src/app/logout/route.ts`, `src/app/auth-actions.ts`
- Test: `src/lib/auth.test.ts` (session create/verify with db seed helpers)

**Interfaces:**
- Consumes: `hashPassword`, `verifyPassword`, `generateToken`, `hashToken`, `sql`
- Produces:
  - `SESSION_COOKIE = "bahaylink_session"`
  - `createSession(userId: string): Promise<string>` // returns plaintext token
  - `getSessionUser(): Promise<User | null>`
  - `requireUser(): Promise<User>` // redirects to /login via throw/redirect
  - `requireRole(roles: Array<"platform_admin"|"owner">): Promise<User>`
  - `destroySession(): Promise<void>`
  - `loginWithPassword(email: string, password: string): Promise<{ok:true, role} | {ok:false, error}>`

- [ ] **Step 1: Implement auth module**

```ts
// Session TTL: 30 days. Cookie: httpOnly, sameSite: "lax",
// secure: Boolean(process.env.CURSOR_APP_ID || process.env.VERCEL)
```

`getSessionUser` reads cookie → `token_hash` lookup → join users where `active`.

- [ ] **Step 2: Login UI (shadcn)**

Centered `Card` + `CardHeader`/`CardTitle`/`CardDescription`/`CardContent`. Form uses `FieldGroup` + `Field` + `FieldLabel` + `Input`. Submit `Button` with pending `Spinner`. Errors via `Alert variant="destructive"` or `toast()` from sonner. Action `loginAction` → redirect `/admin` if `platform_admin` else `/owner`.

- [ ] **Step 3: Logout**

`GET` or `POST` `/logout` destroys session, redirects `/`.

- [ ] **Step 4: Manual check**

Run: `env -u DATABASE_URL npm run dev`  
Create user via temporary seed or SQL in next task; for this task unit-test `loginWithPassword` against inserted user.

- [ ] **Step 5: Commit**

```bash
git commit -m "feat: email/password sessions with login and logout"
```

---

### Task 3: Rewrite seed + types for Silong slug tenant

**Files:**
- Modify: `src/lib/seed.ts`, `src/lib/types.ts`, `src/lib/bookings.ts`, `src/lib/db` consumers that assume single `DEMO_RESORT_ID`
- Create: `src/lib/resorts.ts`

**Interfaces:**
- Produces:
  - `ensureSeeded(): Promise<void>` creates:
    - admin `admin@bahaylink.local` / password from env or local `Admin123!local` **only when** `!process.env.CURSOR_APP_ID && !process.env.VERCEL`
    - owner `owner@silong.local` / `Owner123!local` (local only)
    - resort id `resort_silong`, slug `silong-private-pool`
    - sample rate_items
    - existing demo bookings/ledger
    - For local only: set `webhook_secret_hash` / `bot_api_key_hash` from generated tokens printed once via `console.info` in seed when `process.env.BAHAYLINK_LOG_SEED_SECRETS === "1"` — **never** embed plaintext secrets in source as fallbacks for HTTP auth
  - `getResortBySlug(slug: string): Promise<Resort | null>`
  - `getResortForOwner(userId: string): Promise<Resort | null>`
  - `listResorts(): Promise<Resort[]>`

- [ ] **Step 1: Update types** for `User`, `Resort` (slug, bot fields, hashes), `RateItem`, `MediaAsset`, `Review`

- [ ] **Step 2: Rewrite seed** to insert users + slug + rates; keep `demo-silong-reyes` token

- [ ] **Step 3: Point `getResort()` at slug `silong-private-pool` or by id

- [ ] **Step 4: `npm test` + hit `/` still works

- [ ] **Step 5: Commit**

```bash
git commit -m "feat: seed multi-tenant Silong with admin and owner users"
```

---

### Task 4: Admin console — owners, resorts, bot fields, key rotation

**Files:**
- Create: `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/app/admin/owners/page.tsx`, `src/app/admin/resorts/page.tsx`, `src/app/admin/resorts/[id]/page.tsx`, `src/app/admin-actions.ts`
- Create: `src/lib/admin.ts`

**Interfaces:**
- Consumes: `requireRole(["platform_admin"])`, `assertValidSlug`, `hashPassword`, `generateToken`, `hashToken`
- Produces server actions:
  - `adminCreateOwner({email, name, password})`
  - `adminCreateResort({ownerUserId, name, slug, ...})`
  - `adminUpdateBotProfile(resortId, {bot_personality, bot_presentation_notes})`
  - `adminRotateBotApiKey(resortId): Promise<{plaintext: string}>` // show once in UI
  - `adminRotateWebhookSecret(resortId): Promise<{plaintext: string}>`
  - `adminSetResortActive(resortId, active)`

- [ ] **Step 1: Guard layout** with `requireRole(["platform_admin"])`; redirect owners to `/owner`

- [ ] **Step 2: List + create forms**

Owner/resort lists: `Table`. Create flows: `Dialog` or dedicated page with `FieldGroup` fields. Empty lists: `Empty`. Destructive deactivate: `AlertDialog`.

- [ ] **Step 3: Resort detail** — `Tabs` for Profile / Bot / Secrets. Personality: `Field` + `Textarea`. “Generate bot API key” / “Generate webhook secret”: `Button` + `Alert` one-time plaintext + `toast.success`. Copy uses lucide `CopyIcon` with `data-icon`.

- [ ] **Step 4: Manual login as admin@… and create a second resort slug `test-villa`**

- [ ] **Step 5: Commit**

```bash
git commit -m "feat: platform admin console for owners, resorts, and bot secrets"
```

---

### Task 5: Platform home cleanup + public `/{slug}` page

**Files:**
- Modify: `src/app/page.tsx` — BahayLink platform marketing; footer `/login` only; remove owner dashboard CTA from body
- Create: `src/app/[slug]/page.tsx`
- Create: `src/components/resort-public-view.tsx`
- Modify: delete or redirect `src/app/owner/login/*` later in Task 9

**Interfaces:**
- Consumes: `getResortBySlug`, media list, published reviews
- `[slug]/page.tsx` must call `assertValidSlug` / reserved check — if reserved or missing, `notFound()`

- [ ] **Step 1: Implement `[slug]/page.tsx`**

```tsx
export const instant = false;
// await connection();
// const { slug } = await params;
// if reserved -> notFound();
// load resort; if !active -> notFound();
// render hero (hero media or fallback image URL), gallery sections, reviews, contact
```

- [ ] **Step 2: Platform `/`** — headline BahayLink; CTA contact/FB for operators; footer Login

- [ ] **Step 3: Verify** `http://127.0.0.1:3457/silong-private-pool` and that `/admin` is not captured as slug (admin route takes precedence — ensure `app/admin` exists so it wins over `[slug]`)

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: platform home and per-resort public slug pages"
```

---

### Task 6: Owner console move + pricelist + media upload

**Files:**
- Move: `dashboard`/`board`/`accounting` → `src/app/owner/dashboard/page.tsx`, `owner/board/page.tsx`, `owner/accounting/page.tsx`
- Create: `src/app/owner/layout.tsx`, `src/app/owner/rates/page.tsx`, `src/app/owner/media/page.tsx`, `src/app/owner/profile/page.tsx`
- Create: `src/app/owner-console-actions.ts`, `src/lib/rates.ts`, `src/lib/media.ts`
- Create: `src/app/api/media/[id]/route.ts`
- Modify: `src/components/owner-nav.tsx` links to `/owner/...`
- Add redirects: `src/app/dashboard/page.tsx` → `redirect("/owner/dashboard")` (same for board/accounting)

**Interfaces:**
- `requireRole(["owner"])` then `getResortForOwner(user.id)`
- `upsertRateItem`, `listRateItems(resortId)`, `deactivateRateItem`
- `createMediaAsset({resortId, section, title, caption, contentType, bytes})` rejects if `bytes.length > 2_000_000` or bad content type
- `GET /api/media/[id]` returns `Response` with content-type and body

- [ ] **Step 1: Owner layout guard**

- [ ] **Step 2: Rates CRUD UI**

`Table` of rates; create via `Dialog` + `FieldGroup` (name, capacity, weekday/weekend pesos as `Input type="number"`). Row actions: `DropdownMenu`. Amounts shown with existing `formatPhp` inside cells — wrap status in `Badge`.

- [ ] **Step 3: Media upload**

`Card` gallery grid with `aspect-video` images from `/api/media/[id]`. Upload: `Field` + file `Input` (`accept="image/jpeg,image/png,image/webp"`) + section `Select` inside `SelectGroup`. Pending: `Button` + `Spinner`. Failures: `toast.error`.

- [ ] **Step 4: Wire board/dashboard/accounting** to owner’s resort only (filter `resort_id`)

- [ ] **Step 5: Commit**

```bash
git commit -m "feat: owner console with pricelist and facility photo uploads"
```

---

### Task 7: Bot rates + bot-profile APIs

**Files:**
- Create: `src/app/api/resorts/[slug]/rates/route.ts`
- Create: `src/app/api/resorts/[slug]/bot-profile/route.ts`
- Create: `src/lib/bot-auth.ts`
- Test: `src/lib/bot-auth.test.ts`

**Interfaces:**
- `authenticateBot(request, slug): Promise<Resort | Response>`  
  Extract bearer token; load resort by slug; `verifyToken(token, resort.bot_api_key_hash)`; if hash empty → `503`; if mismatch → `401`

Rates response shape:

```json
{
  "resort": { "name": "Silong Private Pool", "slug": "silong-private-pool", "currency": "PHP" },
  "rates": [
    {
      "id": "...",
      "name": "Whole villa",
      "capacity": 12,
      "weekday_rate": 9000,
      "weekend_rate": 12000,
      "description": "..."
    }
  ]
}
```

(Pesos in JSON for Make convenience; convert from centavos.)

Bot-profile response:

```json
{
  "slug": "silong-private-pool",
  "name": "...",
  "bot_personality": "...",
  "bot_presentation_notes": "...",
  "contact_phone": "...",
  "facebook_url": "...",
  "location_label": "..."
}
```

- [ ] **Step 1: Tests for verifyToken mismatch**

- [ ] **Step 2: Implement routes**

- [ ] **Step 3: Curl with key from admin rotate (local)**

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: Make bot rates and personality APIs per resort"
```

---

### Task 8: Per-resort Make webhook (remove hardcoded secret)

**Files:**
- Modify: `src/app/api/webhooks/make/bookings/route.ts`
- Modify: `src/lib/bookings.ts` `createBookingFromWebhook` to accept `resortId` / slug
- Delete or gut: `src/lib/webhook-auth.ts` hardcoded fallback
- Update: `README.md` curl examples to use admin-issued secret + `resort_slug`

**Interfaces:**
- Body adds required `resort_slug: string`
- Auth: bearer compared to that resort’s `webhook_secret_hash` only
- Empty hash → `503 { error: "webhook_not_configured" }`
- Wrong secret → `401`
- Overlap scoped to `resort_id`

- [ ] **Step 1: Write test for “no hash ⇒ 503”** (unit on helper `assertResortWebhookAuth(resort, bearer)`)

```ts
export function assertResortWebhookAuth(
  resort: { webhook_secret_hash: string },
  bearerToken: string | null,
): "ok" | "misconfigured" | "unauthorized" {
  if (!resort.webhook_secret_hash) return "misconfigured";
  if (!bearerToken || !verifyToken(bearerToken, resort.webhook_secret_hash)) {
    return "unauthorized";
  }
  return "ok";
}
```

- [ ] **Step 2: Implement route**

- [ ] **Step 3: Confirm README has no `dev-make-webhook-secret` string**

Run: `rg "dev-make-webhook-secret" -g '!docs/**'`  
Expected: no matches in `src/` or `README.md` (docs historical mentions ok only if marked obsolete)

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: per-resort Make webhook auth without hardcoded secrets"
```

---

### Task 9: Reviews on confirmation page + remove legacy owner secret login

**Files:**
- Create: `src/lib/reviews.ts`, `src/components/review-form.tsx`, `src/app/review-actions.ts`
- Modify: `src/app/b/[token]/page.tsx`
- Delete: `src/lib/owner-auth.ts`, `src/app/owner/login/page.tsx`, `src/components/owner-login-form.tsx`, `src/app/owner-actions.ts` (secret unlock), related cookie code
- Unbind docs: stop mentioning `OWNER_ACCESS_SECRET` as active; note declined secrets are unused

**Interfaces:**
- `getReviewEligibility(booking): "hidden" | "open" | "submitted"`
- `submitReview({token, rating, body}): Promise<...>`  
  Requires booking `checked_out`, no existing review; inserts `status='published'`

- [ ] **Step 1: Unit tests for eligibility**

```ts
expect(getReviewEligibility({ status: "confirmed", review: null })).toBe("hidden");
expect(getReviewEligibility({ status: "checked_out", review: null })).toBe("open");
expect(getReviewEligibility({ status: "checked_out", review: { id: "x" } })).toBe("submitted");
```

- [ ] **Step 2: Form on `/b/[token]` when open**

- [ ] **Step 3: Published reviews on `/{slug}`**

- [ ] **Step 4: Remove OWNER_ACCESS_SECRET paths; `rg OWNER_ACCESS_SECRET src` → empty**

- [ ] **Step 5: Commit**

```bash
git commit -m "feat: post-stay reviews via booking token; remove owner shared-secret login"
```

---

### Task 10: README, bind secrets cleanup, verify, publish

**Files:**
- Modify: `README.md` — platform overview, `/login`, slug URL, Make rates + webhook + bot-profile, local bootstrap accounts, **no hardcoded webhook password**
- Modify: `docs/superpowers/specs/2026-12-01-bahaylink-multitenant-design.md` status → `Implementing/Done` as appropriate
- Call `bind-app-secrets` only for `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` if the app reads them (not MAKE/OWNER — user declined those; bot secrets are per-resort DB hashes)

**Note:** Do **not** re-request declined `MAKE_WEBHOOK_SECRET` / `OWNER_ACCESS_SECRET`.

- [ ] **Step 1: `npm test` && `env -u DATABASE_URL npm run build`**

- [ ] **Step 2: Smoke** platform `/`, `/silong-private-pool`, `/login`, `/admin`, `/owner/rates`, rates API, webhook, review path

- [ ] **Step 3: Commit + push `main`**

- [ ] **Step 4: `publish-app`** suggested_slug `bahaylink`, preview `http://127.0.0.1:3457` — ask user to choose **public** visibility

- [ ] **Step 5: Commit README if needed**

```bash
git commit -m "docs: multi-tenant runbook and Make API contract"
```

---

## Spec coverage checklist

| Spec requirement | Task |
| --- | --- |
| Email/password roles | 2, 3, 4, 6 |
| Admin onboard owners/resorts | 4 |
| Bot personality admin | 4, 7 |
| Owner pricelist | 6, 7 |
| Photos Postgres | 6 |
| `/{slug}` public + gallery + reviews | 5, 9 |
| Rates + bot-profile API | 7 |
| Per-resort webhook, no hardcoded secret | 8 |
| Review state machine | 9 |
| Remove owner secret login | 9 |
| Platform home no owner CTA | 5 |
| Reserved slugs | 1, 5 |
| Seed Silong migration | 3 |
| shadcn / no AI-slop UI | 0 + constraints on 2,4,5,6,9 |

## Plan self-review notes

- Kept physical table name guidance flexible for PGlite (`resort` vs rename) — implementer must pick **keep `resort`** if rename fails and use that consistently in Tasks 3–9.
- Declined Cursor app secrets (`MAKE_WEBHOOK_SECRET`, `OWNER_ACCESS_SECRET`) are intentionally abandoned in favor of per-resort hashed secrets + email auth.
- Slice 1 single-resort pages are redirected under `/owner/*` rather than deleted mid-plan to keep git history usable.
