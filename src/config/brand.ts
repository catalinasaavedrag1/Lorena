/**
 * Identidad de marca por defecto: Casa Lorena. Se puede ajustar en
 * Administración → Configuración → Identidad visual (se guarda en el navegador).
 */
export interface BrandIdentity {
  name: string;
  shortName: string;
  tagline: string;
  monogram: string;
  description: string;
}

export const defaultBrand: BrandIdentity = {
  name: "Casa Lorena",
  shortName: "Lorena",
  tagline: "Textiles, confección a medida y tapicería",
  monogram: "CL",
  description:
    "Textiles para el hogar, confección a medida y renovación de muebles tapizados. Plataforma de demostración.",
};

/**
 * Nombres por defecto de versiones anteriores. Si un navegador aún los tiene
 * guardados (sin haberlos editado), se actualizan al nombre vigente.
 */
export const PREVIOUS_DEFAULT_BRANDS: ReadonlyArray<Pick<BrandIdentity, "name" | "monogram">> = [{ name: "Casa Trama", monogram: "CT" }];
