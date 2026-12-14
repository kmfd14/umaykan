"use server";

import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createMediaAsset, deleteMediaAsset } from "@/lib/media";
import { createRateItem, deactivateRateItem } from "@/lib/rates";
import {
  getResortForOwner,
  updateResortPaymentProfile,
  updateResortSiteContent,
} from "@/lib/resorts";
import type { SiteAmenity, SiteFact } from "@/lib/types";

export async function actionCreateRate(formData: FormData) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
  try {
    const kindRaw = String(formData.get("kind") ?? "stay");
    const kind = kindRaw === "addon" ? "addon" : "stay";
    const unitRaw = String(formData.get("unitType") ?? "villa");
    const unitType =
      unitRaw === "room" || unitRaw === "other" || unitRaw === "villa"
        ? unitRaw
        : "villa";
    const weekdayPesos = Number(formData.get("weekdayPesos") ?? 0);
    await createRateItem({
      resortId: resort.id,
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
      capacity: Number(formData.get("capacity") ?? 1),
      areaSqm:
        kind === "addon" ? 0 : Number(formData.get("areaSqm") ?? 0),
      unitsCount:
        kind === "addon" ? 1 : Number(formData.get("unitsCount") ?? 1),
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

export async function actionDeactivateRate(rateId: string) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
  await deactivateRateItem(rateId, resort.id);
  refresh();
  return { ok: true as const };
}

export async function actionUploadMedia(formData: FormData) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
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
      resortId: resort.id,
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

export async function actionUploadBirSeal(formData: FormData) {
  formData.set("section", "bir_seal");
  formData.set("title", String(formData.get("title") ?? "BIR seal"));
  return actionUploadMedia(formData);
}

export async function actionUploadPaymentQr(formData: FormData) {
  formData.set("section", "payment_qr");
  formData.set("title", String(formData.get("title") ?? "Payment QR"));
  return actionUploadMedia(formData);
}

export async function actionSavePaymentProfile(formData: FormData) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
  await updateResortPaymentProfile(resort.id, {
    terms_and_conditions: String(formData.get("terms") ?? ""),
    payment_instructions: String(formData.get("instructions") ?? ""),
  });
  refresh();
  return { ok: true as const };
}

export async function actionOwnerUpdateSiteContent(input: {
  tagline: string;
  description: string;
  hero_support: string;
  about_extra: string;
  site_facts: SiteFact[];
  site_amenities: SiteAmenity[];
}) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
  try {
    await updateResortSiteContent(resort.id, input);
    refresh();
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Failed",
    };
  }
}

export async function actionDeleteMedia(mediaId: string) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
  await deleteMediaAsset(mediaId, resort.id);
  refresh();
  return { ok: true as const };
}
