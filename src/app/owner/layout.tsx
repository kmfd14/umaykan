export const instant = false;

import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  await ensureSeeded();
  await requireRole(["owner"]);
  return <div className="min-h-full bg-background">{children}</div>;
}
