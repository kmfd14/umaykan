import { z } from "zod";
import { createBookingFromWebhook } from "@/lib/bookings";
import { centavosToPesos } from "@/lib/money";
import { assertMakeWebhookAuth } from "@/lib/webhook-auth";

const bodySchema = z.object({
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
  const authError = assertMakeWebhookAuth(request);
  if (authError) return authError;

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

  try {
    const { booking, created } = await createBookingFromWebhook(parsed.data);
    const origin = new URL(request.url).origin;
    const payload = {
      booking_id: booking.id,
      public_token: booking.public_token,
      status: booking.status,
      confirmation_url: `${origin}/b/${booking.public_token}`,
      amount_paid: centavosToPesos(booking.amount_paid_centavos),
      balance_due: centavosToPesos(booking.balance_due_centavos),
    };
    return Response.json(payload, {
      status: created ? 201 : 200,
      headers: { "cache-control": "no-store" },
    });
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
