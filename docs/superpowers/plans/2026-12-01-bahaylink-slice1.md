# BahayLink Slice 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a Next.js app where a Philippine home resort can show a public landing page, issue shareable payment-confirmed booking links (including via Make webhook), and let the owner run a post-it booking board plus peso accounting.

**Architecture:** Single Next.js App Router monolith with Postgres (PGlite locally via apps-database pattern). Public routes for landing + `/b/[token]`; owner routes gated by Cursor identity; Make posts to a bearer-secret webhook to create `reserved` bookings with ledger deposits.

**Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, `pg` + `@electric-sql/pglite`, Cursor `identity` helper, Vitest for unit tests.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-12-01-bahaylink-design.md`
- Visual: `docs/superpowers/specs/2026-12-01-bahaylink-visual-ux-brief.md`
- Demo resort name: **Silong Private Pool** (Sta. Rosa, Laguna)
- Currency: PHP stored as integer **centavos**; API accepts whole pesos
- Timezone labels: Asia/Manila
- Fonts: Fraunces (display) + Figtree (body)
- Colors: CSS vars `--bahay-*` from visual brief
- No custom auth library — Cursor identity only
- `serverExternalPackages: ["@electric-sql/pglite"]` in next.config
- Never commit real secrets; local Make secret fallback `dev-make-webhook-secret`
- Work on branch `main`; commit frequently; no PR unless asked
- Port: uncommon (use **3457** for `next dev`)

## File map

| Path | Responsibility |
| --- | --- |
| `package.json` / `next.config.ts` / `tsconfig.json` | App toolchain |
| `migrations/001_init.sql` | Schema |
| `scripts/migrate.mjs` | Prod migrate on build |
| `src/lib/db.ts` | sql helper (Postgres / PGlite) |
| `src/lib/money.ts` | peso ↔ centavos, format |
| `src/lib/booking-status.ts` | status enums + transition guards |
| `src/lib/seed.ts` | idempotent demo seed |
| `src/lib/bookings.ts` | CRUD / queries |
| `cursor/identity.ts` | from add-app-identity tool |
| `src/app/globals.css` | bahay tokens + fonts |
| `src/app/layout.tsx` | root layout |
| `src/app/page.tsx` | public landing |
| `src/app/b/[token]/page.tsx` | confirmation |
| `src/app/dashboard/page.tsx` | owner overview |
| `src/app/board/page.tsx` | kanban |
| `src/app/accounting/page.tsx` | ledger |
| `src/app/api/webhooks/make/bookings/route.ts` | Make ingest |
| `src/app/api/bookings/[id]/status/route.ts` | status moves |
| `src/components/**` | UI pieces |
| `cursor-app.json` | `{ "database": "postgres" }` |
| `README.md` | runbook + Make contract summary |

---

### Task 1: Scaffold Next.js + tooling

**Files:**
- Create: app root via `create-next-app` into temp dir then move to repo root (keep `docs/`)
- Create: `cursor-app.json`, README skeleton

**Interfaces:**
- Produces: runnable `npm run dev` on port 3457

- [ ] **Step 1:** Scaffold with TypeScript, Tailwind, App Router, ESLint; no src-dir if create-next-app defaults differ — prefer `src/` directory
- [ ] **Step 2:** Add deps: `pg`, `@electric-sql/pglite`, `nanoid`, `zod`, `date-fns`, `date-fns-tz`, `vitest`
- [ ] **Step 3:** Init shadcn/ui (button, card, badge, input, label, textarea, select, separator)
- [ ] **Step 4:** Set `next.config` `serverExternalPackages: ["@electric-sql/pglite"]`
- [ ] **Step 5:** `package.json` scripts: `"dev": "next dev -p 3457"`, `"test": "vitest run"`, build chains migrate
- [ ] **Step 6:** Commit `chore: scaffold BahayLink Next.js app`

---

### Task 2: Database schema, db helper, money + status libs

**Files:**
- Create: `migrations/001_init.sql`, `scripts/migrate.mjs`, `src/lib/db.ts`, `src/lib/money.ts`, `src/lib/booking-status.ts`
- Test: `src/lib/money.test.ts`, `src/lib/booking-status.test.ts`

**Interfaces:**
- Produces: `sql<T>()`, `pesosToCentavos`, `formatPhp`, `BOOKING_STATUSES`, `canTransition(from,to)`

- [ ] **Step 1:** Write failing money/status tests
- [ ] **Step 2:** Implement helpers + migration matching design spec tables (`resort`, `bookings`, `ledger_entries`)
- [ ] **Step 3:** Run tests — pass
- [ ] **Step 4:** Commit `feat: add schema, db helper, money and status libs`

---

### Task 3: Seed data + booking repository

**Files:**
- Create: `src/lib/seed.ts`, `src/lib/bookings.ts`
- Test: `src/lib/bookings.test.ts` (create + idempotent external_ref)

**Interfaces:**
- Produces: `ensureSeeded()`, `createBookingFromWebhook(input)`, `listBookings()`, `getBookingByToken()`, `updateBookingStatus()`, `listLedger()`

- [ ] **Step 1:** Implement Silong seed (6–8 bookings, fixed public token `demo-silong-reyes` for sample link)
- [ ] **Step 2:** Webhook create path with ledger deposit when payment confirmed
- [ ] **Step 3:** Tests pass
- [ ] **Step 4:** Commit `feat: seed Silong demo data and booking repository`

---

### Task 4: Make webhook + owner status API

**Files:**
- Create: `src/app/api/webhooks/make/bookings/route.ts`, `src/app/api/bookings/[id]/status/route.ts`
- Call: `cursor-cloud-add-app-identity` then bind secret name `MAKE_WEBHOOK_SECRET`

**Interfaces:**
- Consumes: booking repository
- Produces: HTTP contract from design §10

- [ ] **Step 1:** Implement webhook validation (zod), auth header, idempotency
- [ ] **Step 2:** Owner status route with `requireIdentity`
- [ ] **Step 3:** Manual curl against local server
- [ ] **Step 4:** Commit `feat: Make webhook and booking status API`

---

### Task 5: Public landing + confirmation pages

**Files:**
- Create: `src/app/page.tsx`, `src/app/b/[token]/page.tsx`, landing/confirmation components, `globals.css` tokens

**Interfaces:**
- Consumes: resort + booking by token

- [ ] **Step 1:** Apply visual tokens + fonts
- [ ] **Step 2:** Landing first viewport per brief (Silong hero)
- [ ] **Step 3:** Confirmation page hierarchy + paid stamp motion
- [ ] **Step 4:** Commit `feat: public landing and booking confirmation pages`

---

### Task 6: Owner shell — dashboard, board, accounting

**Files:**
- Create: owner layout/nav, `dashboard/page.tsx`, `board/page.tsx` + sticky board client, `accounting/page.tsx`

**Interfaces:**
- Consumes: listBookings, listLedger, status API

- [ ] **Step 1:** Dashboard arrivals/departures/balances
- [ ] **Step 2:** Post-it board with columns + click/drag status change
- [ ] **Step 3:** Accounting ledger table + totals in ₱
- [ ] **Step 4:** Commit `feat: owner dashboard, post-it board, accounting`

---

### Task 7: README, verify, publish prep

**Files:**
- Modify: `README.md`
- Verify: `npm test`, `npm run build` (with `env -u DATABASE_URL`), smoke UI

- [ ] **Step 1:** Document run locally, webhook contract, seed token, Make Slice 2 outline
- [ ] **Step 2:** Start dev server on 3457; smoke test; optional computerUse
- [ ] **Step 3:** Commit + push `main`
- [ ] **Step 4:** `publish-app` with preview_url

---

## Spec coverage checklist

| Spec item | Task |
| --- | --- |
| Landing | 5 |
| `/b/[token]` + payment confirmed | 3, 5 |
| Dashboard / board / accounting | 6 |
| Make webhook contract | 4 |
| Seed demo | 3 |
| PHP / Manila | 2–6 |
| Identity for owner | 4, 6 |
| Visual brief tokens | 5–6 |
