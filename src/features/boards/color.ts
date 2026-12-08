import { isLight } from "@/lib/color";

/** Color de texto legible sobre un fondo de color. */
export const readableOn = (hex: string) => (isLight(hex) ? "var(--brand-charcoal)" : "var(--brand-white)");

/** Normaliza un color ingresado (#abc, abc, #aabbcc) a #AABBCC o null si no es válido. */
export function normalizeHex(input: string): string | null {
  const v = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(v)) return `#${v.split("").map((c) => c + c).join("").toUpperCase()}`;
  if (/^[0-9a-f]{6}$/i.test(v)) return `#${v.toUpperCase()}`;
  return null;
}
