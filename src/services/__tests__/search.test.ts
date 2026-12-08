import { describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { search } from "@/services/search";
import { computeFacets, filterProducts, productsInCategory } from "@/services/catalog";

const db = buildSeedDb();

describe("búsqueda predictiva", () => {
  it("encuentra por coincidencia parcial", () => {
    const r = search(db, "cort");
    expect(r.groups.find((g) => g.group === "productos")?.hits.length).toBeGreaterThan(0);
  });
  it("usa sinónimos del rubro", () => {
    const r = search(db, "almohadon");
    expect(r.all.some((h) => /coj[ií]n/i.test(h.title))).toBe(true);
    const t = search(db, "retapizar");
    expect(t.total).toBeGreaterThan(0);
  });
  it("tolera errores de tipeo", () => {
    expect(search(db, "terciopleo").total).toBeGreaterThan(0);
  });
  it("devuelve vacío sin coincidencias", () => {
    expect(search(db, "zzzxxy").total).toBe(0);
  });
});

describe("filtros del catálogo", () => {
  it("filtra por color y calcula facetas", () => {
    const cat = db.categories.find((c) => c.slug === "cortinas")!;
    const all = productsInCategory(db, cat.id);
    const facets = computeFacets(db, all, { values: {} });
    expect(facets.find((f) => f.key === "color")!.options.length).toBeGreaterThan(2);
    const color = facets.find((f) => f.key === "color")!.options[0]!.value;
    const filtered = filterProducts(db, all, { values: { color: [color] } });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.length).toBeLessThanOrEqual(all.length);
  });
});
