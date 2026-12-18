import { z } from "zod";

export const PHOTO_LIMITS = { min: 3, max: 8, maxBytes: 10 * 1024 * 1024 } as const;
export const PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const SUPPLIER_SYSTEMS = [
  { id: "ppg-envirobase", name: "PPG Envirobase High Performance" },
  { id: "glasurit-90", name: "BASF Glasurit 90 Line" },
  { id: "cromax-pro", name: "Axalta Cromax Pro" },
  { id: "sikkens-autowave", name: "Sikkens Autowave" },
] as const;

export const vehicleSchema = z.object({
  year: z
    .number()
    .int()
    .min(1886)
    .max(new Date().getFullYear() + 1),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(120),
});

export const workOrderVersionSchema = z
  .strictObject({
    workOrderId: z.uuid(),
    version: z.number().int().positive(),
    vehicle: vehicleSchema,
    countryCode: z.string().regex(/^[A-Z]{2}$/),
    photoIds: z.array(z.uuid()).min(PHOTO_LIMITS.min).max(PHOTO_LIMITS.max),
    supplierSystemId: z.enum(SUPPLIER_SYSTEMS.map((supplier) => supplier.id)),
  })
  .refine((value) => new Set(value.photoIds).size === value.photoIds.length, {
    message: "Each photograph must be different.",
    path: ["photoIds"],
  });

export type Vehicle = z.infer<typeof vehicleSchema>;
export type WorkOrderVersion = z.infer<typeof workOrderVersionSchema>;

export interface PaintCandidate {
  referenceId: string;
  oemPaintCode: string;
  colourName: string;
  deltaE: number;
  supplierFormulaId: string | null;
}

export interface ApiHealth {
  status: "ok";
  service: "paneltone-api";
}
