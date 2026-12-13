# Admin bot sandbox (Make stays live)

Test booking-only replies in Admin before the client Facebook Page sees traffic.

## Flow

1. Open **Admin → Resorts → [property]**.
2. Fill **Voice** (personality) and **Knowledge** (FAQ, terms, scope).
3. Optional: upload PDF/Excel/CSV under Knowledge. Files are **stored** only; indexing comes later. Sandbox answers from text + live rates.
4. Use **Sandbox** chat. Ask a rate question, then an off-topic question — the bot should refuse and steer back to booking.
5. On **Deploy**, rotate Make secrets, paste them into Make, connect the Facebook Page in Make, then test with a Page/app role account.

Live guest messages still go **Facebook Page → Make → Umaykan APIs**. This sandbox is not Facebook.

## Make profile payload

`GET /api/resorts/{slug}/bot-profile` (Bearer bot API key) now includes `bot_faq`, `bot_scope_notes`, `terms_and_conditions`, `payment_instructions`, and `guardrails`.

## Optional LLM

Set in `.env.local`:

```bash
UMAYKAN_LLM_BASE_URL=https://api.openai.com/v1
UMAYKAN_LLM_API_KEY=…
UMAYKAN_LLM_MODEL=gpt-4o-mini
```

Any OpenAI-compatible `/chat/completions` host works. If unset (or the call fails), the sandbox uses a local heuristic so you can still test.

## Markup

**Usage** stores a client markup percent (`bot_markup_bps`). Platform API credits are pooled; metering ledger is not built yet.

## Later: native Messenger

Meta path when leaving Make: Meta app → Messenger → Page token → HTTPS webhook → Send API. See [Messenger Platform getting started](https://developers.facebook.com/docs/messenger-platform/getting-started).
