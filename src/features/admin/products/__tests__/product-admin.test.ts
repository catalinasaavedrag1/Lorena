/**
 * Productos desde administración: crear y editar con el servicio, validar con
 * el esquema del formulario y verificar que el catálogo de la tienda lo refleja.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { deleteProduct, duplicateProduct, emptyProductInput, saveProduct, setProductActive, toProductInput, type ProductInput } from "@/services/admin/catalog";
import { activeProducts, productBySlug, productsInCategory } from "@/services/catalog";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { formToInput, inputToForm, productSchema } from "../product-schema";

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  useDbStore.setState({ hydrated: true });
});

/** Borrador válido de producto de venta directa en una subcategoría con productos. */
function draft(): ProductInput {
  const db = getDb();
  const base = emptyProductInput(db);
  const type = db.productTypes.find((t) => t.commerceMode === "direct") ?? db.productTypes[0]!;
  const category = db.categories.find((c) => c.kind === "products" && c.parentId && c.active)!;
  return {
    ...base,
    name: "Plaid de lino demo",
    slug: "plaid-de-lino-demo",
    sku: "TEST-PLAID-01",
    typeId: type.id,
    categoryId: category.id,
    commerceMode: "direct",
    priceMode: "fixed",
    basePrice: 39990,
    shortDescription: "Plaid liviano de lino lavado.",
    description: "Producto creado en una prueba automatizada.",
    variants: [{ id: "", sku: "TEST-PLAID-01-NAT", price: 39990, stock: 12, reorderPoint: 3 }],
    active: true,
  };
}

describe("crear y editar productos", () => {
  it("crea un producto activo que aparece en el catálogo y en su categoría", async () => {
    const before = activeProducts(getDb()).length;
    const input = draft();
    const res = await saveProduct(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const created = res.value;
    expect(created.id).toMatch(/^prd/);
    expect(created.variants[0]!.id).not.toBe("");
    expect(created.createdAt).toBeTruthy();

    const db = getDb();
    expect(activeProducts(db)).toHaveLength(before + 1);
    expect(productBySlug(db, "plaid-de-lino-demo")?.id).toBe(created.id);
    expect(productsInCategory(db, input.categoryId).map((p) => p.id)).toContain(created.id);
    // También dentro de la categoría padre (el listado incluye descendientes).
    const parentId = db.categories.find((c) => c.id === input.categoryId)!.parentId!;
    expect(productsInCategory(db, parentId).map((p) => p.id)).toContain(created.id);
  });

  it("edita nombre y precio, y al ocultarlo deja de aparecer en la tienda", async () => {
    const res = await saveProduct(draft());
    if (!res.ok) throw new Error(res.error);
    const id = res.value.id;

    const edited = await saveProduct({ ...toProductInput(res.value), name: "Plaid de lino lavado", basePrice: 34990 }, id);
    expect(edited.ok).toBe(true);
    const p = getDb().products.find((x) => x.id === id)!;
    expect(p.name).toBe("Plaid de lino lavado");
    expect(p.basePrice).toBe(34990);
    expect(p.createdAt).toBe(res.value.createdAt);
    expect(getDb().products.filter((x) => x.id === id)).toHaveLength(1);

    setProductActive(id, false);
    expect(productsInCategory(getDb(), p.categoryId).some((x) => x.id === id)).toBe(false);
    expect(activeProducts(getDb()).some((x) => x.id === id)).toBe(false);
  });

  it("rechaza slugs y SKU duplicados", async () => {
    const existing = getDb().products[0]!;
    const dupSlug = await saveProduct({ ...draft(), slug: existing.slug });
    expect(dupSlug).toMatchObject({ ok: false });
    const dupSku = await saveProduct({ ...draft(), sku: existing.sku });
    expect(dupSku).toMatchObject({ ok: false });
    const dupVariants = await saveProduct({ ...draft(), variants: [draft().variants[0]!, { ...draft().variants[0]!, id: "" }] });
    expect(dupVariants).toMatchObject({ ok: false, error: expect.stringMatching(/SKU/) });
  });

  it("duplica (oculto) y elimina limpiando las referencias", async () => {
    const res = await saveProduct(draft());
    if (!res.ok) throw new Error(res.error);
    const copy = duplicateProduct(res.value.id);
    expect(copy).toBeDefined();
    expect(copy!.active).toBe(false);
    expect(copy!.slug).not.toBe(res.value.slug);
    expect(copy!.variants[0]!.sku).toBe("TEST-PLAID-01-NAT-C");

    const other = getDb().products.find((p) => p.id !== res.value.id && p.id !== copy!.id)!;
    await saveProduct({ ...toProductInput(other), relatedIds: [...other.relatedIds, res.value.id] }, other.id);
    deleteProduct(res.value.id);
    expect(getDb().products.some((p) => p.id === res.value.id)).toBe(false);
    expect(getDb().products.find((p) => p.id === other.id)!.relatedIds).not.toContain(res.value.id);
  });
});

describe("esquema del formulario de producto", () => {
  it("acepta un borrador válido y lo convierte de vuelta al servicio", () => {
    const parsed = productSchema.safeParse(inputToForm(draft()));
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(formToInput(parsed.data).name).toBe("Plaid de lino demo");
  });

  it("exige variantes para venta directa y precio cuando no es a cotizar", () => {
    const noVariants = productSchema.safeParse(inputToForm({ ...draft(), variants: [] }));
    expect(noVariants.success).toBe(false);
    const noPrice = productSchema.safeParse(inputToForm({ ...draft(), basePrice: 0, variants: [], commerceMode: "service", priceMode: "fixed" }));
    expect(noPrice.success).toBe(false);
    const badSlug = productSchema.safeParse(inputToForm({ ...draft(), slug: "Con Espacios" }));
    expect(badSlug.success).toBe(false);
  });
});
