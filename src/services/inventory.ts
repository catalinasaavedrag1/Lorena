/** Inventario: productos por unidades, telas por metros (rollos, remanentes y reservas). */
import type { Availability, Db, Fabric, FabricVariant, Product, ProductVariant } from "@/domain";

const stockCache = new WeakMap<Db, Map<string, { total: number; reserved: number; rolls: number; remnants: number }>>();

function fabricStockIndex(db: Db) {
  let index = stockCache.get(db);
  if (index) return index;
  index = new Map();
  for (const roll of db.fabricRolls) {
    const e = index.get(roll.variantId) ?? { total: 0, reserved: 0, rolls: 0, remnants: 0 };
    e.total += roll.remainingM;
    if (roll.isRemnant) e.remnants += 1;
    else e.rolls += 1;
    index.set(roll.variantId, e);
  }
  for (const r of db.reservations) {
    const e = index.get(r.variantId) ?? { total: 0, reserved: 0, rolls: 0, remnants: 0 };
    e.reserved += r.meters;
    index.set(r.variantId, e);
  }
  stockCache.set(db, index);
  return index;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Metros físicos, reservados y disponibles de una variante de tela. */
export function variantStock(db: Db, variantId: string) {
  const e = fabricStockIndex(db).get(variantId);
  const total = round1(e?.total ?? 0);
  const reserved = round1(e?.reserved ?? 0);
  return { total, reserved, available: round1(Math.max(0, total - reserved)), rolls: e?.rolls ?? 0, remnants: e?.remnants ?? 0 };
}

export function fabricStock(db: Db, fabric: Fabric) {
  return fabric.variants.reduce(
    (acc, v) => {
      const s = variantStock(db, v.id);
      return { total: round1(acc.total + s.total), reserved: round1(acc.reserved + s.reserved), available: round1(acc.available + s.available) };
    },
    { total: 0, reserved: 0, available: 0 },
  );
}

/** Disponibilidad efectiva de una variante de tela según inventario. */
export function fabricVariantAvailability(db: Db, fabric: Fabric, variant: FabricVariant): Availability {
  if (variant.availability === "on_request" || variant.availability === "made_to_order") return variant.availability;
  const { available } = variantStock(db, variant.id);
  if (available <= 0) return "out_of_stock";
  if (available < fabric.reorderPointM) return "low_stock";
  return "in_stock";
}

export function fabricAvailability(db: Db, fabric: Fabric): Availability {
  const states = fabric.variants.map((v) => fabricVariantAvailability(db, fabric, v));
  if (states.includes("in_stock")) return "in_stock";
  if (states.includes("low_stock")) return "low_stock";
  if (states.includes("on_request")) return "on_request";
  return "out_of_stock";
}

export function productVariantAvailability(product: Product, variant: ProductVariant): Availability {
  if (product.commerceMode === "service") return "on_request";
  if (product.commerceMode === "made_to_measure" || variant.madeToOrder) return "made_to_order";
  if (variant.stock <= 0) return "out_of_stock";
  if (variant.stock <= variant.reorderPoint) return "low_stock";
  return "in_stock";
}

export function productAvailability(product: Product): Availability {
  // Servicios y confecciones sin variantes no dependen de stock.
  if (!product.variants.length && product.commerceMode === "service") return "on_request";
  if (!product.variants.length && product.commerceMode === "made_to_measure") return "made_to_order";
  const states = product.variants.map((v) => productVariantAvailability(product, v));
  for (const s of ["in_stock", "low_stock", "made_to_order", "on_request"] as const) if (states.includes(s)) return s;
  return "out_of_stock";
}

export interface StockAlert {
  kind: "fabric" | "product";
  id: string;
  variantId: string;
  name: string;
  variantName: string;
  available: number;
  threshold: number;
  unit: "m" | "un";
  severity: "agotado" | "bajo";
}

export function stockAlerts(db: Db): StockAlert[] {
  const alerts: StockAlert[] = [];
  for (const f of db.fabrics) {
    if (!f.active) continue;
    for (const v of f.variants) {
      if (v.availability === "on_request") continue;
      const s = variantStock(db, v.id);
      if (s.available < f.reorderPointM) alerts.push({ kind: "fabric", id: f.id, variantId: v.id, name: f.name, variantName: v.name, available: s.available, threshold: f.reorderPointM, unit: "m", severity: s.available <= 0 ? "agotado" : "bajo" });
    }
  }
  for (const p of db.products) {
    if (!p.active || p.commerceMode !== "direct") continue;
    for (const v of p.variants) {
      if (v.madeToOrder || v.stock > v.reorderPoint) continue;
      alerts.push({ kind: "product", id: p.id, variantId: v.id, name: p.name, variantName: v.sku, available: v.stock, threshold: v.reorderPoint, unit: "un", severity: v.stock <= 0 ? "agotado" : "bajo" });
    }
  }
  return alerts.sort((a, b) => (a.severity === b.severity ? a.available / a.threshold - b.available / b.threshold : a.severity === "agotado" ? -1 : 1));
}
