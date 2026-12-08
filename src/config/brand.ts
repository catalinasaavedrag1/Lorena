/**
 * Identidad de marca por defecto (provisional y configurable).
 * El nombre definitivo NO está establecido: se edita en
 * Administración → Configuración → Identidad visual y se persiste localmente.
 */
export interface BrandIdentity {
  name: string;
  shortName: string;
  tagline: string;
  monogram: string;
  description: string;
}

export const defaultBrand: BrandIdentity = {
  name: "Casa Trama",
  shortName: "Trama",
  tagline: "Textiles, confección a medida y tapicería",
  monogram: "CT",
  description:
    "Textiles para el hogar, confección a medida y renovación de muebles tapizados. Plataforma de demostración.",
};
