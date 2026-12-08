/**
 * Design tokens — única fuente de verdad de la identidad visual.
 *
 * Los valores se inyectan como variables CSS (`--brand-*`) en el layout raíz y
 * Tailwind los consume mediante `@theme inline` (ver `app/globals.css`).
 * La identidad puede sobrescribirse en tiempo de ejecución desde
 * Administración → Configuración → Identidad visual.
 */

export const palette = {
  ivory: "#F5F0E7",
  warmWhite: "#FBF8F2",
  linen: "#EFE6D8",
  sand: "#D4C1A9",
  sandSoft: "#E6D9C6",
  olive: "#7B8266",
  oliveDeep: "#565D45",
  oliveSoft: "#DFE1D3",
  terracotta: "#B97860",
  terracottaDeep: "#8F533D",
  terracottaSoft: "#F1DED4",
  charcoal: "#393B32",
  charcoalSoft: "#5E6054",
  charcoalFaint: "#66685C",
  line: "#E4DACB",
  lineStrong: "#CDBFA9",
  success: "#4F6040",
  warning: "#835D1E",
  danger: "#9E4234",
  info: "#47627A",
  white: "#FFFFFF",
} as const;

export type PaletteKey = keyof typeof palette;

/** Colores editables desde el panel (subconjunto con significado de marca). */
export const brandColorKeys = [
  "ivory",
  "sand",
  "olive",
  "oliveDeep",
  "terracotta",
  "terracottaDeep",
  "charcoal",
] as const satisfies readonly PaletteKey[];
export type BrandColorKey = (typeof brandColorKeys)[number];

export const brandColorLabels: Record<BrandColorKey, string> = {
  ivory: "Marfil (fondo)",
  sand: "Arena",
  olive: "Verde oliva",
  oliveDeep: "Oliva profundo (acciones)",
  terracotta: "Terracota",
  terracottaDeep: "Terracota profundo (acentos de texto)",
  charcoal: "Carbón (texto y botones)",
};

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/** Genera la hoja de variables CSS de marca, aplicando overrides opcionales. */
export function tokensToCss(overrides: Partial<Record<PaletteKey, string>> = {}): string {
  const entries = Object.entries({ ...palette, ...overrides }).map(
    ([k, v]) => `--brand-${kebab(k)}:${v};`,
  );
  return `:root{${entries.join("")}}`;
}

export function brandVarName(key: PaletteKey): string {
  return `--brand-${kebab(key)}`;
}
