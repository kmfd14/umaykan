export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ConfirmationReceipt } from "@/components/confirmation-receipt";
import { getBookingByToken } from "@/lib/bookings";

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const result = await getBookingByToken(token);
  if (!result) notFound();

  return (
    <ConfirmationReceipt booking={result.booking} resort={result.resort} />
  );
}
