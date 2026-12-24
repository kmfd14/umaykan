export const instant = false;

import { connection } from "next/server";
import { ConsoleShell } from "@/components/console-shell";
import { requireRole } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";
import { getResortForOwner, listResortsForOwner } from "@/lib/resorts";
import { ensureSeeded } from "@/lib/seed";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  await ensureSeeded();
  const user = await requireRole(["owner"]);
  const resorts = await listResortsForOwner(user.id);
  const resort = await getResortForOwner(user.id);
  const inquiries = resort
    ? (await listBookings(resort.id)).filter((b) => b.status === "inquiry")
        .length
    : 0;

  return (
    <ConsoleShell
      brand={resort?.name ?? "Owner console"}
      subtitle={resort?.location_label || "Resort ops"}
      userName={user.name}
      userEmail={user.email}
      resorts={resorts.map((item) => ({ id: item.id, name: item.name }))}
      currentResortId={resort?.id}
      links={[
        { href: "/owner/dashboard", label: "Dashboard", icon: "dashboard" },
        {
          href: "/owner/board",
          label: "Board",
          icon: "board",
          badge: inquiries || undefined,
        },
        { href: "/owner/accounting", label: "Accounting", icon: "accounting" },
        { href: "/owner/rates", label: "Rates", icon: "rates" },
        { href: "/owner/media", label: "Photos", icon: "media" },
        { href: "/owner/payment", label: "Terms & pay", icon: "payment" },
        { href: "/owner/bir", label: "BIR seal", icon: "bir" },
      ]}
    >
      {children}
    </ConsoleShell>
  );
}
