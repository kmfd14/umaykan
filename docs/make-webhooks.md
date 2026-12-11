# Make webhooks

Call Umaykan from Make (or any HTTP client) with a per-resort secret.

## Auth

1. Sign in as platform admin.
2. Open **Admin → Resorts →** the resort → **Secrets**.
3. Rotate the webhook secret and copy the plaintext once.
4. Send it as:

```http
Authorization: Bearer YOUR-PLAINTEXT-SECRET
```

Empty / unconfigured webhook hash → `503 webhook_not_configured`.

## Endpoints

### Rates

```http
GET /api/resorts/{slug}/rates
Authorization: Bearer YOUR-BOT-OR-WEBHOOK-SECRET
```

Returns active rate items for the resort.

### Bot profile

```http
GET /api/resorts/{slug}/bot-profile
Authorization: Bearer YOUR-BOT-OR-WEBHOOK-SECRET
```

Returns personality and presentation notes for the Facebook bot.

### Create booking (payment confirmed)

```http
POST /api/webhooks/make/bookings
Authorization: Bearer YOUR-WEBHOOK-SECRET
Content-Type: application/json
```

Body fields:

| Field | Type | Notes |
| --- | --- | --- |
| `resort_slug` | string | Required |
| `guest_name` | string | Required |
| `guest_phone` | string | Optional |
| `check_in` | date | `YYYY-MM-DD` |
| `check_out` | date | `YYYY-MM-DD` |
| `guests_count` | number | Default 1 |
| `total_amount` | number | Pesos |
| `deposit_amount` | number | Pesos |
| `payment_confirmed` | boolean | Must be true for this path |
| `payment_method` | string | e.g. `gcash` |
| `external_ref` | string | Idempotent **per resort** |

Example:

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

Response includes `confirmation_url`. Replaying the same `external_ref` for the same resort returns the existing booking.
