# Supabase backend

Project used by this app: **umaykan** (`qwspjtnhpqfscfbvbnnw`, region `ap-southeast-1`).

Schema migrations `001`–`010` are applied. RLS is on for all app tables with **no** `anon`/`authenticated` policies: the Next.js server uses the pooler Postgres role (not the browser Data API). Advisor “RLS enabled, no policy” is expected.

Cloud Agents can also use Supabase MCP after sign-in. Runtime still needs the connection-string secrets below.

## 1. Create a project

1. Open [supabase.com/dashboard](https://supabase.com/dashboard) and create a project.
2. Wait until the database is ready.

## 2. Copy connection strings

In the project, click **Connect**:

1. **Transaction pooler** (port `6543`) → use as `SUPABASE_DB_URL` (app queries).
2. **Session pooler** or **Direct** (port `5432`) → use as `SUPABASE_DB_URL_UNPOOLED` (migrations).

Replace `[YOUR-DATABASE-PASSWORD]` with the database password. Percent-encode special characters in the password.

## 3. Apply schema

From this repo (preferred):

```bash
export SUPABASE_DB_URL='postgresql://postgres.PROJECT:PASSWORD@aws-….pooler.supabase.com:6543/postgres'
export SUPABASE_DB_URL_UNPOOLED='postgresql://postgres.PROJECT:PASSWORD@aws-….pooler.supabase.com:5432/postgres'
node scripts/migrate.mjs
```

Or open **SQL → New query** in the dashboard and run `migrations/001_init.sql` through `migrations/010_supabase_rls_lockdown.sql` in filename order.

Migration `010` enables RLS and revokes `anon` / `authenticated` Data API access. The Next.js server talks to Postgres with the pooler role, not the browser `anon` key.

## 4. App secrets

In Cursor app secrets (or your host env), set:

- `SUPABASE_DB_URL`
- `SUPABASE_DB_URL_UNPOOLED` (recommended)
- `BOOTSTRAP_ADMIN_EMAIL`
- `BOOTSTRAP_ADMIN_PASSWORD`
- `RESEND_API_KEY` (owner invite emails)
- `RESEND_FROM_EMAIL` (optional; defaults to `Umaykan <onboarding@resend.dev>`, which can only send to your Resend account email until you verify a domain)

## 5. Optional: MCP later

If you want agent tools against the project later:

1. Configure the HTTP MCP server at [cursor.com/agents](https://cursor.com/agents) (Cloud Agents do not use `~/.cursor/mcp.json`).
2. Prefer a **project-scoped personal access token** in the `Authorization: Bearer …` header when browser OAuth has no sign-in link (CI / Cloud Agents). Create a scoped PAT in Supabase → Account → Access Tokens.
