import { z } from "zod";
import {
  assertResortWebhookAuth,
  extractBearer,
} from "@/lib/bot-auth";
import { createBookingFromWebhook } from "@/lib/bookings";
import { sql } from "@/lib/db";
import { centavosToPesos } from "@/lib/money";
import { ensureSeeded } from "@/lib/seed";
import type { Resort } from "@/lib/types";

const bodySchema = z.object({
  resort_slug: z.string().min(1),
  guest_name: z.string().min(1),
  guest_phone: z.string().optional(),
  guest_facebook_name: z.string().optional(),
  check_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  check_out: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests_count: z.number().int().positive(),
  unit_label: z.string().optional(),
  total_amount: z.number().positive(),
  deposit_amount: z.number().positive(),
  payment_confirmed: z.boolean(),
  payment_method: z.string().optional(),
  notes: z.string().optional(),
  external_ref: z.string().optional(),
});

export async function POST(request: Request) {
  await ensureSeeded();

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "validation_failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const resorts = await sql<Resort>(
    `select * from resort where slug = $1 limit 1`,
    [parsed.data.resort_slug],
  );
  const resort = resorts[0];
  if (!resort || !resort.active) {
    return Response.json({ error: "resort_not_found" }, { status: 404 });
  }

  const auth = assertResortWebhookAuth(resort, extractBearer(request));
  if (auth === "misconfigured") {
    return Response.json({ error: "webhook_not_configured" }, { status: 503 });
  }
  if (auth === "unauthorized") {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const { booking, created } = await createBookingFromWebhook({
      ...parsed.data,
      resortId: resort.id,
    });
    const origin = new URL(request.url).origin;
    return Response.json(
      {
        booking_id: booking.id,
        public_token: booking.public_token,
        status: booking.status,
        confirmation_url: `${origin}/b/${booking.public_token}`,
        amount_paid: centavosToPesos(booking.amount_paid_centavos),
        balance_due: centavosToPesos(booking.balance_due_centavos),
      },
      {
        status: created ? 201 : 200,
        headers: { "cache-control": "no-store" },
      },
    );
  } catch (error) {
    const status =
      typeof error === "object" &&
      error &&
      "status" in error &&
      typeof (error as { status: unknown }).status === "number"
        ? (error as { status: number }).status
        : 500;
    const message = error instanceof Error ? error.message : "server_error";
    return Response.json({ error: message }, { status });
  }
}
