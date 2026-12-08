/** Compra por ambiente: acción disponible para cada hotspot y resumen del look. */
import type { Db, Product, ProductVariant, Room } from "@/domain";
import { configuratorPath, productVariantAvailability } from "@/services/catalog";
import { roomProducts, type RoomSpot } from "@/services/rooms";

export type SpotAction =
  | { kind: "cart"; product: Product; variant: ProductVariant; price: number }
  | { kind: "configure"; href: string; label: string }
  | { kind: "quote"; href: string; label: string }
  | { kind: "view"; href: string; label: string; reason?: string };

/** Qué se puede hacer con el producto de un hotspot: agregar al carro, configurar o cotizar. */
export function spotAction(db: Db, spot: RoomSpot): SpotAction {
  const p = spot.product;
  if (!p) return { kind: "view", href: spot.href, label: "Ver tela" };
  const fabricQs = spot.fabric ? `&tela=${spot.fabric.id}${spot.hotspot.fabricVariantId ? `&variante=${spot.hotspot.fabricVariantId}` : ""}` : "";
  if (p.commerceMode === "direct") {
    const variant = spot.variant ?? (p.variants.length === 1 ? p.variants[0] : undefined);
    if (!variant) return { kind: "view", href: spot.href, label: "Elegir opciones", reason: "Elige color o medida en la ficha del producto." };
    if (productVariantAvailability(p, variant) === "out_of_stock") return { kind: "view", href: spot.href, label: "Ver producto", reason: "Sin stock en este color." };
    return { kind: "cart", product: p, variant, price: variant.price };
  }
  if (p.configuratorId) {
    const href = `${configuratorPath(db, p.configuratorId)}?producto=${p.id}${fabricQs}`;
    if (p.commerceMode === "service" || p.priceMode === "quote" || p.configuratorId === "tapiceria") return { kind: "quote", href, label: "Cotizar" };
    return { kind: "configure", href, label: "Configurar" };
  }
  if (p.commerceMode === "service" || p.priceMode === "quote") return { kind: "quote", href: "/tapiceria/cotizar", label: "Cotizar" };
  return { kind: "view", href: spot.href, label: "Ver producto" };
}

export interface LookLine {
  spot: RoomSpot;
  action: SpotAction;
}

/** Productos del look con su acción y subtotal de lo que se puede comprar directo. */
export function roomLook(db: Db, room: Room) {
  const lines: LookLine[] = roomProducts(db, room).map((spot) => ({ spot, action: spotAction(db, spot) }));
  const buyable = lines.filter((l) => l.action.kind === "cart");
  const subtotal = buyable.reduce((s, l) => s + (l.action.kind === "cart" ? l.action.price : 0), 0);
  return { lines, buyable, subtotal, others: lines.length - buyable.length };
}
