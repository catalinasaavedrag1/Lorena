/**
 * Gestión de clientes desde el panel: bitácora de comunicaciones, etiquetas,
 * datos de contacto y preferencias. Datos demostrativos en el navegador.
 */
import type { Customer, Db } from "@/domain";
import { uid } from "@/lib/ids";
import { normalize } from "@/lib/text";
import { entity, getDb } from "@/store/db-store";

export type CustomerResult = { ok: true } | { ok: false; error: string };
export type CommunicationChannel = Customer["communications"][number]["channel"];

export const CHANNEL_LABELS: Record<CommunicationChannel, string> = {
  email: "Correo",
  telefono: "Teléfono",
  whatsapp: "WhatsApp",
  visita: "Visita / tienda",
  web: "Sitio web",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Registra una comunicación (llamada, correo, visita…) en la ficha del cliente. */
export function addCommunication(customerId: string, input: { channel: CommunicationChannel; summary: string; by?: string; at?: string }): CustomerResult {
  const summary = input.summary.trim();
  if (summary.length < 3) return { ok: false, error: "Describe brevemente la comunicación." };
  if (summary.length > 600) return { ok: false, error: "Máximo 600 caracteres." };
  if (!getDb().customers.some((c) => c.id === customerId)) return { ok: false, error: "Cliente no encontrado." };
  entity("customers").update(customerId, (c) => ({
    communications: [...c.communications, { id: uid("com"), at: input.at ?? new Date().toISOString(), channel: input.channel, summary, by: input.by }],
  }));
  return { ok: true };
}

/** Normaliza etiquetas: minúsculas, sin espacios repetidos ni duplicados. */
export function normalizeTags(tags: string[]) {
  const out: string[] = [];
  for (const raw of tags) {
    const t = raw.trim().replace(/\s+/g, " ").toLowerCase();
    if (t && t.length <= 30 && !out.includes(t)) out.push(t);
  }
  return out;
}

export function setCustomerTags(customerId: string, tags: string[]) {
  entity("customers").patch(customerId, { tags: normalizeTags(tags) });
}

/** Todas las etiquetas en uso, ordenadas por frecuencia. */
export function allCustomerTags(db: Db) {
  const count = new Map<string, number>();
  for (const c of db.customers) for (const t of c.tags) count.set(t, (count.get(t) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, n]) => ({ tag, count: n }));
}

export interface ContactPatch {
  name: string;
  email: string;
  phone: string;
  rut?: string;
}

/** Actualiza datos de contacto validando formato y correo único. */
export function updateCustomerContact(customerId: string, patch: ContactPatch): { ok: true } | { ok: false; errors: Partial<Record<keyof ContactPatch, string>> } {
  const errors: Partial<Record<keyof ContactPatch, string>> = {};
  const name = patch.name.trim();
  const email = patch.email.trim().toLowerCase();
  const phone = patch.phone.trim();
  if (name.length < 2) errors.name = "Ingresa el nombre.";
  if (!EMAIL_RE.test(email)) errors.email = "Correo no válido.";
  else if (getDb().customers.some((c) => c.id !== customerId && normalize(c.email) === normalize(email))) errors.email = "Otro cliente ya usa este correo.";
  if (phone.replace(/\D/g, "").length < 8) errors.phone = "Teléfono incompleto.";
  if (Object.keys(errors).length) return { ok: false, errors };
  entity("customers").patch(customerId, { name, email, phone, rut: patch.rut?.trim() || undefined });
  return { ok: true };
}

export function updateCustomerPreferences(customerId: string, patch: Partial<Customer["preferences"]>) {
  entity("customers").update(customerId, (c) => ({ preferences: { ...c.preferences, ...patch } }));
}

/** Resumen comercial del cliente para listas y fichas. */
export function customerStats(db: Db, customerId: string) {
  const orders = db.orders.filter((o) => o.customerId === customerId);
  const quotes = db.quotes.filter((q) => q.customerId === customerId);
  const active = orders.filter((o) => o.status !== "cancelado");
  const c = db.customers.find((x) => x.id === customerId);
  const dates = [
    c?.createdAt,
    ...orders.map((o) => o.createdAt),
    ...quotes.map((q) => q.updatedAt),
    ...(c?.communications.map((m) => m.at) ?? []),
  ].filter((d): d is string => !!d);
  return {
    orders: orders.length,
    quotes: quotes.length,
    openQuotes: quotes.filter((q) => !["aprobado", "rechazado", "cancelado", "vencido"].includes(q.status)).length,
    spent: active.reduce((s, o) => s + o.payment.paidAmount, 0),
    lastActivity: dates.sort().at(-1),
  };
}
