export const instant = false;

import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  await ensureSeeded();
  await requireRole(["platform_admin"]);
  return <div className="min-h-full bg-background">{children}</div>;
}
