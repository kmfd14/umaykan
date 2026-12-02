"use server";

import { headers } from "next/headers";
import { refresh } from "next/cache";
import {
  adminCreateOwner,
  adminCreateResort,
  adminRotateBotApiKey,
  adminRotateWebhookSecret,
  adminSetResortActive,
  adminUpdateBotProfile,
} from "@/lib/admin";
import { requireRole } from "@/lib/auth";

async function absoluteLoginUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  if (!host) return "http://127.0.0.1:3457/login";
  return `${proto}://${host}/login`;
}

export async function actionCreateOwner(formData: FormData) {
  await requireRole(["platform_admin"]);
  try {
    const result = await adminCreateOwner({
      email: String(formData.get("email") ?? ""),
      name: String(formData.get("name") ?? ""),
      loginUrl: await absoluteLoginUrl(),
    });
    refresh();
    if (!result.email.ok) {
      return {
        ok: true as const,
        emailSent: false as const,
        emailError: result.email.error,
        tempPassword: result.tempPassword,
      };
    }
    if (result.email.mode === "local_fallback") {
      return {
        ok: true as const,
        emailSent: false as const,
        emailMode: "local_fallback" as const,
        tempPassword: result.tempPassword,
      };
    }
    return {
      ok: true as const,
      emailSent: true as const,
      emailMode: "resend" as const,
    };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Failed",
    };
  }
}

export async function actionCreateResort(formData: FormData) {
  await requireRole(["platform_admin"]);
  try {
    await adminCreateResort({
      ownerUserId: String(formData.get("ownerUserId") ?? ""),
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      tagline: String(formData.get("tagline") ?? ""),
      region_code: String(formData.get("region_code") ?? ""),
      region_name: String(formData.get("region_name") ?? ""),
      province_code: String(formData.get("province_code") ?? ""),
      province_name: String(formData.get("province_name") ?? ""),
      city_code: String(formData.get("city_code") ?? ""),
      city_name: String(formData.get("city_name") ?? ""),
      barangay_code: String(formData.get("barangay_code") ?? ""),
      barangay_name: String(formData.get("barangay_name") ?? ""),
      street_address: String(formData.get("street_address") ?? ""),
    });
    refresh();
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Failed",
    };
  }
}

export async function actionUpdateBotProfile(formData: FormData) {
  await requireRole(["platform_admin"]);
  await adminUpdateBotProfile(String(formData.get("resortId") ?? ""), {
    bot_personality: String(formData.get("bot_personality") ?? ""),
    bot_presentation_notes: String(formData.get("bot_presentation_notes") ?? ""),
  });
  refresh();
  return { ok: true as const };
}

export async function actionRotateBotKey(resortId: string) {
  await requireRole(["platform_admin"]);
  const result = await adminRotateBotApiKey(resortId);
  refresh();
  return { ok: true as const, plaintext: result.plaintext };
}

export async function actionRotateWebhookSecret(resortId: string) {
  await requireRole(["platform_admin"]);
  const result = await adminRotateWebhookSecret(resortId);
  refresh();
  return { ok: true as const, plaintext: result.plaintext };
}

export async function actionSetResortActive(resortId: string, active: boolean) {
  await requireRole(["platform_admin"]);
  await adminSetResortActive(resortId, active);
  refresh();
  return { ok: true as const };
}
