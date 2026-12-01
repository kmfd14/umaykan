import { getSessionUser } from "@/lib/auth";
import { getBookingById, updateBookingStatus } from "@/lib/bookings";
import { isBookingStatus } from "@/lib/booking-status";
import { getResortForOwner } from "@/lib/resorts";
import { ensureSeeded } from "@/lib/seed";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user || user.role !== "owner") {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const resort = await getResortForOwner(user.id);
  if (!resort) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const booking = await getBookingById(id);
  if (!booking || booking.resort_id !== resort.id) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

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
    const updated = await updateBookingStatus(id, body.status);
    return Response.json(
      { booking: updated },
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
