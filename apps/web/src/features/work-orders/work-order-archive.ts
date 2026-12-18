import {
  panelAnalysisResultSchema,
  PHOTO_LIMITS,
  PHOTO_MIME_TYPES,
  workOrderVersionSchema,
} from "@paneltone/shared";
import type { PanelAnalysisResult, WorkOrderVersion } from "@paneltone/shared";
import { mixSchema } from "./mix";
import type { Mix } from "./mix";
import { z } from "zod";

const maxArchiveBytes = 160 * 1024 * 1024;
export const workOrderNumberSchema = z.string().trim().min(1).max(64);

const photoSchema = z.strictObject({
  name: z.string().min(1).max(255),
  type: z.enum(PHOTO_MIME_TYPES),
  modifiedAt: z.number().int().nonnegative(),
  base64: z.base64().min(4).max(Math.ceil(PHOTO_LIMITS.maxBytes / 3) * 4),
});

const versionSchema = workOrderVersionSchema.safeExtend({
  mix: mixSchema.optional(),
  savedAt: z.iso.datetime(),
  analysis: panelAnalysisResultSchema.optional(),
});

const archiveSchema = z
  .strictObject({
    format: z.literal("paneltone-work-order"),
    schemaVersion: z.literal(1),
    workOrderId: z.uuid(),
    workOrderNumber: workOrderNumberSchema,
    versions: z.array(versionSchema).min(1),
    photos: z.record(z.uuid(), photoSchema),
  })
  .refine((archive) =>
    archive.versions.every(
      (version, index) =>
        version.version === index + 1 &&
        version.workOrderId === archive.workOrderId &&
        version.photoIds.every((id) => Object.hasOwn(archive.photos, id)),
    ),
  );

export type WorkOrderArchive = z.infer<typeof archiveSchema>;
export type SavedVersion = z.infer<typeof versionSchema>;
type SavedPhoto = z.infer<typeof photoSchema>;

function readPhoto(file: File): Promise<SavedPhoto> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("A photograph could not be read. Try adding it again."));
    reader.onload = () => {
      const photo = photoSchema.safeParse({
        name: file.name,
        type: file.type,
        modifiedAt: file.lastModified,
        base64: String(reader.result).split(",")[1],
      });
      if (photo.success) resolve(photo.data);
      else reject(new Error("A photograph has an unsupported size, name or format."));
    };
    reader.readAsDataURL(file);
  });
}

export async function appendVersion(
  archive: WorkOrderArchive | null,
  workOrderNumber: string,
  details: Pick<WorkOrderVersion, "vehicle" | "countryCode" | "supplierSystemId">,
  files: File[],
  analysis?: PanelAnalysisResult,
  mix?: Mix,
): Promise<WorkOrderArchive> {
  const number = workOrderNumberSchema.parse(workOrderNumber);
  const workOrderId = archive?.workOrderId ?? crypto.randomUUID();
  const photos = { ...archive?.photos };
  const photoIds: string[] = [];
  for (const file of files) {
    const photo = await readPhoto(file);
    const previous = Object.entries(photos).find(
      ([, saved]) =>
        saved.name === photo.name &&
        saved.type === photo.type &&
        saved.modifiedAt === photo.modifiedAt &&
        saved.base64 === photo.base64,
    );
    const id = previous?.[0] ?? crypto.randomUUID();
    photos[id] = photo;
    photoIds.push(id);
  }
  const version = versionSchema.parse({
    ...details,
    mix,
    workOrderId,
    version: (archive?.versions.length ?? 0) + 1,
    photoIds,
    savedAt: new Date().toISOString(),
    ...(analysis ? { analysis } : {}),
  });
  return {
    format: "paneltone-work-order",
    schemaVersion: 1,
    workOrderId,
    workOrderNumber: number,
    versions: [...(archive?.versions ?? []), version],
    photos,
  };
}

export async function openArchive(file: File) {
  if (file.size > maxArchiveBytes) throw new Error("This JSON file exceeds 160 MB.");
  try {
    return archiveSchema.parse(JSON.parse(await file.text()));
  } catch {
    throw new Error("This is not a valid PanelTone work-order JSON file.");
  }
}

export function restorePhotos(archive: WorkOrderArchive, version: SavedVersion) {
  return version.photoIds.map((id) => {
    const photo = archive.photos[id]!;
    const data = atob(photo.base64);
    if (data.length > PHOTO_LIMITS.maxBytes) {
      throw new Error("A photograph in this version exceeds 10 MB.");
    }
    const bytes = Uint8Array.from(data, (character) => character.charCodeAt(0));
    return new File([bytes], photo.name, { type: photo.type, lastModified: photo.modifiedAt });
  });
}

export function downloadArchive(archive: WorkOrderArchive) {
  const file = new Blob([JSON.stringify(archive)], { type: "application/json" });
  if (file.size > maxArchiveBytes) {
    throw new Error("This work order exceeds 160 MB. Use smaller photos before saving a new version.");
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  const name = archive.workOrderNumber.replace(/[^a-zA-Z0-9._-]/g, "_");
  link.download = `${name}-v${archive.versions.length}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
