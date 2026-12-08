/**
 * Lógica de presentación del catálogo de telas (funciones puras sobre `Db`).
 * Complementa src/services/fabrics.ts sin modificar sus firmas.
 */
import type { Availability, Category, Db, Fabric, FabricVariant, ProductRender, Transparency } from "@/domain";
import type { Tone } from "@/data/vocabulary";
import { TRANSPARENCY_LABELS, USAGE_LABELS } from "@/data/vocabulary";
import { formatCLP, formatNumber } from "@/lib/format";
import { categoryBySlug } from "@/services/catalog";
import { activeFabrics, applicationName, fabricVariantAvailability, matchesFabricFilter, materialOf } from "@/services/fabrics";
import { variantStock } from "@/services/inventory";

/** Mínimo y paso de venta por metro (mismas reglas que `addFabricMeters`). */
export const METER_MIN = 0.5;
export const METER_STEP = 0.1;

/** Subcategoría de Telas activa (viene del menú como `?categoria=slug`). */
export function fabricCategory(db: Db, slug: string | undefined): Category | undefined {
  if (!slug) return undefined;
  const c = categoryBySlug(db, slug);
  return c && c.kind === "fabrics" && c.active ? c : undefined;
}

/** Telas activas que pertenecen a la subcategoría (o todas). */
export function fabricCatalogBase(db: Db, categorySlug?: string) {
  const category = fabricCategory(db, categorySlug);
  return { category, fabrics: activeFabrics(db).filter((f) => matchesFabricFilter(f, category?.fabricFilter)) };
}

export function priceRange(fabrics: Fabric[]) {
  if (!fabrics.length) return { min: 0, max: 0 };
  const prices = fabrics.map((f) => f.pricePerMeter);
  return { min: Math.floor(Math.min(...prices) / 1000) * 1000, max: Math.ceil(Math.max(...prices) / 1000) * 1000 };
}

export interface VariantStatus {
  availability: Availability;
  label: string;
  tone: Tone;
  detail: string;
  /** Metros disponibles (stock físico menos reservas). */
  availableM: number;
  /** Se puede comprar por metro. */
  canBuy: boolean;
  /** Máximo de metros para comprar ahora. */
  maxMeters: number;
}

/** Disponibilidad comercial de un color: en stock, bajo stock o reposición en N días. */
export function variantStatus(db: Db, fabric: Fabric, variant: FabricVariant): VariantStatus {
  const availability = fabricVariantAvailability(db, fabric, variant);
  const { available } = variantStock(db, variant.id);
  const floor = Math.floor(available * 10) / 10;
  switch (availability) {
    case "in_stock":
      return { availability, label: "En stock", tone: "success", detail: `${formatNumber(available)} m disponibles`, availableM: available, canBuy: floor >= METER_MIN, maxMeters: floor };
    case "low_stock":
      return { availability, label: "Bajo stock", tone: "warning", detail: `Quedan ${formatNumber(available)} m · reposición en ${fabric.restockDays} días`, availableM: available, canBuy: floor >= METER_MIN, maxMeters: floor };
    case "made_to_order":
      return { availability, label: "A pedido", tone: "info", detail: `Se encarga al proveedor · ${fabric.restockDays} días`, availableM: available, canBuy: true, maxMeters: 100 };
    case "on_request":
      return { availability, label: "Sujeto a evaluación", tone: "neutral", detail: "Consúltanos por disponibilidad", availableM: available, canBuy: false, maxMeters: 0 };
    default:
      return { availability, label: "Sin stock", tone: "danger", detail: `Reposición en ${fabric.restockDays} días`, availableM: 0, canBuy: false, maxMeters: 0 };
  }
}

/** Vistas de la galería: muestra plana, rollo y la tela aplicada según sus usos. */
export interface FabricView {
  id: string;
  label: string;
  render: ProductRender | "swatch";
}
export function fabricViews(fabric: Fabric): FabricView[] {
  const a = fabric.applications;
  const views: FabricView[] = [
    { id: "muestra", label: "Muestra", render: "swatch" },
    { id: "rollo", label: "Rollo", render: "fabric-bolt" },
  ];
  if (a.includes("cortinas") || a.includes("visillos")) {
    const sheer = fabric.transparency === "translucido";
    views.push({ id: "cortina", label: sheer ? "Como visillo" : "Como cortina", render: sheer ? "sheer" : "curtain" });
  }
  if (a.includes("tapiceria") || a.includes("fundas")) views.push({ id: "tapizada", label: "Tapizada", render: "sofa" });
  else if (a.includes("cojines")) views.push({ id: "cojin", label: "En cojín", render: "cushion" });
  if (a.includes("manteles")) views.push({ id: "mantel", label: "En mantel", render: "tablecloth" });
  if (a.includes("sabanas")) views.push({ id: "cama", label: "En la cama", render: "bed-set" });
  return views.slice(0, 4);
}

/** Lectura orientativa de los ciclos Martindale (resistencia a la abrasión). */
export function martindaleLevel(cycles: number) {
  if (cycles >= 40000) return { label: "Uso intensivo y comercial", short: "Muy alta" };
  if (cycles >= 25000) return { label: "Uso doméstico intensivo", short: "Alta" };
  if (cycles >= 15000) return { label: "Uso doméstico general", short: "Media" };
  if (cycles >= 10000) return { label: "Uso ocasional", short: "Moderada" };
  return { label: "Uso decorativo (cortinas, visillos, ropa de cama)", short: "Decorativa" };
}

export const TRANSPARENCY_HELP: Record<Transparency, string> = {
  translucido: "Deja pasar mucha luz; ideal para visillos y luz difusa.",
  semitransparente: "Filtra la luz con suavidad y da privacidad de día.",
  opaco: "Bloquea la vista y gran parte de la luz.",
  blackout: "Bloquea prácticamente toda la luz; ideal para dormitorios.",
};

export interface SpecRow {
  id: string;
  label: string;
  value: string;
  help?: string;
}

/** Ficha técnica con explicaciones breves. */
export function fabricSpecRows(db: Db, fabric: Fabric): SpecRow[] {
  const level = martindaleLevel(fabric.abrasionCycles);
  const repeat = fabric.patternRepeat;
  return [
    { id: "composicion", label: "Composición", value: fabric.composition, help: materialOf(db, fabric)?.description },
    { id: "ancho", label: "Ancho de rollo", value: `${fabric.rollWidthCm} cm`, help: fabric.railroadable ? "Rollo ancho: permite confeccionar sin costuras verticales (tela girada)." : "Define cuántos paños o uniones se necesitan al confeccionar." },
    { id: "gramaje", label: "Gramaje", value: `${fabric.weightGsm} g/m²`, help: "Peso por metro cuadrado: a mayor gramaje, más cuerpo y caída." },
    { id: "martindale", label: "Resistencia (Martindale)", value: `${formatNumber(fabric.abrasionCycles)} ciclos`, help: `${level.label}. Mide cuántos roces soporta antes de desgastarse.` },
    { id: "transparencia", label: "Transparencia", value: TRANSPARENCY_LABELS[fabric.transparency], help: TRANSPARENCY_HELP[fabric.transparency] },
    { id: "encogimiento", label: "Encogimiento estimado", value: `${formatNumber(fabric.shrinkage * 100)} %`, help: "Lo consideramos al calcular la tela de tus confecciones." },
    {
      id: "repeticion",
      label: "Repetición del diseño",
      value: repeat && (repeat.verticalCm || repeat.horizontalCm) ? `${repeat.verticalCm} × ${repeat.horizontalCm} cm` : "Sin repetición",
      help: repeat && (repeat.verticalCm || repeat.horizontalCm) ? "Vertical × horizontal. Al calzar el diseño se consume algo más de tela." : "Tela lisa o de trama continua.",
    },
    { id: "uso", label: "Uso", value: USAGE_LABELS[fabric.usage], help: fabric.usage === "interior" ? "Para ambientes interiores, sin exposición directa a la intemperie." : "Apta para terrazas y espacios abiertos." },
    { id: "aplicaciones", label: "Aplicaciones", value: fabric.applications.map((a) => applicationName(db, a)).join(", ") },
    { id: "antimanchas", label: "Antimanchas", value: fabric.stainResistant ? "Sí" : "No", help: fabric.stainResistant ? "Acabado de fácil limpieza: actúa rápido ante derrames." : undefined },
    { id: "mascotas", label: "Apta para mascotas", value: fabric.petFriendly ? "Sí" : "No", help: fabric.petFriendly ? "Trama cerrada donde las uñas se enganchan menos." : undefined },
  ];
}

// ——— Comparador

export interface CompareRow {
  id: string;
  label: string;
  values: string[];
  /** true si las telas comparadas tienen valores distintos. */
  differs: boolean;
  /** Índices de las telas con el valor destacado (mejor precio, mayor resistencia…). */
  best: number[];
}

const indicesOf = (nums: number[], target: number) => nums.flatMap((n, i) => (n === target ? [i] : []));

export function compareRows(db: Db, fabrics: Fabric[]): CompareRow[] {
  const rows: Array<Omit<CompareRow, "differs"> & { differs?: boolean }> = [];
  const price = fabrics.map((f) => f.pricePerMeter);
  const abrasion = fabrics.map((f) => f.abrasionCycles);
  const multiple = fabrics.length > 1;
  rows.push({ id: "precio", label: "Precio por metro", values: price.map(formatCLP), best: multiple ? indicesOf(price, Math.min(...price)) : [] });
  rows.push({ id: "composicion", label: "Composición", values: fabrics.map((f) => f.composition), best: [] });
  rows.push({ id: "martindale", label: "Resistencia (Martindale)", values: fabrics.map((f) => `${formatNumber(f.abrasionCycles)} ciclos · ${martindaleLevel(f.abrasionCycles).short}`), best: multiple ? indicesOf(abrasion, Math.max(...abrasion)) : [] });
  rows.push({ id: "gramaje", label: "Gramaje", values: fabrics.map((f) => `${f.weightGsm} g/m²`), best: [] });
  rows.push({ id: "transparencia", label: "Transparencia", values: fabrics.map((f) => TRANSPARENCY_LABELS[f.transparency]), best: [] });
  rows.push({ id: "ancho", label: "Ancho de rollo", values: fabrics.map((f) => `${f.rollWidthCm} cm`), best: [] });
  rows.push({ id: "antimanchas", label: "Antimanchas", values: fabrics.map((f) => (f.stainResistant ? "Sí" : "No")), best: [] });
  rows.push({ id: "mascotas", label: "Apta para mascotas", values: fabrics.map((f) => (f.petFriendly ? "Sí" : "No")), best: [] });
  rows.push({ id: "uso", label: "Uso", values: fabrics.map((f) => USAGE_LABELS[f.usage]), best: [] });
  rows.push({ id: "aplicaciones", label: "Aplicaciones", values: fabrics.map((f) => f.applications.map((a) => applicationName(db, a)).join(", ")), best: [] });
  rows.push({ id: "colores", label: "Colores disponibles", values: fabrics.map((f) => String(f.variants.length)), best: [] });
  return rows.map((r) => ({ ...r, differs: multiple && new Set(r.values).size > 1 }));
}
