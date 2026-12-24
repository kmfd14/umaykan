export const instant = false;

import { connection } from "next/server";
import { ConsoleShell } from "@/components/console-shell";
import { requireRole } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  await ensureSeeded();
  const user = await requireRole(["platform_admin"]);
  return (
    <ConsoleShell
      brand="Umaykan Admin"
      subtitle="Platform control"
      userName={user.name}
      userEmail={user.email}
      links={[
        { href: "/admin", label: "Overview", icon: "admin" },
        { href: "/admin/owners", label: "Owners", icon: "owners" },
        { href: "/admin/resorts", label: "Resorts", icon: "resorts" },
      ]}
    >
      {children}
    </ConsoleShell>
  );
}
