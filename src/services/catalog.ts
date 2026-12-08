/**
 * Consultas del catálogo: categorías, productos, propiedades derivadas,
 * precios de exhibición, facetas y filtros. Funciones puras sobre `Db`.
 */
import type {
  Availability,
  Category,
  ConfiguratorId,
  Db,
  Fabric,
  ItemVisual,
  PatternKind,
  Product,
  ProductVariant,
  TextureKind,
  Transparency,
} from "@/domain";
import { AVAILABILITY, COMMERCE_MODE_LABELS, PATTERN_LABELS, TEXTURE_LABELS, TRANSPARENCY_LABELS, USAGE_LABELS } from "@/data/vocabulary";
import { normalize } from "@/lib/text";
import { productAvailability, productVariantAvailability } from "./inventory";

// ——— Categorías

export const activeCategories = (db: Db) => db.categories.filter((c) => c.active);
export const categoryById = (db: Db, id: string | null | undefined) => db.categories.find((c) => c.id === id);
export const categoryBySlug = (db: Db, slug: string) => db.categories.find((c) => c.slug === slug);
export const topCategories = (db: Db) => activeCategories(db).filter((c) => !c.parentId).sort((a, b) => a.order - b.order);
export const childrenOf = (db: Db, id: string) => activeCategories(db).filter((c) => c.parentId === id).sort((a, b) => a.order - b.order);

export function descendantIds(db: Db, id: string): string[] {
  const out = [id];
  for (const child of db.categories.filter((c) => c.parentId === id)) out.push(...descendantIds(db, child.id));
  return out;
}

export function ancestors(db: Db, id: string): Category[] {
  const chain: Category[] = [];
  let current = categoryById(db, id);
  while (current) {
    chain.unshift(current);
    current = current.parentId ? categoryById(db, current.parentId) : undefined;
  }
  return chain;
}

export const configuratorPath = (db: Db, id: ConfiguratorId) => {
  if (id === "tapiceria") return "/tapiceria/cotizar";
  const schema = db.configurators.find((c) => c.id === id);
  return `/a-medida/${schema?.slug ?? id}`;
};

/** Ruta de una categoría: telas y servicios tienen secciones propias. */
export function categoryHref(db: Db, category: Category): string {
  if (category.configuratorId) return configuratorPath(db, category.configuratorId);
  if (category.kind === "fabrics") {
    if (!category.parentId) return "/telas";
    if (category.fabricFilter?.samplesOnly) return "/telas/muestras";
    return `/telas?categoria=${category.slug}`;
  }
  if (category.kind === "services" && !category.parentId) return "/tapiceria";
  return `/categoria/${category.slug}`;
}

export function breadcrumbs(db: Db, categoryId: string) {
  return ancestors(db, categoryId).map((c) => ({ label: c.name, href: categoryHref(db, c) }));
}

// ——— Productos

export const activeProducts = (db: Db) => db.products.filter((p) => p.active);
export const productById = (db: Db, id: string | undefined) => db.products.find((p) => p.id === id);
export const productBySlug = (db: Db, slug: string) => db.products.find((p) => p.slug === slug);
export const productType = (db: Db, product: Product) => db.productTypes.find((t) => t.id === product.typeId);
export const productFabric = (db: Db, product: Product): Fabric | undefined => (product.fabricId ? db.fabrics.find((f) => f.id === product.fabricId) : undefined);

export function productsInCategory(db: Db, categoryId: string) {
  const ids = new Set(descendantIds(db, categoryId));
  return activeProducts(db).filter((p) => ids.has(p.categoryId) || p.extraCategoryIds.some((c) => ids.has(c)));
}

/** Propiedades técnicas: se heredan de la tela maestra cuando existe. */
export interface ProductFacts {
  materialId?: string;
  materialName?: string;
  composition: string;
  pattern?: PatternKind;
  texture?: TextureKind;
  stainResistant: boolean;
  petFriendly: boolean;
  usage?: Fabric["usage"];
  transparency?: Transparency;
  abrasionCycles?: number;
  weightGsm?: number;
}

const factsCache = new WeakMap<Product, ProductFacts>();
export function productFacts(db: Db, product: Product): ProductFacts {
  const cached = factsCache.get(product);
  if (cached) return cached;
  const fabric = productFabric(db, product);
  const materialId = fabric?.materialId ?? product.materialId;
  const facts: ProductFacts = {
    materialId,
    materialName: db.materials.find((m) => m.id === materialId)?.name,
    composition: fabric?.composition ?? product.composition,
    pattern: fabric?.pattern ?? product.pattern,
    texture: fabric?.texture ?? product.texture,
    stainResistant: fabric?.stainResistant ?? false,
    petFriendly: fabric?.petFriendly ?? false,
    usage: fabric?.usage,
    transparency: fabric?.transparency,
    abrasionCycles: fabric?.abrasionCycles,
    weightGsm: fabric?.weightGsm,
  };
  factsCache.set(product, facts);
  return facts;
}

export const attributeValue = (db: Db, valueId: string | undefined) => {
  if (!valueId) return undefined;
  const attrId = valueId.split(":")[0];
  return db.attributes.find((a) => a.id === attrId)?.values.find((v) => v.id === valueId);
};

export function variantLabel(db: Db, product: Product, variant: ProductVariant) {
  const fabric = productFabric(db, product);
  const color = variant.colorId ? (fabric?.variants.find((v) => v.colorId === variant.colorId)?.name ?? attributeValue(db, variant.colorId)?.label) : undefined;
  const size = attributeValue(db, variant.sizeId)?.label;
  return [color, size].filter(Boolean).join(" · ");
}

/** Datos para el render procedural de un producto/variante. */
export function productVisual(db: Db, product: Product, variant?: ProductVariant): ItemVisual {
  const fabric = productFabric(db, product);
  const v = variant ?? product.variants[0];
  const fv = fabric?.variants.find((x) => x.colorId === v?.colorId) ?? fabric?.variants[0];
  const hex = fv?.hex ?? attributeValue(db, v?.colorId)?.hex ?? "#D9CFC1";
  const facts = productFacts(db, product);
  return { render: productType(db, product)?.render ?? "folded-stack", hex, accentHex: fv?.accentHex, pattern: facts.pattern, texture: facts.texture };
}

export function minPrice(product: Product) {
  const prices = product.variants.map((v) => v.price).filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : product.basePrice;
}

/** Texto de precio según el tipo: fijo, desde, a medida, referencial o cotización. */
export function displayPrice(product: Product) {
  const min = minPrice(product);
  const varies = new Set(product.variants.map((v) => v.price)).size > 1;
  const compareAt = product.variants.find((v) => v.price === min)?.compareAtPrice;
  switch (product.priceMode) {
    case "fixed":
      return { amount: min, prefix: varies ? "Desde" : "", suffix: "", compareAt, note: "" };
    case "calculated":
      return { amount: min, prefix: "Desde", suffix: "", compareAt: undefined, note: "Precio a medida" };
    case "reference":
      return { amount: min, prefix: "Desde", suffix: "", compareAt: undefined, note: "Valor referencial" };
    default:
      return { amount: 0, prefix: "", suffix: "", compareAt: undefined, note: "Requiere cotización" };
  }
}

export { productAvailability, productVariantAvailability };

/** Variante a partir de color/medida elegidos (con respaldo razonable). */
export function findVariant(product: Product, colorId?: string, sizeId?: string) {
  return (
    product.variants.find((v) => (!colorId || v.colorId === colorId) && (!sizeId || v.sizeId === sizeId)) ??
    product.variants.find((v) => !colorId || v.colorId === colorId) ??
    product.variants[0]
  );
}

// ——— Filtros y facetas

export type FacetKey =
  | "color"
  | "medida"
  | "estilo"
  | "confeccion"
  | "material"
  | "composicion"
  | "diseno"
  | "textura"
  | "coleccion"
  | "disponibilidad"
  | "compra"
  | "antimanchas"
  | "mascotas"
  | "uso"
  | "transparencia";

export interface FacetOption {
  value: string;
  label: string;
  count: number;
  hex?: string;
}
export interface Facet {
  key: FacetKey;
  label: string;
  kind: "swatch" | "list" | "toggle";
  options: FacetOption[];
}

export interface ProductFilters {
  values: Partial<Record<FacetKey, string[]>>;
  priceMin?: number;
  priceMax?: number;
  q?: string;
}

const FACET_LABELS: Record<FacetKey, string> = {
  color: "Color",
  medida: "Medida",
  estilo: "Estilo",
  confeccion: "Tipo de confección",
  material: "Material",
  composicion: "Composición",
  diseno: "Diseño",
  textura: "Textura",
  coleccion: "Colección",
  disponibilidad: "Disponibilidad",
  compra: "Tipo de compra",
  antimanchas: "Antimanchas",
  mascotas: "Apto mascotas",
  uso: "Interior / exterior",
  transparencia: "Transparencia",
};
export const FACET_ORDER: FacetKey[] = ["compra", "color", "medida", "material", "composicion", "diseno", "textura", "estilo", "coleccion", "confeccion", "disponibilidad", "transparencia", "uso", "antimanchas", "mascotas"];

const slugOf = (valueId: string) => valueId.split(":")[1] ?? valueId;

/** Valores (slugs) que un producto aporta a cada faceta. */
export function productFacetValues(db: Db, product: Product): Partial<Record<FacetKey, string[]>> {
  const facts = productFacts(db, product);
  const attr = (id: string) => (product.attributes[id] ?? []).map(slugOf);
  const colors = new Set([...attr("color"), ...product.variants.map((v) => v.colorId).filter(Boolean).map((c) => slugOf(c!))]);
  const sizes = new Set([...attr("medida"), ...product.variants.map((v) => v.sizeId).filter(Boolean).map((s) => slugOf(s!))]);
  const availability = new Set(product.variants.map((v) => productVariantAvailability(product, v)));
  return {
    color: [...colors],
    medida: [...sizes],
    estilo: attr("estilo"),
    confeccion: attr("confeccion"),
    material: facts.materialId ? [db.materials.find((m) => m.id === facts.materialId)?.slug ?? facts.materialId] : [],
    composicion: facts.composition ? [normalize(facts.composition).replace(/\s+/g, "-")] : [],
    diseno: facts.pattern ? [facts.pattern] : [],
    textura: facts.texture ? [facts.texture] : [],
    coleccion: product.collectionIds.map((id) => db.collections.find((c) => c.id === id)?.slug ?? id),
    disponibilidad: [...availability],
    compra: [product.commerceMode],
    antimanchas: facts.stainResistant ? ["si"] : [],
    mascotas: facts.petFriendly ? ["si"] : [],
    uso: facts.usage ? [facts.usage] : [],
    transparencia: facts.transparency ? [facts.transparency] : [],
  };
}

function optionLabel(db: Db, key: FacetKey, value: string, products: Product[]): { label: string; hex?: string } {
  switch (key) {
    case "color":
    case "medida":
    case "estilo":
    case "confeccion": {
      const v = attributeValue(db, `${key}:${value}`);
      return { label: v?.label ?? value, hex: v?.hex };
    }
    case "material":
      return { label: db.materials.find((m) => m.slug === value)?.name ?? value };
    case "composicion": {
      const p = products.find((x) => normalize(productFacts(db, x).composition).replace(/\s+/g, "-") === value);
      return { label: p ? productFacts(db, p).composition : value };
    }
    case "diseno":
      return { label: PATTERN_LABELS[value as PatternKind] ?? value };
    case "textura":
      return { label: TEXTURE_LABELS[value as TextureKind] ?? value };
    case "coleccion":
      return { label: db.collections.find((c) => c.slug === value)?.name ?? value };
    case "disponibilidad":
      return { label: AVAILABILITY[value as Availability]?.label ?? value };
    case "compra":
      return { label: COMMERCE_MODE_LABELS[value as Product["commerceMode"]] ?? value };
    case "uso":
      return { label: USAGE_LABELS[value as Fabric["usage"]] ?? value };
    case "transparencia":
      return { label: TRANSPARENCY_LABELS[value as Transparency] ?? value };
    default:
      return { label: "Sí" };
  }
}

const ORDER_HINT: Partial<Record<FacetKey, (db: Db) => string[]>> = {
  color: (db) => db.attributes.find((a) => a.id === "color")?.values.map((v) => slugOf(v.id)) ?? [],
  medida: (db) => db.attributes.find((a) => a.id === "medida")?.values.map((v) => slugOf(v.id)) ?? [],
};

function matches(db: Db, product: Product, filters: ProductFilters, except?: FacetKey) {
  const values = productFacetValues(db, product);
  for (const [key, selected] of Object.entries(filters.values) as Array<[FacetKey, string[] | undefined]>) {
    if (!selected?.length || key === except) continue;
    const own = values[key] ?? [];
    if (!selected.some((s) => own.includes(s))) return false;
  }
  const price = minPrice(product);
  if (filters.priceMin != null && price < filters.priceMin && product.priceMode !== "quote") return false;
  if (filters.priceMax != null && (price > filters.priceMax || product.priceMode === "quote")) return false;
  if (filters.q) {
    const hay = normalize(`${product.name} ${product.shortDescription} ${productFacts(db, product).composition}`);
    if (!normalize(filters.q).split(/\s+/).every((t) => hay.includes(t))) return false;
  }
  return true;
}

export function filterProducts(db: Db, products: Product[], filters: ProductFilters) {
  return products.filter((p) => matches(db, p, filters));
}

/** Facetas con conteos (cada faceta ignora su propia selección para mostrar alternativas). */
export function computeFacets(db: Db, products: Product[], filters: ProductFilters): Facet[] {
  const facets: Facet[] = [];
  for (const key of FACET_ORDER) {
    const counts = new Map<string, number>();
    for (const p of products) {
      if (!matches(db, p, filters, key)) continue;
      for (const v of productFacetValues(db, p)[key] ?? []) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    const selected = filters.values[key] ?? [];
    for (const s of selected) if (!counts.has(s)) counts.set(s, 0);
    if (counts.size === 0) continue;
    // Facetas sin capacidad de discriminar (todas las opciones en todos los productos) no aportan.
    if (counts.size === 1 && !selected.length && [...counts.values()][0] === products.length && key !== "antimanchas" && key !== "mascotas") continue;
    const hint = ORDER_HINT[key]?.(db);
    const options = [...counts.entries()].map(([value, count]) => ({ value, count, ...optionLabel(db, key, value, products) }));
    options.sort((a, b) => (hint ? hint.indexOf(a.value) - hint.indexOf(b.value) : b.count - a.count || a.label.localeCompare(b.label, "es")));
    facets.push({ key, label: FACET_LABELS[key], kind: key === "color" ? "swatch" : key === "antimanchas" || key === "mascotas" ? "toggle" : "list", options });
  }
  return facets;
}

export function priceBounds(products: Product[]) {
  const prices = products.filter((p) => p.priceMode !== "quote").map(minPrice);
  return prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 };
}

export type SortKey = "relevancia" | "precio-asc" | "precio-desc" | "nuevos" | "mas-vendidos" | "nombre";
export const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "relevancia", label: "Recomendados" },
  { value: "mas-vendidos", label: "Más vendidos" },
  { value: "nuevos", label: "Novedades" },
  { value: "precio-asc", label: "Precio: menor a mayor" },
  { value: "precio-desc", label: "Precio: mayor a menor" },
  { value: "nombre", label: "Nombre A–Z" },
];

export function sortProducts(products: Product[], sort: SortKey) {
  const list = [...products];
  const score = (p: Product) => p.salesCount + (p.badges.includes("destacado") ? 400 : 0) + (p.badges.includes("nuevo") ? 150 : 0);
  switch (sort) {
    case "precio-asc":
      return list.sort((a, b) => (a.priceMode === "quote" ? 1 : 0) - (b.priceMode === "quote" ? 1 : 0) || minPrice(a) - minPrice(b));
    case "precio-desc":
      return list.sort((a, b) => minPrice(b) - minPrice(a));
    case "nuevos":
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case "mas-vendidos":
      return list.sort((a, b) => b.salesCount - a.salesCount);
    case "nombre":
      return list.sort((a, b) => a.name.localeCompare(b.name, "es"));
    default:
      return list.sort((a, b) => score(b) - score(a));
  }
}

export function paginate<T>(items: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  return { items: items.slice((current - 1) * size, current * size), page: current, pages, total: items.length };
}

// ——— Serialización de filtros en la URL

const PARAM_KEYS: FacetKey[] = FACET_ORDER;
export function filtersFromParams(params: URLSearchParams): ProductFilters & { sort: SortKey; page: number } {
  const values: ProductFilters["values"] = {};
  for (const key of PARAM_KEYS) {
    const raw = params.get(key);
    if (raw) values[key] = raw.split(",").filter(Boolean);
  }
  const num = (k: string) => {
    const v = params.get(k);
    return v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : undefined;
  };
  return {
    values,
    priceMin: num("min"),
    priceMax: num("max"),
    q: params.get("q") ?? undefined,
    sort: (params.get("orden") as SortKey) || "relevancia",
    page: Math.max(1, num("pagina") ?? 1),
  };
}

export function paramsFromFilters(f: ProductFilters & { sort?: SortKey; page?: number }) {
  const p = new URLSearchParams();
  for (const key of PARAM_KEYS) {
    const v = f.values[key];
    if (v?.length) p.set(key, v.join(","));
  }
  if (f.priceMin != null) p.set("min", String(f.priceMin));
  if (f.priceMax != null) p.set("max", String(f.priceMax));
  if (f.q) p.set("q", f.q);
  if (f.sort && f.sort !== "relevancia") p.set("orden", f.sort);
  if (f.page && f.page > 1) p.set("pagina", String(f.page));
  return p;
}
