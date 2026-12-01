"use server";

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

export async function actionCreateOwner(formData: FormData) {
  await requireRole(["platform_admin"]);
  try {
    await adminCreateOwner({
      email: String(formData.get("email") ?? ""),
      name: String(formData.get("name") ?? ""),
      password: String(formData.get("password") ?? ""),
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

export async function actionCreateResort(formData: FormData) {
  await requireRole(["platform_admin"]);
  try {
    await adminCreateResort({
      ownerUserId: String(formData.get("ownerUserId") ?? ""),
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      tagline: String(formData.get("tagline") ?? ""),
      location_label: String(formData.get("location_label") ?? ""),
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
