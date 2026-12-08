/** Validación del formulario de tela maestra. */
import { z } from "zod";
import type { FabricInput } from "@/services/admin/catalog";
import { SLUG_RE } from "@/features/admin/products/product-schema";

const num = (what: string) => z.number({ error: `Ingresa ${what}` }).refine(Number.isFinite, `Ingresa ${what}`);
const pos = (what: string) => num(what).min(0, "No puede ser negativo");
const HEX = /^#[0-9a-fA-F]{6}$/;

export const fabricVariantSchema = z.object({
  id: z.string(),
  fabricId: z.string(),
  colorId: z.string().min(1, "Elige el color de referencia"),
  name: z.string().trim().min(1, "Nombre obligatorio"),
  hex: z.string().regex(HEX, "Usa #RRGGBB"),
  accentHex: z.union([z.literal(""), z.string().regex(HEX, "Usa #RRGGBB")]).optional(),
  availability: z.enum(["in_stock", "low_stock", "made_to_order", "on_request", "out_of_stock"]),
});

export const fabricSchema = z.object({
  code: z.string().trim().min(2, "Ingresa un código").max(20, "Máximo 20 caracteres"),
  name: z.string().trim().min(2, "Ingresa un nombre").max(80),
  slug: z.string().trim().min(2, "Ingresa un slug").regex(SLUG_RE, "Usa sólo minúsculas, números y guiones"),
  materialId: z.string().min(1, "Elige un material"),
  composition: z.string().trim().min(2, "Indica la composición (ej.: 100 % lino)"),
  collectionId: z.string().optional(),
  texture: z.enum(["lino", "algodon", "percal", "saten", "terciopelo", "boucle", "chenilla", "lona", "gasa", "jacquard", "tweed", "blackout", "punto"]),
  pattern: z.enum(["liso", "rayas", "cuadros", "espiga", "floral", "geometrico", "damasco", "ikat"]),
  patternRepeat: z.object({ verticalCm: pos("la repetición vertical"), horizontalCm: pos("la repetición horizontal") }).optional(),
  variants: z.array(fabricVariantSchema).min(1, "Agrega al menos un color"),
  rollWidthCm: num("el ancho del rollo").min(30, "Mínimo 30 cm").max(400, "Máximo 400 cm"),
  pricePerMeter: num("el precio por metro").int("Usa un número entero").min(1, "Debe ser mayor que cero"),
  weightGsm: pos("el gramaje"),
  abrasionCycles: pos("los ciclos Martindale").int("Usa un número entero"),
  transparency: z.enum(["translucido", "semitransparente", "opaco", "blackout"]),
  stainResistant: z.boolean(),
  petFriendly: z.boolean(),
  usage: z.enum(["interior", "exterior", "mixto"]),
  care: z.array(z.string().trim().min(1)),
  shrinkagePct: num("el encogimiento").min(0, "No puede ser negativo").max(20, "Máximo 20 %"),
  applications: z.array(z.enum(["cortinas", "visillos", "manteles", "sabanas", "cojines", "fundas", "tapiceria"])).min(1, "Elige al menos un uso recomendado"),
  sampleAvailable: z.boolean(),
  restockDays: pos("los días de reposición").int("Usa un número entero"),
  railroadable: z.boolean(),
  description: z.string().trim().min(10, "Escribe una descripción (mínimo 10 caracteres)").max(1200),
  reorderPointM: pos("el punto de reorden"),
  photos: z.array(z.string()),
  featured: z.boolean(),
  active: z.boolean(),
});

export type FabricFormValues = z.infer<typeof fabricSchema>;

export function fabricToForm(f: FabricInput): FabricFormValues {
  const { shrinkage, ...rest } = structuredClone(f);
  return {
    ...rest,
    collectionId: f.collectionId ?? "",
    patternRepeat: f.patternRepeat ?? { verticalCm: 0, horizontalCm: 0 },
    shrinkagePct: Math.round(shrinkage * 1000) / 10,
    variants: f.variants.map((v) => ({ ...v, accentHex: v.accentHex ?? "" })),
  };
}

export function formToFabric(v: FabricFormValues): FabricInput {
  const { shrinkagePct, ...rest } = v;
  return {
    ...rest,
    shrinkage: Math.round(shrinkagePct * 10) / 1000,
    collectionId: v.collectionId || undefined,
    patternRepeat: v.patternRepeat && (v.patternRepeat.verticalCm || v.patternRepeat.horizontalCm) ? v.patternRepeat : undefined,
    variants: v.variants.map((x) => ({ ...x, hex: x.hex.toUpperCase(), accentHex: x.accentHex ? x.accentHex.toUpperCase() : undefined })),
  };
}
