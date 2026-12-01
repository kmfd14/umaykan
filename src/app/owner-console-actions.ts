"use server";

import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createMediaAsset, deleteMediaAsset } from "@/lib/media";
import { createRateItem, deactivateRateItem } from "@/lib/rates";
import { getResortForOwner } from "@/lib/resorts";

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
  if (!["hero", "room", "facility", "other", "bir_seal"].includes(section)) {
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
        | "bir_seal",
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

export async function actionDeleteMedia(mediaId: string) {
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) return { ok: false as const, error: "No resort" };
  await deleteMediaAsset(mediaId, resort.id);
  refresh();
  return { ok: true as const };
}
