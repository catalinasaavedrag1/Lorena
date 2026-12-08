/** Validación del formulario de producto (react-hook-form + zod). */
import { z } from "zod";
import type { ProductInput } from "@/services/admin/catalog";

const num = (what: string) => z.number({ error: `Ingresa ${what}` }).refine(Number.isFinite, `Ingresa ${what}`);
const int = (what: string) => num(what).int("Usa un número entero").min(0, "No puede ser negativo");

/** Convierte "" de inputs numéricos/selects en undefined. */
export const emptyToUndefined = (v: unknown) => (v === "" || v === null || v === undefined || (typeof v === "number" && Number.isNaN(v)) ? undefined : v);
export const toNumber = (v: unknown) => (v === "" || v === null || v === undefined ? undefined : Number(v));

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const variantSchema = z
  .object({
    id: z.string(),
    sku: z.string().trim().min(1, "SKU obligatorio").max(40, "Máximo 40 caracteres"),
    colorId: z.string().optional(),
    sizeId: z.string().optional(),
    price: int("el precio"),
    compareAtPrice: int("el precio comparativo").optional(),
    stock: int("el stock"),
    reorderPoint: int("el punto de reorden"),
    dimensions: z.string().optional(),
    madeToOrder: z.boolean().optional(),
  })
  .refine((v) => v.compareAtPrice == null || v.compareAtPrice > v.price, { message: "Debe ser mayor que el precio", path: ["compareAtPrice"] });

export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Ingresa un nombre (mínimo 2 caracteres)").max(120, "Máximo 120 caracteres"),
    slug: z.string().trim().min(2, "Ingresa un slug").max(120).regex(SLUG_RE, "Usa sólo minúsculas, números y guiones (ej.: funda-de-lino)"),
    sku: z.string().trim().max(40, "Máximo 40 caracteres"),
    typeId: z.string().min(1, "Elige un tipo de producto"),
    categoryId: z.string().min(1, "Elige una categoría"),
    extraCategoryIds: z.array(z.string()),
    commerceMode: z.enum(["direct", "made_to_measure", "service"]),
    priceMode: z.enum(["fixed", "calculated", "reference", "quote"]),
    basePrice: int("el precio base"),
    shortDescription: z.string().trim().min(10, "Escribe una bajada (mínimo 10 caracteres)").max(220, "Máximo 220 caracteres"),
    description: z.string().trim().max(4000, "Máximo 4000 caracteres"),
    features: z.array(z.string().trim().min(1, "No dejes elementos vacíos")),
    care: z.array(z.string().trim().min(1, "No dejes elementos vacíos")),
    composition: z.string().trim().max(200),
    materialId: z.string().optional(),
    attributes: z.record(z.string(), z.array(z.string()).optional()),
    variants: z.array(variantSchema),
    collectionIds: z.array(z.string()),
    roomTypes: z.array(z.enum(["dormitorio", "living", "comedor", "terraza", "infantil", "comercial"])),
    relatedIds: z.array(z.string()),
    complementaryIds: z.array(z.string()),
    compatibleFabricIds: z.array(z.string()),
    fabricId: z.string().optional(),
    configuratorId: z.enum(["cortinas", "manteles", "sabanas", "fundas", "cojines", "tapiceria"]).optional(),
    leadTime: z.object({ min: int("el plazo mínimo"), max: int("el plazo máximo") }).refine((r) => r.min <= r.max, { message: "El mínimo no puede superar al máximo", path: ["max"] }),
    badges: z.array(z.enum(["nuevo", "mas-vendido", "destacado", "temporada", "oferta"])),
    pattern: z.enum(["liso", "rayas", "cuadros", "espiga", "floral", "geometrico", "damasco", "ikat"]).optional(),
    texture: z.enum(["lino", "algodon", "percal", "saten", "terciopelo", "boucle", "chenilla", "lona", "gasa", "jacquard", "tweed", "blackout", "punto"]).optional(),
    photos: z.array(z.string()),
    active: z.boolean(),
    service: z.object({ furniture: z.string(), work: z.string() }).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.commerceMode === "direct" && v.variants.length === 0) ctx.addIssue({ code: "custom", path: ["variants"], message: "Un producto de compra directa necesita al menos una variante (SKU, precio y stock)." });
    if (v.priceMode !== "quote" && v.basePrice <= 0 && !v.variants.some((x) => x.price > 0)) ctx.addIssue({ code: "custom", path: ["basePrice"], message: "Indica un precio base o el precio de las variantes (o usa el modo Cotización)." });
    if (v.commerceMode === "made_to_measure" && !v.configuratorId) ctx.addIssue({ code: "custom", path: ["configuratorId"], message: "Una confección a medida necesita un configurador asociado." });
    const skus = v.variants.map((x) => x.sku.trim()).filter(Boolean);
    skus.forEach((s, i) => {
      if (skus.indexOf(s) !== i) ctx.addIssue({ code: "custom", path: ["variants", i, "sku"], message: "SKU repetido" });
    });
  });

export type ProductFormValues = z.infer<typeof productSchema>;

/** Convierte los valores validados del formulario al contrato del servicio. */
export function formToInput(v: ProductFormValues): ProductInput {
  return {
    ...v,
    materialId: v.fabricId ? undefined : v.materialId || undefined,
    pattern: v.fabricId ? undefined : v.pattern,
    texture: v.fabricId ? undefined : v.texture,
    fabricId: v.fabricId || undefined,
    configuratorId: v.configuratorId || undefined,
    service: v.commerceMode === "service" ? (v.service ?? { furniture: "", work: "" }) : undefined,
    attributes: Object.fromEntries(Object.entries(v.attributes).filter((e): e is [string, string[]] => !!e[1]?.length)),
    variants: v.variants.map((x) => ({ ...x, colorId: x.colorId || undefined, sizeId: x.sizeId || undefined, compareAtPrice: x.compareAtPrice || undefined, dimensions: x.dimensions || undefined, madeToOrder: x.madeToOrder || undefined })),
  };
}

/** Valores iniciales del formulario a partir de un producto o borrador. */
export function inputToForm(p: ProductInput): ProductFormValues {
  return {
    ...structuredClone(p),
    materialId: p.materialId ?? "",
    fabricId: p.fabricId ?? "",
    configuratorId: p.configuratorId,
    variants: p.variants.map((v) => ({ ...v, colorId: v.colorId ?? "", sizeId: v.sizeId ?? "", dimensions: v.dimensions ?? "", madeToOrder: !!v.madeToOrder })),
    service: p.service,
  } as ProductFormValues;
}
