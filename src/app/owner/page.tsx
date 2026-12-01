export const instant = false;

import { connection } from "next/server";
import { redirect } from "next/navigation";

export default async function OwnerIndexPage() {
  await connection();
  redirect("/owner/dashboard");
}
