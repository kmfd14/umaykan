"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { requireRole } from "@/lib/auth";
import { createMediaAsset, deleteMediaAsset } from "@/lib/media";
import { createRateItem, deactivateRateItem } from "@/lib/rates";
import {
  getResortForOwner,
  OWNER_RESORT_COOKIE,
  ownerOwnsResort,
  updateResortPaymentProfile,
} from "@/lib/resorts";

export async function actionSelectOwnerResort(resortId: string) {
  const user = await requireRole(["owner"]);
  if (!(await ownerOwnsResort(user.id, resortId))) {
    return { ok: false as const, error: "That resort is not assigned to you." };
  }
  const jar = await cookies();
  jar.set(OWNER_RESORT_COOKIE, resortId, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.CURSOR_APP_ID || process.env.VERCEL),
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  refresh();
  return { ok: true as const };
}

export async function actionCreateRate(formData: FormData) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
  try {
    await createRateItem({
      resortId: resort.id,
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
      capacity: Number(formData.get("capacity") ?? 1),
      weekdayPesos: Number(formData.get("weekdayPesos") ?? 0),
      weekendPesos: Number(formData.get("weekendPesos") ?? 0),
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

export async function actionDeleteMedia(mediaId: string) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
  await deleteMediaAsset(mediaId, resort.id);
  refresh();
  return { ok: true as const };
}
