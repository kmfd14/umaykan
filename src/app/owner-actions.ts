"use server";

import { cookies } from "next/headers";
import { getOwnerAccessSecret, OWNER_COOKIE } from "@/lib/owner-auth";

export async function unlockOwner(secret: string) {
  if (!secret || secret !== getOwnerAccessSecret()) {
    return { ok: false as const, error: "Wrong access secret" };
  }
  const jar = await cookies();
  jar.set(OWNER_COOKIE, secret, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return { ok: true as const };
}

export async function lockOwner() {
  const jar = await cookies();
  jar.delete(OWNER_COOKIE);
  return { ok: true as const };
}
