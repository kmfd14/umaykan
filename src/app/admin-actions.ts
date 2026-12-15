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
  adminUpdateResort,
} from "@/lib/admin";
import { requireRole, verifyUserPassword } from "@/lib/auth";
import {
  createBotKnowledgeFile,
  deleteBotKnowledgeFile,
} from "@/lib/bot-knowledge";
import type { BotBookingDraft } from "@/lib/bot-booking";
import {
  runBotSandboxChat,
  type SandboxChatMessage,
} from "@/lib/bot-sandbox";
import {
  createMediaAsset,
  deleteMediaAsset,
  setMediaRateItem,
} from "@/lib/media";
import {
  createRateItem,
  hardDeleteRateItem,
  restoreRateItem,
  setRateItemActive,
  softDeleteRateItem,
  updateRateItem,
  type RateItemInput,
} from "@/lib/rates";
import { getResortById, updateResortSiteContent } from "@/lib/resorts";
import type { SiteAmenity, SiteFact } from "@/lib/types";

function rateInputFromForm(formData: FormData): RateItemInput {
  const kindRaw = String(formData.get("kind") ?? "stay");
  const kind = kindRaw === "addon" ? "addon" : "stay";
  const unitRaw = String(formData.get("unitType") ?? "villa");
  const unitType =
    unitRaw === "room" || unitRaw === "other" || unitRaw === "villa"
      ? unitRaw
      : "villa";
  const weekdayPesos = Number(formData.get("weekdayPesos") ?? 0);
  return {
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    capacity: Number(formData.get("capacity") ?? 1),
    areaSqm: kind === "addon" ? 0 : Number(formData.get("areaSqm") ?? 0),
    unitsCount: kind === "addon" ? 1 : Number(formData.get("unitsCount") ?? 1),
    extraPaxMax:
      kind === "addon" ? 0 : Number(formData.get("extraPaxMax") ?? 0),
    extraPaxFeePesos:
      kind === "addon" ? 0 : Number(formData.get("extraPaxFeePesos") ?? 0),
    extraBedAddonId:
      kind === "addon"
        ? null
        : String(formData.get("extraBedAddonId") ?? "").trim() || null,
    weekdayPesos,
    weekendPesos:
      kind === "addon"
        ? weekdayPesos
        : Number(formData.get("weekendPesos") ?? 0),
    kind,
    unitType: kind === "addon" ? "" : unitType,
  };
}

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

export async function actionUpdateResort(formData: FormData) {
  await requireRole(["platform_admin"]);
  try {
    await adminUpdateResort(String(formData.get("resortId") ?? ""), {
      ownerUserId: String(formData.get("ownerUserId") ?? ""),
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      tagline: String(formData.get("tagline") ?? ""),
      description: String(formData.get("description") ?? ""),
      facebook_url: String(formData.get("facebook_url") ?? ""),
      contact_phone: String(formData.get("contact_phone") ?? ""),
      active: String(formData.get("active") ?? "1") === "1",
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

export async function actionAdminUpdateSiteContent(input: {
  resortId: string;
  tagline: string;
  description: string;
  hero_support: string;
  about_extra: string;
  site_facts: SiteFact[];
  site_amenities: SiteAmenity[];
}) {
  await requireRole(["platform_admin"]);
  try {
    const resort = await getResortById(input.resortId);
    if (!resort) return { ok: false as const, error: "Resort not found" };
    await updateResortSiteContent(input.resortId, input);
    refresh();
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Failed",
    };
  }
}

export async function actionAdminCreateRate(formData: FormData) {
  await requireRole(["platform_admin"]);
  const resortId = String(formData.get("resortId") ?? "");
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  try {
    await createRateItem({
      resortId,
      ...rateInputFromForm(formData),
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

export async function actionAdminUpdateRate(formData: FormData) {
  await requireRole(["platform_admin"]);
  const resortId = String(formData.get("resortId") ?? "");
  const rateId = String(formData.get("rateId") ?? "");
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  if (!rateId) return { ok: false as const, error: "Missing rate" };
  try {
    await updateRateItem(rateId, resortId, rateInputFromForm(formData));
    refresh();
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Failed",
    };
  }
}

export async function actionAdminSetRateActive(
  rateId: string,
  resortId: string,
  active: boolean,
) {
  await requireRole(["platform_admin"]);
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  await setRateItemActive(rateId, resortId, active);
  refresh();
  return { ok: true as const };
}

/** @deprecated Prefer actionAdminSetRateActive */
export async function actionAdminDeactivateRate(
  rateId: string,
  resortId: string,
) {
  return actionAdminSetRateActive(rateId, resortId, false);
}

export async function actionAdminSoftDeleteRate(
  rateId: string,
  resortId: string,
) {
  await requireRole(["platform_admin"]);
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  await softDeleteRateItem(rateId, resortId);
  refresh();
  return { ok: true as const };
}

export async function actionAdminRestoreRate(
  rateId: string,
  resortId: string,
) {
  await requireRole(["platform_admin"]);
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  await restoreRateItem(rateId, resortId);
  refresh();
  return { ok: true as const };
}

export async function actionAdminHardDeleteRate(
  rateId: string,
  resortId: string,
  password: string,
) {
  const user = await requireRole(["platform_admin"]);
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  const ok = await verifyUserPassword(user.id, password);
  if (!ok) return { ok: false as const, error: "Incorrect password" };
  try {
    await hardDeleteRateItem(rateId, resortId);
    refresh();
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Failed",
    };
  }
}

export async function actionAdminBindMediaToRate(
  mediaId: string,
  resortId: string,
  rateItemId: string | null,
) {
  await requireRole(["platform_admin"]);
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  try {
    await setMediaRateItem(mediaId, resortId, rateItemId);
    refresh();
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Failed",
    };
  }
}

export async function actionAdminUploadMedia(formData: FormData) {
  await requireRole(["platform_admin"]);
  const resortId = String(formData.get("resortId") ?? "");
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false as const, error: "Choose an image file" };
  }
  const section = String(formData.get("section") ?? "facility");
  if (
    !["hero", "room", "facility", "other", "bir_seal", "payment_qr"].includes(
      section,
    )
  ) {
    return { ok: false as const, error: "Invalid section" };
  }
  try {
    const buffer = new Uint8Array(await file.arrayBuffer());
    const rateItemRaw = String(formData.get("rateItemId") ?? "").trim();
    await createMediaAsset({
      resortId,
      section: section as
        | "hero"
        | "room"
        | "facility"
        | "other"
        | "bir_seal"
        | "payment_qr",
      title: String(formData.get("title") ?? ""),
      caption: String(formData.get("caption") ?? ""),
      contentType: file.type || "image/jpeg",
      bytes: buffer,
      rateItemId: rateItemRaw || null,
    });
    refresh();
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Upload failed",
    };
  }
}

export async function actionAdminDeleteMedia(
  mediaId: string,
  resortId: string,
) {
  await requireRole(["platform_admin"]);
  const resort = await getResortById(resortId);
  if (!resort) return { ok: false as const, error: "Resort not found" };
  await deleteMediaAsset(mediaId, resortId);
  refresh();
  return { ok: true as const };
}

export async function actionUpdateBotProfile(formData: FormData) {
  await requireRole(["platform_admin"]);
  const markupPercent = Number(formData.get("bot_markup_percent") ?? "10");
  const bot_markup_bps = Number.isFinite(markupPercent)
    ? Math.round(markupPercent * 100)
    : 1000;
  try {
    await adminUpdateBotProfile(String(formData.get("resortId") ?? ""), {
      bot_name: String(formData.get("bot_name") ?? ""),
      bot_personality: String(formData.get("bot_personality") ?? ""),
      bot_presentation_notes: String(
        formData.get("bot_presentation_notes") ?? "",
      ),
      bot_faq: String(formData.get("bot_faq") ?? ""),
      bot_scope_notes: String(formData.get("bot_scope_notes") ?? ""),
      bot_markup_bps,
      terms_and_conditions: String(formData.get("terms_and_conditions") ?? ""),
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

export async function actionUploadBotKnowledge(formData: FormData) {
  await requireRole(["platform_admin"]);
  try {
    const resortId = String(formData.get("resortId") ?? "");
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false as const, error: "Choose a PDF or Excel file" };
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = resolveUploadContentType(file);
    await createBotKnowledgeFile({
      resortId,
      filename: file.name,
      contentType,
      bytes,
    });
    refresh();
    return { ok: true as const };
  } catch (e) {
    const message =
      e instanceof Error && e.message === "unsupported_content_type"
        ? "Use PDF, Excel (.xls/.xlsx), or CSV"
        : e instanceof Error && e.message === "file_too_large"
          ? "File must be under 5 MB"
          : e instanceof Error
            ? e.message
            : "Upload Failed";
    return { ok: false as const, error: message };
  }
}

export async function actionDeleteBotKnowledge(fileId: string, resortId: string) {
  await requireRole(["platform_admin"]);
  await deleteBotKnowledgeFile(fileId, resortId);
  refresh();
  return { ok: true as const };
}

export async function actionTestBotChat(input: {
  resortId: string;
  message: string;
  transcript?: SandboxChatMessage[];
  pendingDraft?: BotBookingDraft | null;
}) {
  await requireRole(["platform_admin"]);
  try {
    const result = await runBotSandboxChat(input);
    return { ok: true as const, ...result };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Chat failed",
    };
  }
}

function resolveUploadContentType(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".csv")) return "text/csv";
  if (name.endsWith(".xls")) return "application/vnd.ms-excel";
  if (name.endsWith(".xlsx")) {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  return "application/octet-stream";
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
