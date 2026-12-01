"use server";

import { redirect } from "next/navigation";
import { destroySession, loginWithPassword } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export async function loginAction(formData: FormData) {
  await ensureSeeded();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = await loginWithPassword(email, password);
  if (!result.ok) {
    return { ok: false as const, error: result.error };
  }
  redirect(result.role === "platform_admin" ? "/admin" : "/owner");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
