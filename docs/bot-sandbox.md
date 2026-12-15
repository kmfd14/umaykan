# Admin bot sandbox (Make stays live)

Test booking-only replies in Admin before the client Facebook Page sees traffic.

## Flow

1. Open **Admin → Resorts → [property]**.
2. Fill **Voice** (personality) and **Knowledge** (FAQ, terms, scope).
3. Optional: upload PDF/Excel/CSV under Knowledge. Files are **stored** only; indexing comes later. Sandbox answers from text + live rates.
4. Use **Sandbox** chat. Ask a rate question, then an off-topic question — the bot should refuse and steer back to booking. Replies use Messenger bold (`*like this*`); the sandbox renders that as bold. Markdown `**bold**` is normalized away so Make/Messenger do not show raw asterisks.
5. On **Deploy**, rotate Make secrets, paste them into Make, connect the Facebook Page in Make, then test with a Page/app role account.

Live guest messages still go **Facebook Page → Make → Umaykan APIs**. This sandbox is not Facebook.

## Make profile payload

`GET /api/resorts/{slug}/bot-profile` (Bearer bot API key) now includes `bot_faq`, `bot_scope_notes`, `terms_and_conditions`, `payment_instructions`, and `guardrails`.

## Gemini API key (Google docs)

Source: [Using Gemini API keys](https://ai.google.dev/gemini-api/docs/api-key) and [OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai).

### 1. Create the key

1. Open [Google AI Studio → API keys](https://aistudio.google.com/app/apikey).
2. Sign in → **Create API key** (or copy an existing one).
3. Copy the key once. Treat it like a password.

### 2. Put it in `.env.local` (this project)

Edit **`.env.local`** in the project root (gitignored). Do **not** put the key in Admin UI or git.

**Option A — Umaykan names (already wired):**

```bash
UMAYKAN_LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
UMAYKAN_LLM_API_KEY=paste-your-gemini-key-here
UMAYKAN_LLM_MODEL=gemini-2.5-flash
```

**Option B — Google’s env name:**

```bash
GEMINI_API_KEY=paste-your-gemini-key-here
```

(`GOOGLE_API_KEY` also works; if both Google names are set, `GOOGLE_API_KEY` wins per Google’s docs.)

Sandbox calls Gemini’s **OpenAI-compatible** endpoint:

`POST …/v1beta/openai/chat/completions` with `Authorization: Bearer <key>`.

Native Gemini REST uses header `x-goog-api-key` instead; we use the OpenAI-compat path so the existing client stays simple.

### 3. Restart

Restart `npm run dev` after changing `.env.local`.

If the key is missing or the call fails, sandbox falls back to the local heuristic and still writes usage events.

| Env var | What it is |
| --- | --- |
| `UMAYKAN_LLM_API_KEY` / `GEMINI_API_KEY` / `GOOGLE_API_KEY` | Gemini **API key** from AI Studio |
| `UMAYKAN_LLM_MODEL` | Model id (default `gemini-2.5-flash` on Gemini host) |
| `UMAYKAN_LLM_BASE_URL` | Host before `/chat/completions` (Gemini OpenAI-compat URL above) |

Never commit keys. If a key leaked, create a new one in AI Studio, update `.env.local`, then disable the old key.

## Usage events + markup

Each Sandbox send inserts a `bot_usage_events` row for that resort:

`client_charge = provider_cost × (1 + markup_bps/10000)`

Open **Usage** on the resort page for totals and the last 10 events. Reload after chatting to refresh server totals.

## Later: native Messenger

Meta path when leaving Make: Meta app → Messenger → Page token → HTTPS webhook → Send API. See [Messenger Platform getting started](https://developers.facebook.com/docs/messenger-platform/getting-started).
