/**
 * Configuración general del negocio desde administración (identidad, contacto,
 * despacho, muestras, pagos, impuestos, cupones, roles y flujos) y utilidades de
 * datos demostrativos (exportar / importar). Todo es local y demostrativo.
 */
import type { AdminSection, Coupon, Db, RoleProfile, Settings, StaffRole, WorkKind, WorkStageDef } from "@/domain";
import type { BrandIdentity } from "@/config/brand";
import { APP } from "@/config/app";
import { brandColorKeys, type BrandColorKey } from "@/design-system/tokens";
import { simulateLatency } from "@/lib/delay";
import { getDb, replaceDb, updateDb } from "@/store/db-store";
import type { MutationResult } from "./catalog";
import { migrateDb } from "@/store/migrations";

const fail = <T>(error: string): MutationResult<T> => ({ ok: false, error });

function patchSettings(recipe: (s: Settings) => Partial<Settings>) {
  updateDb((db) => ({ settings: { ...db.settings, ...recipe(db.settings) } }));
}

// ——— Identidad

export async function updateBrand(brand: BrandIdentity): Promise<MutationResult<BrandIdentity>> {
  await simulateLatency("fast");
  if (!brand.name.trim()) return fail("El nombre de la marca es obligatorio.");
  if (!brand.monogram.trim() || brand.monogram.trim().length > 3) return fail("El monograma debe tener entre 1 y 3 caracteres.");
  const next = { ...brand, name: brand.name.trim(), shortName: brand.shortName.trim() || brand.name.trim(), monogram: brand.monogram.trim().toUpperCase() };
  patchSettings(() => ({ brand: next }));
  return { ok: true, value: next };
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Reemplaza los colores de marca (solo claves válidas y hex #RRGGBB). Vacío = valores por defecto. */
export function setBrandColors(colors: Partial<Record<BrandColorKey, string>>): MutationResult<Partial<Record<BrandColorKey, string>>> {
  const clean: Partial<Record<BrandColorKey, string>> = {};
  for (const key of brandColorKeys) {
    const v = colors[key];
    if (!v) continue;
    if (!HEX.test(v)) return fail(`El color "${key}" no es un hexadecimal válido (#RRGGBB).`);
    clean[key] = v.toUpperCase();
  }
  patchSettings(() => ({ brandColors: clean }));
  return { ok: true, value: clean };
}

export const resetBrandColors = () => patchSettings(() => ({ brandColors: {} }));

// ——— Negocio, despacho, muestras, pagos, impuestos

export async function updateBusiness(business: Settings["business"]): Promise<MutationResult<true>> {
  await simulateLatency("fast");
  if (!business.email.includes("@")) return fail("Ingresa un correo válido.");
  patchSettings(() => ({ business: structuredClone(business) }));
  return { ok: true, value: true };
}

export async function updateShipping(shipping: Settings["shipping"]): Promise<MutationResult<true>> {
  await simulateLatency("fast");
  if (shipping.freeThreshold < 0) return fail("El umbral de despacho gratis no puede ser negativo.");
  for (const z of shipping.zones) {
    if (!z.name.trim()) return fail("Todas las zonas deben tener nombre.");
    if (z.cost < 0) return fail(`"${z.name}": el costo no puede ser negativo.`);
    if (z.days.min > z.days.max) return fail(`"${z.name}": el plazo mínimo no puede superar al máximo.`);
  }
  patchSettings(() => ({ shipping: structuredClone(shipping) }));
  return { ok: true, value: true };
}

export async function updateSamples(samples: Settings["samples"]): Promise<MutationResult<true>> {
  await simulateLatency("fast");
  if (samples.freeCount > samples.maxPerRequest) return fail("Las muestras sin costo no pueden superar el máximo por solicitud.");
  if ([samples.unitPrice, samples.freeCount, samples.maxPerRequest, samples.shippingCost].some((n) => !Number.isFinite(n) || n < 0)) return fail("Los valores deben ser números positivos.");
  patchSettings(() => ({ samples: { ...samples } }));
  return { ok: true, value: true };
}

/** Actualiza IVA y/o abono (fracciones 0–1) manteniendo sincronizadas las reglas globales de precio. */
export async function updateRates(input: { taxRate?: number; depositPct?: number }): Promise<MutationResult<true>> {
  await simulateLatency("fast");
  if (input.taxRate != null && (input.taxRate < 0 || input.taxRate > 0.5)) return fail("El IVA debe estar entre 0 % y 50 %.");
  if (input.depositPct != null && (input.depositPct < 0 || input.depositPct > 1)) return fail("El abono debe estar entre 0 % y 100 %.");
  updateDb((db) => ({
    settings: {
      ...db.settings,
      taxRate: input.taxRate ?? db.settings.taxRate,
      payments: { ...db.settings.payments, depositPct: input.depositPct ?? db.settings.payments.depositPct },
    },
    pricing: db.pricing.map((s) =>
      s.id !== "global"
        ? s
        : {
            ...s,
            rules: s.rules.map((r) =>
              r.key === "taxRate" && input.taxRate != null ? { ...r, value: Math.round(input.taxRate * 1000) / 10 } : r.key === "depositPct" && input.depositPct != null ? { ...r, value: Math.round(input.depositPct * 1000) / 10 } : r,
            ),
          },
    ),
  }));
  return { ok: true, value: true };
}

// ——— Cupones

export function saveCoupon(coupon: Coupon, previousCode?: string): MutationResult<Coupon> {
  const code = coupon.code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return fail("El código debe tener 3 a 20 caracteres (letras, números, guion).");
  if (coupon.value <= 0) return fail("El valor del descuento debe ser mayor que cero.");
  if (coupon.kind === "percent" && coupon.value > 90) return fail("Un descuento porcentual no puede superar 90 %.");
  const db = getDb();
  if (db.settings.coupons.some((c) => c.code === code && c.code !== previousCode)) return fail(`Ya existe el cupón ${code}.`);
  const next: Coupon = { ...coupon, code };
  if (!next.minSubtotal) delete next.minSubtotal;
  patchSettings((s) => ({ coupons: previousCode && s.coupons.some((c) => c.code === previousCode) ? s.coupons.map((c) => (c.code === previousCode ? next : c)) : [...s.coupons, next] }));
  return { ok: true, value: next };
}

export function deleteCoupon(code: string) {
  patchSettings((s) => ({ coupons: s.coupons.filter((c) => c.code !== code) }));
}

export function setCouponActive(code: string, active: boolean) {
  patchSettings((s) => ({ coupons: s.coupons.map((c) => (c.code === code ? { ...c, active } : c)) }));
}

// ——— Roles y flujos

/** Actualiza las secciones de un rol. "admin" conserva siempre "configuracion" para no bloquear el panel. */
export function setRoleSections(roleId: StaffRole, sections: AdminSection[]) {
  const safe = roleId === "admin" && !sections.includes("configuracion") ? [...sections, "configuracion" as const] : sections;
  patchSettings((s) => ({ roles: s.roles.map((r): RoleProfile => (r.id === roleId ? { ...r, sections: [...new Set(safe)] } : r)) }));
}

/** Edita etiquetas y descripciones de las etapas (los ids no cambian). */
export function updatePipeline(kind: WorkKind, stages: WorkStageDef[]): MutationResult<true> {
  const current = getDb().settings.pipelines[kind];
  if (stages.length !== current.length || stages.some((s, i) => s.id !== current[i]!.id)) return fail("Sólo se pueden editar etiquetas y descripciones de las etapas.");
  if (stages.some((s) => !s.label.trim())) return fail("Todas las etapas deben tener una etiqueta.");
  patchSettings((s) => ({ pipelines: { ...s.pipelines, [kind]: stages.map((x) => ({ ...x, label: x.label.trim() })) } }));
  return { ok: true, value: true };
}

// ——— Datos de demostración

/** Serializa la base local completa (para descargar como JSON). */
export function exportDbJson(db: Db = getDb()): string {
  return JSON.stringify({ app: "demo-admin-export", exportedVersion: APP.dbVersion, db }, null, 2);
}

const REQUIRED_KEYS: Array<keyof Db> = ["settings", "products", "categories", "fabrics", "configurators", "pricing", "content", "staff"];

/** Valida e importa un JSON exportado. Requiere la misma versión de esquema. */
export function importDbJson(text: string): MutationResult<Db> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail("El archivo no es un JSON válido.");
  }
  const candidate = (parsed && typeof parsed === "object" && "db" in parsed ? (parsed as { db: unknown }).db : parsed) as Partial<Db> | null;
  if (!candidate || typeof candidate !== "object") return fail("El archivo no contiene una base de datos.");
  if (candidate.version !== APP.dbVersion) return fail(`Versión incompatible: el archivo es v${String(candidate.version ?? "desconocida")} y la demo usa v${APP.dbVersion}.`);
  const missing = REQUIRED_KEYS.filter((k) => !(k in candidate));
  if (missing.length) return fail(`Faltan secciones en el archivo: ${missing.join(", ")}.`);
  if (!Array.isArray(candidate.products) || !Array.isArray(candidate.fabrics)) return fail("El archivo tiene un formato inesperado.");
  const db = migrateDb(candidate as Db);
  replaceDb(db);
  return { ok: true, value: db };
}
