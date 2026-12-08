/** Ambientes (compra por ambiente): hotspots resueltos contra el catálogo. */
import type { Db, Fabric, Product, ProductVariant, Room, RoomHotspot } from "@/domain";
import type { FabricLook } from "@/components/art/fabric-fill";
import { SCENE_SLOTS } from "@/data/scene-layouts";
import { displayPrice, productById, productVisual } from "./catalog";
import { fabricById } from "./fabrics";

export const activeRooms = (db: Db) => db.rooms.filter((r) => r.active).sort((a, b) => a.order - b.order);
export const roomBySlug = (db: Db, slug: string) => db.rooms.find((r) => r.slug === slug && r.active);
export const roomById = (db: Db, id: string | undefined) => db.rooms.find((r) => r.id === id);

export interface RoomSpot {
  hotspot: RoomHotspot;
  label: string;
  product?: Product;
  variant?: ProductVariant;
  fabric?: Fabric;
  look: FabricLook;
  href: string;
  price?: ReturnType<typeof displayPrice>;
}

export function roomSpots(db: Db, room: Room): RoomSpot[] {
  const spots: RoomSpot[] = [];
  for (const h of room.hotspots) {
    const product = productById(db, h.productId);
    const variant = product?.variants.find((v) => v.id === h.variantId);
    const fabric = fabricById(db, h.fabricId);
    const fabricVariant = fabric?.variants.find((v) => v.id === h.fabricVariantId);
    let look: FabricLook = product ? productVisual(db, product, variant) : { hex: "#D9CFC1" };
    if (fabric && (fabricVariant || !product)) {
      const fv = fabricVariant ?? fabric.variants[0]!;
      look = { hex: fv.hex, accentHex: fv.accentHex, pattern: fabric.pattern, texture: fabric.texture };
    }
    const label = h.label ?? SCENE_SLOTS[room.layout][h.slot]?.label ?? product?.name ?? fabric?.name ?? "Elemento";
    const href = product ? `/producto/${product.slug}${variant ? `?variante=${variant.id}` : ""}` : fabric ? `/telas/${fabric.slug}` : "/";
    spots.push({ hotspot: h, label, product, variant, fabric, look, href, price: product ? displayPrice(product) : undefined });
  }
  return spots;
}

/** Colores/telas de cada elemento de la escena (slot → apariencia). */
export function roomLooks(db: Db, room: Room): Record<string, FabricLook> {
  const looks: Record<string, FabricLook> = {};
  for (const [slot, hex] of Object.entries(room.decor)) looks[slot] = { hex };
  for (const s of roomSpots(db, room)) looks[s.hotspot.slot] = s.look;
  return looks;
}

/** Productos únicos del ambiente (para "comprar el look"). */
export function roomProducts(db: Db, room: Room) {
  const seen = new Set<string>();
  return roomSpots(db, room).filter((s) => s.product && !seen.has(s.product.id) && seen.add(s.product.id));
}
