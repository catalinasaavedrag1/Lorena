import { defaultBrand, PREVIOUS_DEFAULT_BRANDS } from "@/config/brand";
import type { Db } from "@/domain";

/**
 * Ajustes sobre datos guardados en el navegador que no requieren reiniciar la
 * demostración (eso lo hace subir `APP.dbVersion`).
 */
export function migrateDb(db: Db): Db {
  const brand = db.settings?.brand;
  // Marca por defecto anterior sin editar → nombre vigente. Una marca editada en el panel se respeta.
  if (brand && PREVIOUS_DEFAULT_BRANDS.some((b) => b.name === brand.name && b.monogram === brand.monogram)) {
    return {
      ...db,
      settings: { ...db.settings, brand: { ...brand, name: defaultBrand.name, shortName: defaultBrand.shortName, monogram: defaultBrand.monogram } },
    };
  }
  return db;
}
