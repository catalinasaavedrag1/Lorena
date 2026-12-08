/** Consultas de colecciones (funciones puras sobre `Db`). */
import type { Db } from "@/domain";
import { activeProducts, ancestors } from "@/services/catalog";
import { activeFabrics } from "@/services/fabrics";

export const activeCollections = (db: Db) => db.collections.filter((c) => c.active).sort((a, b) => a.order - b.order);
export const collectionBySlug = (db: Db, slug: string) => db.collections.find((c) => c.slug === slug && c.active);

export const collectionProducts = (db: Db, collectionId: string) => activeProducts(db).filter((p) => p.collectionIds.includes(collectionId));
export const collectionFabrics = (db: Db, collectionId: string) => activeFabrics(db).filter((f) => f.collectionId === collectionId);

/** Categorías principales presentes en la colección (para filtros simples). */
export function collectionCategories(db: Db, collectionId: string) {
  const counts = new Map<string, { id: string; name: string; count: number; order: number }>();
  for (const p of collectionProducts(db, collectionId)) {
    const top = ancestors(db, p.categoryId)[0];
    if (!top) continue;
    const e = counts.get(top.id) ?? { id: top.id, name: top.name, count: 0, order: top.order };
    e.count++;
    counts.set(top.id, e);
  }
  return [...counts.values()].sort((a, b) => a.order - b.order);
}

export const topCategoryId = (db: Db, categoryId: string) => ancestors(db, categoryId)[0]?.id;

/** Nombre del color del catálogo más cercano a un hex de la paleta (si coincide exacto). */
export function paletteName(db: Db, hex: string) {
  return db.attributes.find((a) => a.id === "color")?.values.find((v) => v.hex?.toLowerCase() === hex.toLowerCase())?.label;
}
