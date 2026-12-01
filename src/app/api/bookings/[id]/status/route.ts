import { updateBookingStatus } from "@/lib/bookings";
import { isBookingStatus } from "@/lib/booking-status";
import { assertOwnerAccess } from "@/lib/owner-auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const access = await assertOwnerAccess(request);
  if (!access.ok) return access.response;

  const { id } = await context.params;
  let body: { status?: string };
  try {
    body = (await request.json()) as { status?: string };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!body.status || !isBookingStatus(body.status)) {
    return Response.json({ error: "invalid_status" }, { status: 400 });
  }

  try {
    const booking = await updateBookingStatus(id, body.status);
    return Response.json(
      { booking },
      { headers: { "cache-control": "private, no-store" } },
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
