/** Consultas del catálogo maestro de telas. */
import type { Availability, Db, Fabric, FabricApplicationId, FabricFilter, FabricVariant, PatternKind, TextureKind, Transparency } from "@/domain";
import { AVAILABILITY, PATTERN_LABELS, TEXTURE_LABELS, TRANSPARENCY_LABELS, USAGE_LABELS } from "@/data/vocabulary";
import { normalize } from "@/lib/text";
import { attributeValue, type Facet, type FacetOption } from "./catalog";
import { fabricAvailability, fabricVariantAvailability } from "./inventory";

export const activeFabrics = (db: Db) => db.fabrics.filter((f) => f.active);
export const fabricById = (db: Db, id: string | undefined) => db.fabrics.find((f) => f.id === id);
export const fabricBySlug = (db: Db, slug: string) => db.fabrics.find((f) => f.slug === slug);
export const fabricVariant = (db: Db, fabricId: string | undefined, variantId: string | undefined): { fabric: Fabric; variant: FabricVariant } | undefined => {
  const fabric = fabricById(db, fabricId);
  const variant = fabric?.variants.find((v) => v.id === variantId);
  return fabric && variant ? { fabric, variant } : undefined;
};
export const materialOf = (db: Db, fabric: Fabric) => db.materials.find((m) => m.id === fabric.materialId);
export const applicationName = (db: Db, id: FabricApplicationId) => db.fabricApplications.find((a) => a.id === id)?.name ?? id;

export function matchesFabricFilter(fabric: Fabric, filter: FabricFilter | undefined) {
  if (!filter) return true;
  if (filter.materialIds?.length && !filter.materialIds.includes(fabric.materialId)) return false;
  if (filter.textures?.length && !filter.textures.includes(fabric.texture)) return false;
  if (filter.stainResistant && !fabric.stainResistant) return false;
  if (filter.petFriendly && !fabric.petFriendly) return false;
  if (filter.usage?.length && !filter.usage.includes(fabric.usage)) return false;
  if (filter.transparency?.length && !filter.transparency.includes(fabric.transparency)) return false;
  if (filter.applications?.length && !filter.applications.some((a) => fabric.applications.includes(a))) return false;
  if (filter.samplesOnly && !fabric.sampleAvailable) return false;
  return true;
}

export type FabricFacetKey = "aplicacion" | "material" | "color" | "textura" | "diseno" | "transparencia" | "uso" | "antimanchas" | "mascotas" | "disponibilidad" | "coleccion";
export interface FabricFilters {
  values: Partial<Record<FabricFacetKey, string[]>>;
  priceMin?: number;
  priceMax?: number;
  q?: string;
}
const LABELS: Record<FabricFacetKey, string> = {
  aplicacion: "Uso recomendado",
  material: "Material",
  color: "Color",
  textura: "Textura",
  diseno: "Diseño",
  transparencia: "Transparencia",
  uso: "Interior / exterior",
  antimanchas: "Antimanchas",
  mascotas: "Apto mascotas",
  disponibilidad: "Disponibilidad",
  coleccion: "Colección",
};
export const FABRIC_FACET_ORDER: FabricFacetKey[] = ["aplicacion", "color", "material", "textura", "diseno", "transparencia", "uso", "antimanchas", "mascotas", "disponibilidad", "coleccion"];

export function fabricFacetValues(db: Db, f: Fabric): Record<FabricFacetKey, string[]> {
  return {
    aplicacion: f.applications,
    material: [materialOf(db, f)?.slug ?? f.materialId],
    color: [...new Set(f.variants.map((v) => v.colorId.split(":")[1] ?? v.colorId))],
    textura: [f.texture],
    diseno: [f.pattern],
    transparencia: [f.transparency],
    uso: [f.usage],
    antimanchas: f.stainResistant ? ["si"] : [],
    mascotas: f.petFriendly ? ["si"] : [],
    disponibilidad: [fabricAvailability(db, f)],
    coleccion: f.collectionId ? [db.collections.find((c) => c.id === f.collectionId)?.slug ?? f.collectionId] : [],
  };
}

function matches(db: Db, f: Fabric, filters: FabricFilters, except?: FabricFacetKey) {
  const own = fabricFacetValues(db, f);
  for (const [key, selected] of Object.entries(filters.values) as Array<[FabricFacetKey, string[] | undefined]>) {
    if (!selected?.length || key === except) continue;
    if (!selected.some((s) => own[key].includes(s))) return false;
  }
  if (filters.priceMin != null && f.pricePerMeter < filters.priceMin) return false;
  if (filters.priceMax != null && f.pricePerMeter > filters.priceMax) return false;
  if (filters.q) {
    const hay = normalize(`${f.name} ${f.code} ${f.composition} ${f.variants.map((v) => v.name).join(" ")} ${TEXTURE_LABELS[f.texture]}`);
    if (!normalize(filters.q).split(/\s+/).every((t) => hay.includes(t))) return false;
  }
  return true;
}

export function filterFabrics(db: Db, fabrics: Fabric[], filters: FabricFilters) {
  return fabrics.filter((f) => matches(db, f, filters));
}

function label(db: Db, key: FabricFacetKey, value: string): { label: string; hex?: string } {
  switch (key) {
    case "aplicacion":
      return { label: applicationName(db, value as FabricApplicationId) };
    case "material":
      return { label: db.materials.find((m) => m.slug === value)?.name ?? value };
    case "color": {
      const v = attributeValue(db, `color:${value}`);
      return { label: v?.label ?? value, hex: v?.hex };
    }
    case "textura":
      return { label: TEXTURE_LABELS[value as TextureKind] ?? value };
    case "diseno":
      return { label: PATTERN_LABELS[value as PatternKind] ?? value };
    case "transparencia":
      return { label: TRANSPARENCY_LABELS[value as Transparency] ?? value };
    case "uso":
      return { label: USAGE_LABELS[value as Fabric["usage"]] ?? value };
    case "disponibilidad":
      return { label: AVAILABILITY[value as Availability]?.label ?? value };
    case "coleccion":
      return { label: db.collections.find((c) => c.slug === value)?.name ?? value };
    default:
      return { label: "Sí" };
  }
}

export function computeFabricFacets(db: Db, fabrics: Fabric[], filters: FabricFilters): Array<Omit<Facet, "key"> & { key: FabricFacetKey }> {
  const colorOrder = db.attributes.find((a) => a.id === "color")?.values.map((v) => v.id.split(":")[1]!) ?? [];
  return FABRIC_FACET_ORDER.flatMap((key) => {
    const counts = new Map<string, number>();
    for (const f of fabrics) {
      if (!matches(db, f, filters, key)) continue;
      for (const v of fabricFacetValues(db, f)[key]) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    for (const s of filters.values[key] ?? []) if (!counts.has(s)) counts.set(s, 0);
    if (!counts.size) return [];
    const options: FacetOption[] = [...counts.entries()].map(([value, count]) => ({ value, count, ...label(db, key, value) }));
    options.sort((a, b) => (key === "color" ? colorOrder.indexOf(a.value) - colorOrder.indexOf(b.value) : b.count - a.count || a.label.localeCompare(b.label, "es")));
    return [{ key, label: LABELS[key], kind: key === "color" ? ("swatch" as const) : key === "antimanchas" || key === "mascotas" ? ("toggle" as const) : ("list" as const), options }];
  });
}

export type FabricSort = "destacadas" | "precio-asc" | "precio-desc" | "resistencia" | "nombre" | "nuevas";
export const FABRIC_SORTS: Array<{ value: FabricSort; label: string }> = [
  { value: "destacadas", label: "Destacadas" },
  { value: "nuevas", label: "Novedades" },
  { value: "precio-asc", label: "Precio por metro: menor a mayor" },
  { value: "precio-desc", label: "Precio por metro: mayor a menor" },
  { value: "resistencia", label: "Mayor resistencia" },
  { value: "nombre", label: "Nombre A–Z" },
];
export function sortFabrics(list: Fabric[], sort: FabricSort) {
  const l = [...list];
  switch (sort) {
    case "precio-asc":
      return l.sort((a, b) => a.pricePerMeter - b.pricePerMeter);
    case "precio-desc":
      return l.sort((a, b) => b.pricePerMeter - a.pricePerMeter);
    case "resistencia":
      return l.sort((a, b) => b.abrasionCycles - a.abrasionCycles);
    case "nombre":
      return l.sort((a, b) => a.name.localeCompare(b.name, "es"));
    case "nuevas":
      return l.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    default:
      return l.sort((a, b) => Number(b.featured) - Number(a.featured) || a.code.localeCompare(b.code));
  }
}

export function fabricFiltersFromParams(params: URLSearchParams): FabricFilters & { sort: FabricSort; page: number; categoria?: string } {
  const values: FabricFilters["values"] = {};
  for (const key of FABRIC_FACET_ORDER) {
    const raw = params.get(key);
    if (raw) values[key] = raw.split(",").filter(Boolean);
  }
  const n = (k: string) => (params.get(k) && Number.isFinite(Number(params.get(k))) ? Number(params.get(k)) : undefined);
  return { values, priceMin: n("min"), priceMax: n("max"), q: params.get("q") ?? undefined, sort: (params.get("orden") as FabricSort) || "destacadas", page: Math.max(1, n("pagina") ?? 1), categoria: params.get("categoria") ?? undefined };
}

export function fabricParams(f: FabricFilters & { sort?: FabricSort; page?: number; categoria?: string }) {
  const p = new URLSearchParams();
  if (f.categoria) p.set("categoria", f.categoria);
  for (const key of FABRIC_FACET_ORDER) if (f.values[key]?.length) p.set(key, f.values[key]!.join(","));
  if (f.priceMin != null) p.set("min", String(f.priceMin));
  if (f.priceMax != null) p.set("max", String(f.priceMax));
  if (f.q) p.set("q", f.q);
  if (f.sort && f.sort !== "destacadas") p.set("orden", f.sort);
  if (f.page && f.page > 1) p.set("pagina", String(f.page));
  return p;
}

/** Productos del catálogo que usan o admiten esta tela. */
export function productsWithFabric(db: Db, fabricId: string) {
  return db.products.filter((p) => p.active && (p.fabricId === fabricId || p.compatibleFabricIds.includes(fabricId)));
}

/** Configuradores en los que se puede usar la tela. */
export function configuratorsForFabric(db: Db, fabric: Fabric) {
  return db.configurators.filter((c) => c.active && fabric.applications.includes(c.fabricApplication));
}

/** Combinaciones sugeridas: misma colección o paleta, con textura contrastante. */
export function fabricCombinations(db: Db, fabric: Fabric, limit = 4) {
  const colors = new Set(fabric.variants.map((v) => v.colorId));
  return activeFabrics(db)
    .filter((f) => f.id !== fabric.id)
    .map((f) => {
      let score = 0;
      const reasons: string[] = [];
      if (fabric.collectionId && f.collectionId === fabric.collectionId) {
        score += 3;
        reasons.push("Misma colección");
      }
      const shared = f.variants.filter((v) => colors.has(v.colorId));
      if (shared.length) {
        score += 2;
        reasons.push("Comparte paleta");
      }
      if (f.texture !== fabric.texture) {
        score += 1;
        reasons.push(`Contraste de textura: ${TEXTURE_LABELS[f.texture].toLowerCase()}`);
      }
      if (f.pattern !== "liso" && fabric.pattern === "liso") score += 1;
      return { fabric: f, variant: shared[0] ?? f.variants[0]!, score, reason: reasons.slice(0, 2).join(" · ") };
    })
    .sort((a, b) => b.score - a.score || a.fabric.code.localeCompare(b.fabric.code))
    .slice(0, limit);
}

export { fabricAvailability, fabricVariantAvailability };
