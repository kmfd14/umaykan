# Feasibility memo (Slice 1) — condensed

Source: architecture review subagent, 2026-12-01.

**Verdict:** Conditional go. Confirmation + owner ops is the right cut.

**Critical hosting constraint:** Cursor publish visibility is all-or-nothing. Public is required for guest `/b/[token]`. Owner routes must not rely on Cursor identity alone.

**Mitigations adopted in code:**
- Dual owner gate: Cursor identity **or** `OWNER_ACCESS_SECRET` (`/owner/login`)
- Webhook idempotency via `external_ref`
- Overlap rejection on active bookings (`409`)
- Manual ledger only (no payment gateway)
- PHP centavos + Asia/Manila calendar dates

**Still later:** richer inventory calendar, booking_event audit log, Idempotency-Key header alias, unit table for multi-room.
