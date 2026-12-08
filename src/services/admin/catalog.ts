/**
 * Mutaciones del catálogo desde administración: productos, categorías,
 * atributos, telas, colecciones, configuradores y reglas de precio.
 * Todo se guarda en el store local; la tienda lee el mismo estado, así que
 * los cambios se reflejan de inmediato.
 */
import type {
  Attribute,
  AttributeValue,
  Category,
  Collection,
  ConfiguratorId,
  ConfiguratorSchema,
  Db,
  Fabric,
  PricingRule,
  Product,
} from "@/domain";
import { simulateLatency } from "@/lib/delay";
import { uid } from "@/lib/ids";
import { slugify } from "@/lib/text";
import { entity, getDb, updateDb, upsertEntity } from "@/store/db-store";

export type MutationResult<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = <T>(error: string): MutationResult<T> => ({ ok: false, error });

// ——— Utilidades

/** true si el slug está libre en la colección (ignora el propio id). */
export function isSlugFree(list: Array<{ id: string; slug: string }>, slug: string, selfId?: string) {
  return !list.some((x) => x.slug === slug && x.id !== selfId);
}

/** Slug único a partir de un texto (agrega sufijo numérico si está ocupado). */
export function uniqueSlug(list: Array<{ id: string; slug: string }>, base: string, selfId?: string) {
  const root = slugify(base) || "item";
  let slug = root;
  let n = 2;
  while (!isSlugFree(list, slug, selfId)) slug = `${root}-${n++}`;
  return slug;
}

// ——— Productos

/** Datos editables de un producto (sin id ni campos de sistema). */
export type ProductInput = Omit<Product, "id" | "createdAt" | "salesCount">;

/** Borrador vacío para crear un producto (determinista: sin ids ni fechas). */
export function emptyProductInput(db: Db): ProductInput {
  const type = db.productTypes[0];
  const category = db.categories.find((c) => c.kind === "products" && c.parentId) ?? db.categories[0];
  return {
    slug: "",
    sku: "",
    name: "",
    typeId: type?.id ?? "",
    categoryId: category?.id ?? "",
    extraCategoryIds: [],
    commerceMode: type?.commerceMode ?? "direct",
    priceMode: type?.defaultPriceMode ?? "fixed",
    basePrice: 0,
    shortDescription: "",
    description: "",
    features: [],
    care: [],
    composition: "",
    attributes: {},
    variants: [],
    collectionIds: [],
    roomTypes: [],
    relatedIds: [],
    complementaryIds: [],
    compatibleFabricIds: [],
    leadTime: { min: 2, max: 5 },
    badges: [],
    photos: [],
    active: false,
  };
}

export function toProductInput(p: Product): ProductInput {
  const { id: _id, createdAt: _c, salesCount: _s, ...rest } = p;
  void _id;
  void _c;
  void _s;
  return structuredClone(rest);
}

function checkProduct(db: Db, input: ProductInput, id?: string): string | null {
  if (!input.name.trim()) return "El nombre es obligatorio.";
  if (!input.slug.trim()) return "El slug es obligatorio.";
  if (!isSlugFree(db.products, input.slug, id)) return `El slug "${input.slug}" ya está en uso por otro producto.`;
  if (input.sku && db.products.some((p) => p.sku === input.sku && p.id !== id)) return `El SKU "${input.sku}" ya está en uso.`;
  if (!db.categories.some((c) => c.id === input.categoryId)) return "Selecciona una categoría válida.";
  const skus = input.variants.map((v) => v.sku).filter(Boolean);
  if (new Set(skus).size !== skus.length) return "Hay variantes con el mismo SKU.";
  return null;
}

/** Crea (sin `id`) o actualiza un producto. */
export async function saveProduct(input: ProductInput, id?: string): Promise<MutationResult<Product>> {
  await simulateLatency("fast");
  const db = getDb();
  const error = checkProduct(db, input, id);
  if (error) return fail(error);
  const existing = id ? db.products.find((p) => p.id === id) : undefined;
  if (id && !existing) return fail("El producto ya no existe (¿se restableció la demo?).");
  const productId = existing?.id ?? uid("prd");
  const product: Product = {
    ...structuredClone(input),
    id: productId,
    variants: input.variants.map((v) => ({ ...v, id: v.id || uid("var") })),
    extraCategoryIds: input.extraCategoryIds.filter((c) => c !== input.categoryId),
    relatedIds: input.relatedIds.filter((x) => x !== productId),
    complementaryIds: input.complementaryIds.filter((x) => x !== productId),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    salesCount: existing?.salesCount ?? 0,
  };
  upsertEntity("products", product);
  return { ok: true, value: product };
}

export function setProductActive(id: string, active: boolean) {
  entity("products").patch(id, { active });
}

export function setProductsActive(ids: string[], active: boolean) {
  const set = new Set(ids);
  updateDb((db) => ({ products: db.products.map((p) => (set.has(p.id) ? { ...p, active } : p)) }));
}

/** Duplica un producto como borrador inactivo. */
export function duplicateProduct(id: string): Product | undefined {
  const db = getDb();
  const src = db.products.find((p) => p.id === id);
  if (!src) return undefined;
  const copy: Product = {
    ...structuredClone(src),
    id: uid("prd"),
    name: `${src.name} (copia)`,
    slug: uniqueSlug(db.products, `${src.slug}-copia`),
    sku: src.sku ? `${src.sku}-C` : "",
    variants: src.variants.map((v) => ({ ...v, id: uid("var"), sku: v.sku ? `${v.sku}-C` : "" })),
    salesCount: 0,
    active: false,
    createdAt: new Date().toISOString(),
  };
  upsertEntity("products", copy);
  return copy;
}

/** Elimina un producto y limpia sus referencias (relacionados, ambientes, contenido). */
export function deleteProduct(id: string) {
  updateDb((db) => ({
    products: db.products.filter((p) => p.id !== id).map((p) => (p.relatedIds.includes(id) || p.complementaryIds.includes(id) ? { ...p, relatedIds: p.relatedIds.filter((x) => x !== id), complementaryIds: p.complementaryIds.filter((x) => x !== id) } : p)),
    rooms: db.rooms.map((r) => (r.hotspots.some((h) => h.productId === id) ? { ...r, hotspots: r.hotspots.filter((h) => h.productId !== id) } : r)),
    configurators: db.configurators.map((c) => (c.productId === id ? { ...c, productId: undefined } : c)),
    content: {
      ...db.content,
      blocks: db.content.blocks.map((b) => (b.productIds?.includes(id) ? { ...b, productIds: b.productIds.filter((x) => x !== id) } : b)),
      articles: db.content.articles.map((a) => (a.relatedProductIds.includes(id) ? { ...a, relatedProductIds: a.relatedProductIds.filter((x) => x !== id) } : a)),
    },
  }));
}

// ——— Categorías

export type CategoryInput = Omit<Category, "id" | "order"> & { order?: number };

/** Árbol aplanado (padre antes que hijos) con profundidad. */
export function categoryTree(db: Db): Array<{ category: Category; depth: number; siblings: Category[]; index: number }> {
  const out: Array<{ category: Category; depth: number; siblings: Category[]; index: number }> = [];
  const walk = (parentId: string | null, depth: number) => {
    const siblings = db.categories.filter((c) => (c.parentId ?? null) === parentId).sort((a, b) => a.order - b.order);
    siblings.forEach((category, index) => {
      out.push({ category, depth, siblings, index });
      walk(category.id, depth + 1);
    });
  };
  walk(null, 0);
  return out;
}

/** Ids de una categoría y todos sus descendientes. */
export function categorySubtree(db: Db, id: string): string[] {
  const out = [id];
  for (const c of db.categories.filter((x) => x.parentId === id)) out.push(...categorySubtree(db, c.id));
  return out;
}

export async function saveCategory(input: CategoryInput, id?: string): Promise<MutationResult<Category>> {
  await simulateLatency("fast");
  const db = getDb();
  if (!input.name.trim()) return fail("El nombre es obligatorio.");
  if (!input.slug.trim()) return fail("El slug es obligatorio.");
  if (!isSlugFree(db.categories, input.slug, id)) return fail(`El slug "${input.slug}" ya está en uso por otra categoría.`);
  if (id && input.parentId && categorySubtree(db, id).includes(input.parentId)) return fail("Una categoría no puede quedar dentro de sí misma o de una subcategoría propia.");
  const existing = id ? db.categories.find((c) => c.id === id) : undefined;
  const parentChanged = existing && (existing.parentId ?? null) !== (input.parentId ?? null);
  const siblings = db.categories.filter((c) => (c.parentId ?? null) === (input.parentId ?? null) && c.id !== id);
  const order = existing && !parentChanged ? existing.order : Math.max(-1, ...siblings.map((s) => s.order)) + 1;
  const category: Category = { ...structuredClone(input), id: existing?.id ?? uid("cat"), order } as Category;
  if (!category.configuratorId) delete category.configuratorId;
  upsertEntity("categories", category);
  return { ok: true, value: category };
}

/** Mueve una categoría una posición entre sus hermanas. */
export function moveCategory(id: string, direction: -1 | 1) {
  const db = getDb();
  const cat = db.categories.find((c) => c.id === id);
  if (!cat) return;
  const siblings = db.categories.filter((c) => (c.parentId ?? null) === (cat.parentId ?? null)).sort((a, b) => a.order - b.order);
  const index = siblings.findIndex((c) => c.id === id);
  const target = index + direction;
  if (target < 0 || target >= siblings.length) return;
  const reordered = [...siblings];
  [reordered[index], reordered[target]] = [reordered[target]!, reordered[index]!];
  const orders = new Map(reordered.map((c, i) => [c.id, i]));
  updateDb((d) => ({ categories: d.categories.map((c) => (orders.has(c.id) ? { ...c, order: orders.get(c.id)! } : c)) }));
}

export function setCategoryActive(id: string, active: boolean) {
  entity("categories").patch(id, { active });
}

/** Elimina una categoría sin subcategorías ni productos asociados. */
export function deleteCategory(id: string): MutationResult<true> {
  const db = getDb();
  if (db.categories.some((c) => c.parentId === id)) return fail("Primero mueve o elimina sus subcategorías.");
  const used = db.products.filter((p) => p.categoryId === id).length;
  if (used) return fail(`Hay ${used} producto(s) con esta categoría principal. Reasígnalos antes de eliminarla.`);
  updateDb((d) => ({
    categories: d.categories.filter((c) => c.id !== id),
    products: d.products.map((p) => (p.extraCategoryIds.includes(id) ? { ...p, extraCategoryIds: p.extraCategoryIds.filter((x) => x !== id) } : p)),
    content: { ...d.content, navigation: d.content.navigation.filter((n) => n.categoryId !== id) },
  }));
  return { ok: true, value: true };
}

// ——— Atributos

export function attributeUsage(db: Db, attributeId: string) {
  return db.products.filter((p) => (p.attributes[attributeId]?.length ?? 0) > 0 || p.variants.some((v) => v.colorId?.startsWith(`${attributeId}:`) || v.sizeId?.startsWith(`${attributeId}:`))).length;
}

export function valueUsage(db: Db, valueId: string) {
  const products = db.products.filter((p) => Object.values(p.attributes).some((vals) => vals.includes(valueId)) || p.variants.some((v) => v.colorId === valueId || v.sizeId === valueId)).length;
  const fabrics = db.fabrics.filter((f) => f.variants.some((v) => v.colorId === valueId)).length;
  return products + fabrics;
}

export async function saveAttribute(input: Omit<Attribute, "id" | "values" | "order">, id?: string): Promise<MutationResult<Attribute>> {
  await simulateLatency("fast");
  const db = getDb();
  if (!input.name.trim()) return fail("El nombre es obligatorio.");
  const slug = input.slug.trim() || slugify(input.name);
  if (!isSlugFree(db.attributes, slug, id)) return fail(`El slug "${slug}" ya está en uso.`);
  const existing = id ? db.attributes.find((a) => a.id === id) : undefined;
  // El id de un atributo nuevo es su slug (los valores se identifican como "<atributo>:<valor>").
  const newId = existing?.id ?? (db.attributes.some((a) => a.id === slug) ? `${slug}-${db.attributes.length}` : slug);
  const attribute: Attribute = { ...input, slug, id: newId, values: existing?.values ?? [], order: existing?.order ?? db.attributes.length };
  upsertEntity("attributes", attribute);
  return { ok: true, value: attribute };
}

export function deleteAttribute(id: string): MutationResult<true> {
  const db = getDb();
  const used = attributeUsage(db, id);
  if (used) return fail(`El atributo está en uso en ${used} producto(s).`);
  updateDb((d) => ({ attributes: d.attributes.filter((a) => a.id !== id), productTypes: d.productTypes.map((t) => ({ ...t, attributeIds: t.attributeIds.filter((x) => x !== id) })) }));
  return { ok: true, value: true };
}

export function saveAttributeValue(attributeId: string, input: Omit<AttributeValue, "id" | "attributeId" | "order">, valueId?: string): MutationResult<AttributeValue> {
  const db = getDb();
  const attr = db.attributes.find((a) => a.id === attributeId);
  if (!attr) return fail("El atributo no existe.");
  if (!input.label.trim()) return fail("La etiqueta es obligatoria.");
  const slug = input.slug.trim() || slugify(input.label);
  if (attr.values.some((v) => v.slug === slug && v.id !== valueId)) return fail(`Ya existe un valor con el slug "${slug}".`);
  const existing = valueId ? attr.values.find((v) => v.id === valueId) : undefined;
  // El id se conserva aunque cambie el slug, para no romper referencias.
  const value: AttributeValue = { ...input, slug, id: existing?.id ?? `${attributeId}:${slug}`, attributeId, order: existing?.order ?? attr.values.length };
  if (!value.hex) delete value.hex;
  if (!value.synonyms?.length) delete value.synonyms;
  entity("attributes").update(attributeId, (a) => ({ values: existing ? a.values.map((v) => (v.id === existing.id ? value : v)) : [...a.values, value] }));
  return { ok: true, value };
}

export function deleteAttributeValue(attributeId: string, valueId: string): MutationResult<true> {
  const used = valueUsage(getDb(), valueId);
  if (used) return fail(`El valor está en uso en ${used} producto(s) o tela(s).`);
  entity("attributes").update(attributeId, (a) => ({ values: a.values.filter((v) => v.id !== valueId).map((v, i) => ({ ...v, order: i })) }));
  return { ok: true, value: true };
}

export function moveAttributeValue(attributeId: string, from: number, to: number) {
  entity("attributes").update(attributeId, (a) => {
    const values = [...a.values].sort((x, y) => x.order - y.order);
    if (to < 0 || to >= values.length) return {};
    const [item] = values.splice(from, 1);
    values.splice(to, 0, item!);
    return { values: values.map((v, i) => ({ ...v, order: i })) };
  });
}

// ——— Telas

export type FabricInput = Omit<Fabric, "id" | "createdAt">;

export function emptyFabricInput(db: Db): FabricInput {
  return {
    slug: "",
    code: "",
    name: "",
    materialId: db.materials[0]?.id ?? "",
    composition: "",
    texture: "lino",
    pattern: "liso",
    variants: [],
    rollWidthCm: 140,
    pricePerMeter: 0,
    weightGsm: 200,
    abrasionCycles: 15000,
    transparency: "opaco",
    stainResistant: false,
    petFriendly: false,
    usage: "interior",
    care: [],
    shrinkage: 0.02,
    applications: [],
    sampleAvailable: true,
    restockDays: 15,
    railroadable: false,
    description: "",
    reorderPointM: 10,
    photos: [],
    featured: false,
    active: false,
  };
}

export function toFabricInput(f: Fabric): FabricInput {
  const { id: _id, createdAt: _c, ...rest } = f;
  void _id;
  void _c;
  return structuredClone(rest);
}

export async function saveFabric(input: FabricInput, id?: string): Promise<MutationResult<Fabric>> {
  await simulateLatency("fast");
  const db = getDb();
  if (!input.name.trim()) return fail("El nombre es obligatorio.");
  if (!input.code.trim()) return fail("El código es obligatorio.");
  if (!isSlugFree(db.fabrics, input.slug, id)) return fail(`El slug "${input.slug}" ya está en uso por otra tela.`);
  if (db.fabrics.some((f) => f.code.toLowerCase() === input.code.trim().toLowerCase() && f.id !== id)) return fail(`El código "${input.code}" ya está en uso.`);
  const existing = id ? db.fabrics.find((f) => f.id === id) : undefined;
  if (id && !existing) return fail("La tela ya no existe (¿se restableció la demo?).");
  const fabricId = existing?.id ?? uid("fab");
  const fabric: Fabric = {
    ...structuredClone(input),
    code: input.code.trim(),
    id: fabricId,
    variants: input.variants.map((v) => ({ ...v, id: v.id || uid("fv"), fabricId })),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  if (!fabric.collectionId) delete fabric.collectionId;
  if (!fabric.patternRepeat || (!fabric.patternRepeat.verticalCm && !fabric.patternRepeat.horizontalCm)) delete fabric.patternRepeat;
  upsertEntity("fabrics", fabric);
  return { ok: true, value: fabric };
}

export function setFabricActive(id: string, active: boolean) {
  entity("fabrics").patch(id, { active });
}

/** Referencias que impiden eliminar una tela (rollos, reservas, productos). */
export function fabricReferences(db: Db, id: string) {
  return {
    rolls: db.fabricRolls.filter((r) => r.fabricId === id).length,
    reservations: db.reservations.filter((r) => r.fabricId === id).length,
    products: db.products.filter((p) => p.fabricId === id).length,
  };
}

export function deleteFabric(id: string): MutationResult<true> {
  const refs = fabricReferences(getDb(), id);
  if (refs.rolls || refs.reservations || refs.products)
    return fail(`La tela tiene ${refs.rolls} rollo(s), ${refs.reservations} reserva(s) y ${refs.products} producto(s) asociados. Desactívala en lugar de eliminarla.`);
  updateDb((d) => ({
    fabrics: d.fabrics.filter((f) => f.id !== id),
    products: d.products.map((p) => (p.compatibleFabricIds.includes(id) ? { ...p, compatibleFabricIds: p.compatibleFabricIds.filter((x) => x !== id) } : p)),
  }));
  return { ok: true, value: true };
}

// ——— Colecciones

export type CollectionInput = Omit<Collection, "id">;

export async function saveCollection(input: CollectionInput, productIds: string[] | null, id?: string): Promise<MutationResult<Collection>> {
  await simulateLatency("fast");
  const db = getDb();
  if (!input.name.trim()) return fail("El nombre es obligatorio.");
  if (!input.slug.trim()) return fail("El slug es obligatorio.");
  if (!isSlugFree(db.collections, input.slug, id)) return fail(`El slug "${input.slug}" ya está en uso por otra colección.`);
  const existing = id ? db.collections.find((c) => c.id === id) : undefined;
  const collection: Collection = { ...structuredClone(input), id: existing?.id ?? uid("col") };
  if (!collection.roomId) delete collection.roomId;
  if (!collection.season) delete collection.season;
  upsertEntity("collections", collection);
  if (productIds) setCollectionProducts(collection.id, productIds);
  return { ok: true, value: collection };
}

/** Asigna exactamente estos productos a la colección (Product.collectionIds). */
export function setCollectionProducts(collectionId: string, productIds: string[]) {
  const set = new Set(productIds);
  updateDb((db) => ({
    products: db.products.map((p) => {
      const has = p.collectionIds.includes(collectionId);
      if (set.has(p.id) === has) return p;
      return { ...p, collectionIds: has ? p.collectionIds.filter((c) => c !== collectionId) : [...p.collectionIds, collectionId] };
    }),
  }));
}

export function deleteCollection(id: string) {
  updateDb((db) => ({
    collections: db.collections.filter((c) => c.id !== id),
    products: db.products.map((p) => (p.collectionIds.includes(id) ? { ...p, collectionIds: p.collectionIds.filter((c) => c !== id) } : p)),
    fabrics: db.fabrics.map((f) => (f.collectionId === id ? { ...f, collectionId: undefined } : f)),
    rooms: db.rooms.map((r) => (r.collectionId === id ? { ...r, collectionId: undefined } : r)),
  }));
}

export function moveCollection(id: string, direction: -1 | 1) {
  const list = [...getDb().collections].sort((a, b) => a.order - b.order);
  const i = list.findIndex((c) => c.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j]!, list[i]!];
  const orders = new Map(list.map((c, k) => [c.id, k]));
  updateDb((db) => ({ collections: db.collections.map((c) => ({ ...c, order: orders.get(c.id) ?? c.order })) }));
}

// ——— Configuradores

/**
 * Guarda el esquema editado. Sólo se editan valores (etiquetas, límites,
 * opciones activas, pasos visibles); la estructura y los ids se conservan.
 */
export async function saveConfigurator(schema: ConfiguratorSchema): Promise<MutationResult<ConfiguratorSchema>> {
  await simulateLatency("fast");
  const db = getDb();
  const existing = db.configurators.find((c) => c.id === schema.id);
  if (!existing) return fail("El configurador no existe.");
  if (!schema.name.trim()) return fail("El nombre es obligatorio.");
  for (const step of schema.steps)
    for (const f of step.fields) {
      if (f.min != null && f.max != null && f.min > f.max) return fail(`"${f.label}": el mínimo no puede ser mayor que el máximo.`);
      if (typeof f.default === "number" && ((f.min != null && f.default < f.min) || (f.max != null && f.default > f.max))) return fail(`"${f.label}": el valor por defecto debe estar entre el mínimo y el máximo.`);
      if (f.options && f.options.length && f.options.every((o) => o.disabled) && f.required) return fail(`"${f.label}": un campo obligatorio necesita al menos una opción activa.`);
    }
  const next: ConfiguratorSchema = { ...structuredClone(schema), version: existing.version + 1, updatedAt: new Date().toISOString() };
  updateDb((d) => ({ configurators: d.configurators.map((c) => (c.id === schema.id ? next : c)) }));
  return { ok: true, value: next };
}

export function setConfiguratorActive(id: ConfiguratorId, active: boolean) {
  entity("configurators").patch(id, { active });
}

// ——— Reglas de precio

/** Guarda los valores de las reglas de un configurador (o "global"). */
export async function savePricingRules(id: ConfiguratorId | "global", rules: PricingRule[]): Promise<MutationResult<true>> {
  await simulateLatency("fast");
  if (rules.some((r) => !Number.isFinite(r.value))) return fail("Todos los parámetros deben ser números válidos.");
  if (rules.some((r) => r.value < 0)) return fail("Los parámetros no pueden ser negativos.");
  updateDb((db) => ({
    pricing: db.pricing.map((s) => (s.id === id ? { ...s, rules: s.rules.map((r) => ({ ...r, value: rules.find((x) => x.key === r.key)?.value ?? r.value })), updatedAt: new Date().toISOString() } : s)),
    // IVA y abono también viven en Settings: se mantienen sincronizados.
    ...(id === "global"
      ? {
          settings: {
            ...db.settings,
            taxRate: (rules.find((r) => r.key === "taxRate")?.value ?? db.settings.taxRate * 100) / 100,
            payments: { ...db.settings.payments, depositPct: (rules.find((r) => r.key === "depositPct")?.value ?? db.settings.payments.depositPct * 100) / 100 },
          },
        }
      : {}),
  }));
  return { ok: true, value: true };
}
