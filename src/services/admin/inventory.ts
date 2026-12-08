/**
 * Mutaciones de inventario para el panel (operaciones): ajustes de stock por
 * unidades, rollos y retazos de tela (metros) y reservas.
 *
 * Cada movimiento queda registrado como una notificación leída del panel con
 * el prefijo «Inventario ·», que sirve de bitácora (la base simulada no tiene
 * una colección de movimientos propia).
 */
import type { AdminNotification, Db, FabricRoll, InventoryReservation } from "@/domain";
import { uid } from "@/lib/ids";
import { getDb, updateDb } from "@/store/db-store";
import { variantStock } from "../inventory";

export const MOVEMENT_PREFIX = "Inventario · ";
const round1 = (n: number) => Math.round(n * 10) / 10;

export type InventoryResult = { ok: true } | { ok: false; error: string };

function logMovement(db: Db, title: string, body: string, tab: "productos" | "telas" | "reservas"): AdminNotification[] {
  const n: AdminNotification = { id: uid("ntf"), at: new Date().toISOString(), title: `${MOVEMENT_PREFIX}${title}`, body, href: `/admin/inventario?tab=${tab}`, read: true };
  return [n, ...db.notifications];
}

/** Movimientos registrados (más recientes primero). */
export function inventoryMovements(db: Db) {
  return db.notifications
    .filter((n) => n.title.startsWith(MOVEMENT_PREFIX))
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((n) => ({ id: n.id, at: n.at, kind: n.title.slice(MOVEMENT_PREFIX.length), detail: n.body, href: n.href }));
}

const by = (name?: string) => (name ? ` · ${name}` : "");

// ——— Productos (unidades)

/** Fija el stock (unidades) de una variante de producto, con motivo obligatorio. */
export function adjustProductStock(productId: string, variantId: string, newStock: number, reason: string, byName?: string): InventoryResult {
  if (!Number.isInteger(newStock) || newStock < 0) return { ok: false, error: "El stock debe ser un número entero mayor o igual a 0." };
  if (!reason.trim()) return { ok: false, error: "Indica el motivo del ajuste." };
  const db = getDb();
  const product = db.products.find((p) => p.id === productId);
  const variant = product?.variants.find((v) => v.id === variantId);
  if (!product || !variant) return { ok: false, error: "Variante no encontrada." };
  const delta = newStock - variant.stock;
  updateDb((d) => ({
    products: d.products.map((p) => (p.id === productId ? { ...p, variants: p.variants.map((v) => (v.id === variantId ? { ...v, stock: newStock } : v)) } : p)),
    notifications: logMovement(d, "Ajuste de stock", `${product.name} (${variant.sku}): ${variant.stock} → ${newStock} un (${delta >= 0 ? "+" : ""}${delta}). Motivo: ${reason.trim()}${by(byName)}`, "productos"),
  }));
  return { ok: true };
}

/** Punto de reorden (unidades) de una variante. */
export function setReorderPoint(productId: string, variantId: string, reorderPoint: number): InventoryResult {
  if (!Number.isInteger(reorderPoint) || reorderPoint < 0) return { ok: false, error: "El punto de reorden debe ser un entero mayor o igual a 0." };
  updateDb((d) => ({ products: d.products.map((p) => (p.id === productId ? { ...p, variants: p.variants.map((v) => (v.id === variantId ? { ...v, reorderPoint } : v)) } : p)) }));
  return { ok: true };
}

// ——— Telas (metros, rollos y retazos)

export interface RollInput {
  fabricId: string;
  variantId: string;
  lengthM: number;
  lot?: string;
  location?: string;
}

function rollLabel(db: Db, fabricId: string, variantId: string) {
  const f = db.fabrics.find((x) => x.id === fabricId);
  const v = f?.variants.find((x) => x.id === variantId);
  return `${f?.name ?? fabricId} · ${v?.name ?? variantId}`;
}

/** Ingresa un rollo nuevo (metros completos). */
export function addFabricRoll(input: RollInput, byName?: string): InventoryResult & { rollId?: string } {
  if (!(input.lengthM > 0) || input.lengthM > 500) return { ok: false, error: "El largo del rollo debe estar entre 0 y 500 m." };
  const db = getDb();
  if (!db.fabrics.some((f) => f.id === input.fabricId && f.variants.some((v) => v.id === input.variantId))) return { ok: false, error: "Tela o color no encontrado." };
  const roll: FabricRoll = {
    id: uid("roll"),
    fabricId: input.fabricId,
    variantId: input.variantId,
    lot: input.lot?.trim() || `L-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}`,
    lengthM: round1(input.lengthM),
    remainingM: round1(input.lengthM),
    location: input.location?.trim() || "Bodega",
    receivedAt: new Date().toISOString(),
    isRemnant: false,
  };
  updateDb((d) => ({ fabricRolls: [roll, ...d.fabricRolls], notifications: logMovement(d, "Ingreso de rollo", `${rollLabel(d, roll.fabricId, roll.variantId)}: rollo ${roll.lot} de ${roll.lengthM} m en ${roll.location}${by(byName)}`, "telas") }));
  return { ok: true, rollId: roll.id };
}

/** Registra un retazo (remanente) reutilizable. */
export function registerRemnant(input: RollInput & { note?: string }, byName?: string): InventoryResult & { rollId?: string } {
  if (!(input.lengthM > 0) || input.lengthM > 20) return { ok: false, error: "Un retazo debe medir entre 0 y 20 m." };
  const db = getDb();
  if (!db.fabrics.some((f) => f.id === input.fabricId && f.variants.some((v) => v.id === input.variantId))) return { ok: false, error: "Tela o color no encontrado." };
  const roll: FabricRoll = {
    id: uid("roll"),
    fabricId: input.fabricId,
    variantId: input.variantId,
    lot: input.lot?.trim() || "Retazo",
    lengthM: round1(input.lengthM),
    remainingM: round1(input.lengthM),
    location: input.location?.trim() || "Estante de retazos",
    receivedAt: new Date().toISOString(),
    isRemnant: true,
  };
  updateDb((d) => ({
    fabricRolls: [roll, ...d.fabricRolls],
    notifications: logMovement(d, "Retazo registrado", `${rollLabel(d, roll.fabricId, roll.variantId)}: ${roll.lengthM} m en ${roll.location}${input.note ? `. ${input.note}` : ""}${by(byName)}`, "telas"),
  }));
  return { ok: true, rollId: roll.id };
}

/** Ajusta los metros restantes de un rollo o retazo (conteo físico, merma, daño). */
export function adjustRoll(rollId: string, remainingM: number, reason: string, byName?: string): InventoryResult {
  const db = getDb();
  const roll = db.fabricRolls.find((r) => r.id === rollId);
  if (!roll) return { ok: false, error: "Rollo no encontrado." };
  if (!(remainingM >= 0) || remainingM > Math.max(roll.lengthM, 500)) return { ok: false, error: "Metros fuera de rango." };
  if (!reason.trim()) return { ok: false, error: "Indica el motivo del ajuste." };
  const next = round1(remainingM);
  updateDb((d) => ({
    fabricRolls: d.fabricRolls.map((r) => (r.id === rollId ? { ...r, remainingM: next, lengthM: Math.max(r.lengthM, next) } : r)),
    notifications: logMovement(d, "Ajuste de metros", `${rollLabel(d, roll.fabricId, roll.variantId)} (${roll.isRemnant ? "retazo" : `rollo ${roll.lot}`}): ${roll.remainingM} → ${next} m. Motivo: ${reason.trim()}${by(byName)}`, "telas"),
  }));
  return { ok: true };
}

/** Marca un rollo como retazo (cuando quedan pocos metros). */
export function markAsRemnant(rollId: string, byName?: string) {
  const roll = getDb().fabricRolls.find((r) => r.id === rollId);
  if (!roll || roll.isRemnant) return;
  updateDb((d) => ({
    fabricRolls: d.fabricRolls.map((r) => (r.id === rollId ? { ...r, isRemnant: true } : r)),
    notifications: logMovement(d, "Rollo pasado a retazo", `${rollLabel(d, roll.fabricId, roll.variantId)}: rollo ${roll.lot} con ${roll.remainingM} m${by(byName)}`, "telas"),
  }));
}

/** Elimina un rollo agotado (0 m) del registro. */
export function removeEmptyRoll(rollId: string): InventoryResult {
  const roll = getDb().fabricRolls.find((r) => r.id === rollId);
  if (!roll) return { ok: false, error: "Rollo no encontrado." };
  if (roll.remainingM > 0) return { ok: false, error: "Solo se pueden retirar rollos sin metros restantes." };
  updateDb((d) => ({ fabricRolls: d.fabricRolls.filter((r) => r.id !== rollId) }));
  return { ok: true };
}

// ——— Reservas

export function reserveFabric(input: { fabricId: string; variantId: string; meters: number; workOrderId?: string; quoteId?: string; note?: string }, byName?: string): InventoryResult & { reservationId?: string } {
  if (!(input.meters > 0)) return { ok: false, error: "Indica los metros a reservar." };
  const db = getDb();
  const stock = variantStock(db, input.variantId);
  if (input.meters > stock.available) return { ok: false, error: `Solo hay ${stock.available} m disponibles de este color.` };
  const wo = input.workOrderId ? db.workOrders.find((w) => w.id === input.workOrderId) : undefined;
  const reservation: InventoryReservation = {
    id: uid("res"),
    fabricId: input.fabricId,
    variantId: input.variantId,
    meters: round1(input.meters),
    workOrderId: input.workOrderId,
    quoteId: input.quoteId ?? wo?.quoteId,
    createdAt: new Date().toISOString(),
    note: input.note?.trim() || (wo ? `Reserva para ${wo.number}` : "Reserva manual"),
  };
  updateDb((d) => ({
    reservations: [...d.reservations, reservation],
    notifications: logMovement(d, "Reserva creada", `${rollLabel(d, input.fabricId, input.variantId)}: ${reservation.meters} m · ${reservation.note}${by(byName)}`, "reservas"),
  }));
  return { ok: true, reservationId: reservation.id };
}

/** Libera una reserva: los metros vuelven a quedar disponibles (no se descuentan de los rollos). */
export function releaseReservation(reservationId: string, reason: string, byName?: string): InventoryResult {
  const db = getDb();
  const res = db.reservations.find((r) => r.id === reservationId);
  if (!res) return { ok: false, error: "Reserva no encontrada." };
  updateDb((d) => ({
    reservations: d.reservations.filter((r) => r.id !== reservationId),
    notifications: logMovement(d, "Reserva liberada", `${rollLabel(d, res.fabricId, res.variantId)}: ${res.meters} m (${res.note}). Motivo: ${reason.trim() || "sin indicar"}${by(byName)}`, "reservas"),
  }));
  return { ok: true };
}
