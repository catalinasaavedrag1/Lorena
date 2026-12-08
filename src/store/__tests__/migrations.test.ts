import { describe, expect, it } from "vitest";
import { defaultBrand } from "@/config/brand";
import { buildSeedDb } from "@/data/seed";
import { migrateDb } from "../migrations";

const withBrand = (brand: Partial<typeof defaultBrand>) => {
  const db = buildSeedDb();
  return { ...db, settings: { ...db.settings, brand: { ...db.settings.brand, ...brand } } };
};

describe("migrateDb", () => {
  it("actualiza la marca por defecto anterior guardada en el navegador", () => {
    const migrated = migrateDb(withBrand({ name: "Casa Trama", shortName: "Trama", monogram: "CT" }));
    expect(migrated.settings.brand).toMatchObject({ name: "Casa Lorena", shortName: "Lorena", monogram: "CL", tagline: defaultBrand.tagline });
  });

  it("respeta una marca editada en el panel", () => {
    const db = withBrand({ name: "Telar del Sur", monogram: "TS" });
    expect(migrateDb(db)).toBe(db);
  });

  it("no cambia datos ya actualizados", () => {
    const db = buildSeedDb();
    expect(db.settings.brand.name).toBe("Casa Lorena");
    expect(migrateDb(db)).toBe(db);
  });
});
