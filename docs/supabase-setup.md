# Supabase setup

Point Umaykan at Supabase Postgres. About 15 minutes if the project already exists.

## Project

| Field | Value |
| --- | --- |
| Name | `umaykan` |
| Ref | `qwspjtnhpqfscfbvbnnw` |
| Region | `ap-southeast-1` |

Schema files `migrations/001_*.sql` through `migrations/010_*.sql` (plus follow-ups) define the app tables. RLS is enabled with **no** `anon` / `authenticated` policies on purpose: the Next.js server uses the pooler Postgres role, not the browser Data API.

## Connection strings

1. Open the project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Click **Connect**.
3. Copy these two URIs and replace the password placeholder (percent-encode special characters in the password):

| Secret | Mode | Port |
| --- | --- | --- |
| `SUPABASE_DB_URL` | Transaction pooler | `6543` |
| `SUPABASE_DB_URL_UNPOOLED` | Direct or session pooler | `5432` |

Transaction pooler username looks like `postgres.PROJECT_REF`. Direct username is `postgres`.

> [!WARNING]
> Do not paste connection strings into chat. Store them in app secrets or a local `.env` that is gitignored.

## Apply migrations

Preferred (from this repo):

```bash
export SUPABASE_DB_URL='postgresql://…:6543/postgres'
export SUPABASE_DB_URL_UNPOOLED='postgresql://…:5432/postgres'
node scripts/migrate.mjs
```

Or run each file under `migrations/` in filename order in **SQL → New query**.

## Bootstrap admin

On first boot against an empty remote database, set:

* `BOOTSTRAP_ADMIN_EMAIL`
* `BOOTSTRAP_ADMIN_PASSWORD`

`ensureSeeded()` creates that platform admin. Local PGlite still uses `admin@umaykan.local` / `Admin123!local`.

## Demo owner + sample bookings (testing)

To exercise the web app against Supabase (owner login, board, rates API), set in `.env.local`:

```bash
UMAYKAN_SEED_DEMO=1
```

Then run:

```bash
npm run seed:demo
```

That creates `owner@silong.local` / `Owner123!local`, links Silong Private Pool, and inserts sample bookings. Never set `UMAYKAN_SEED_DEMO` on Cursor/Vercel published hosts.

## Verify

```bash
curl -s http://127.0.0.1:3457/api/health
```

Expect `"ok":true`, `"databaseReachable":true`, and `"database":"supabase"` when `SUPABASE_DB_URL` is set in that process. A down database returns HTTP 503.

## Optional: MCP

Supabase MCP is for the agent (list tables, apply migrations). Runtime still needs the connection-string secrets above. Cloud Agents authenticate MCP separately from Desktop.
