/**
 * Consultas y acciones de la cuenta del cliente (área "Mi cuenta"):
 * próximos pasos, seguimiento de pedidos y cotizaciones, medidas → configurador,
 * recompra y tableros de invitado. Todo ocurre en el navegador (simulación).
 */
import type { Appointment, ConfiguratorId, Customer, Db, MeasurementKind, MeasurementProfile, Order, Quote, QuoteStatus, WorkOrder } from "@/domain";
import { addDays, isoDay } from "@/lib/dates";
import { getDb, updateDb } from "@/store/db-store";
import { freeSlots } from "./agenda";
import { addProductToCart } from "./cart";
import { productById } from "./catalog";
import { orderTimeline } from "./orders";
import { effectiveStatus, latestSentVersion, versionTotals } from "./quotes";

// ——— Medidas guardadas → configuradores

export const MEASUREMENT_CONFIGURATOR: Record<MeasurementKind, ConfiguratorId> = {
  window: "cortinas",
  table: "manteles",
  bed: "sabanas",
  furniture: "fundas",
};

export const MEASUREMENT_KIND_LABELS: Record<MeasurementKind, string> = {
  window: "Ventana",
  table: "Mesa",
  bed: "Cama",
  furniture: "Mueble",
};

/** Ruta del configurador que usa un perfil de medidas guardado. */
export function measurementConfiguratorHref(profile: Pick<MeasurementProfile, "id" | "kind">) {
  return `/a-medida/${MEASUREMENT_CONFIGURATOR[profile.kind]}?medida=${profile.id}`;
}

// ——— Acceso y vínculos

/** El cliente puede ver la cotización si es suya o de su empresa (control solo visual, no es seguridad). */
export function canViewQuote(customer: Pick<Customer, "id" | "companyId"> | undefined, quote: Pick<Quote, "customerId" | "companyId">) {
  if (!customer) return false;
  return quote.customerId === customer.id || (!!customer.companyId && quote.companyId === customer.companyId);
}

export function canViewOrder(db: Db, customer: Pick<Customer, "id" | "companyId"> | undefined, order: Pick<Order, "customerId">) {
  if (!customer) return false;
  if (order.customerId === customer.id) return true;
  if (!customer.companyId) return false;
  return db.companies.find((c) => c.id === customer.companyId)?.customerIds.includes(order.customerId ?? "") ?? false;
}

export const quoteWorkOrders = (db: Db, quote: Pick<Quote, "id" | "workOrderIds">): WorkOrder[] =>
  db.workOrders.filter((w) => quote.workOrderIds.includes(w.id) || w.quoteId === quote.id);

export const orderWorkOrders = (db: Db, order: Pick<Order, "id" | "workOrderIds">): WorkOrder[] =>
  db.workOrders.filter((w) => order.workOrderIds.includes(w.id) || w.orderId === order.id);

export function quoteAppointments(db: Db, quote: Pick<Quote, "id" | "workOrderIds">): Appointment[] {
  const wos = new Set(quoteWorkOrders(db, quote).map((w) => w.id));
  return db.appointments.filter((a) => a.quoteId === quote.id || (a.workOrderId && wos.has(a.workOrderId))).sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot));
}

export function orderAppointments(db: Db, order: Pick<Order, "id" | "workOrderIds">): Appointment[] {
  const wos = new Set(orderWorkOrders(db, order).map((w) => w.id));
  return db.appointments.filter((a) => a.orderId === order.id || (a.workOrderId && wos.has(a.workOrderId))).sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot));
}

/** Avance 0–1 del pedido según su línea de tiempo. */
export function orderProgress(order: Order) {
  if (order.status === "cancelado") return 0;
  const steps = orderTimeline(order);
  const done = steps.filter((s) => s.done).length;
  return steps.length > 1 ? Math.max(0, done - 1) / (steps.length - 1) : 0;
}

export const isOrderActive = (order: Pick<Order, "status">) => order.status !== "entregado" && order.status !== "cancelado";

// ——— Cotizaciones del lado del cliente

/** Monto a mostrar en listados: total aprobado o el menor total entre alternativas enviadas. */
export function quoteDisplayTotal(db: Db, quote: Quote): { amount: number; prefix: string } | null {
  if (quote.approval) return { amount: quote.approval.snapshot.totals.total, prefix: "" };
  const v = latestSentVersion(quote);
  if (!v || !v.alternatives.length) return null;
  const totals = v.alternatives.map((a) => versionTotals(db, v, a).total);
  return { amount: Math.min(...totals), prefix: totals.length > 1 ? "Desde" : "" };
}

/** ¿Se puede pagar el abono? Explica el motivo cuando no. */
export function depositEligibility(quote: Quote, now?: Date): { ok: true } | { ok: false; reason: string } {
  const status = now ? effectiveStatus(quote, now) : quote.status;
  if (quote.depositOrderId) return { ok: false, reason: "El abono de esta cotización ya fue pagado." };
  if (status === "aprobado" && quote.approval) return { ok: true };
  const reasons: Partial<Record<QuoteStatus, string>> = {
    borrador: "Todavía estamos preparando tu presupuesto.",
    recibida: "Recibimos tu solicitud; el abono se habilita cuando apruebes un presupuesto.",
    en_revision: "Estamos revisando tu solicitud; el abono se habilita cuando apruebes un presupuesto.",
    info_pendiente: "Necesitamos información adicional antes de enviarte un presupuesto.",
    enviado: "Primero debes aprobar una de las alternativas del presupuesto.",
    modificacion: "Pediste cambios: el abono se habilita cuando apruebes la nueva versión.",
    rechazado: "Rechazaste este presupuesto, por lo que no hay abono pendiente.",
    vencido: "El presupuesto venció. Solicita una actualización para poder aprobarlo.",
    cancelado: "La solicitud fue cancelada.",
  };
  return { ok: false, reason: reasons[status] ?? "La cotización debe estar aprobada para pagar el abono." };
}

/** Estados en que el cliente tiene algo pendiente por hacer. */
export function quoteNeedsAction(quote: Quote, now?: Date) {
  const status = now ? effectiveStatus(quote, now) : quote.status;
  return status === "enviado" || status === "info_pendiente" || (status === "aprobado" && !quote.depositOrderId);
}

// ——— Resumen de la cuenta

export function accountOverview(db: Db, customerId: string, now: Date) {
  const today = isoDay(now);
  const quotes = db.quotes.filter((q) => q.customerId === customerId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const orders = db.orders.filter((o) => o.customerId === customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    quotesToAnswer: quotes.filter((q) => ["enviado", "info_pendiente"].includes(effectiveStatus(q, now))),
    quotesToPay: quotes.filter((q) => q.status === "aprobado" && q.approval && !q.depositOrderId),
    quotesInProgress: quotes.filter((q) => ["recibida", "en_revision", "modificacion"].includes(effectiveStatus(q, now))),
    activeOrders: orders.filter(isOrderActive),
    appointments: db.appointments
      .filter((a) => a.customerId === customerId && a.date >= today && a.status !== "cancelada" && a.status !== "realizada")
      .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot)),
    configurations: db.configurations.filter((c) => c.customerId === customerId && (c.status === "draft" || c.status === "saved")).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    measurements: db.measurements.filter((m) => m.customerId === customerId).length,
    boards: db.boards.filter((b) => b.customerId === customerId).length,
  };
}

/** Pedidos que incluyen muestras de tela. */
export const sampleOrdersOf = (db: Db, customerId: string | undefined) =>
  db.orders.filter((o) => o.customerId === customerId && o.items.some((i) => i.kind === "sample")).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

// ——— Agenda: fechas disponibles para reagendar

/** Próximos días (desde mañana) con bloques libres. Domingo sin atención. */
export function availableDates(db: Db, from: Date, count = 10, maxScan = 30) {
  const out: Array<{ date: string; slots: string[] }> = [];
  for (let i = 1; i <= maxScan && out.length < count; i++) {
    const date = isoDay(addDays(from, i));
    const slots = freeSlots(db, date);
    if (slots.length) out.push({ date, slots });
  }
  return out;
}

export const canReschedule = (a: Appointment, today: string) => (a.status === "agendada" || a.status === "solicitada" || a.status === "reprogramada") && a.date >= today;

// ——— Recompra

/** Agrega al carro los productos estándar de un pedido anterior. */
export function buyAgain(order: Order) {
  const db = getDb();
  const added: string[] = [];
  const failed: Array<{ title: string; error: string }> = [];
  for (const item of order.items) {
    if (item.kind !== "product" || !item.productId || !item.variantId) continue;
    const product = productById(db, item.productId);
    if (!product || !product.active) {
      failed.push({ title: item.title, error: "Ya no está disponible." });
      continue;
    }
    const r = addProductToCart(item.productId, item.variantId, item.quantity);
    if (r.ok) added.push(item.title);
    else failed.push({ title: item.title, error: r.error });
  }
  return { added, failed };
}

export const reorderableItems = (order: Order) => order.items.filter((i) => i.kind === "product" && i.productId && i.variantId);

// ——— Tableros de invitado

/** Asocia a la cuenta los tableros creados sin sesión en este navegador. */
export function adoptGuestBoards(customerId: string) {
  const now = new Date().toISOString();
  let count = 0;
  updateDb((db) => ({
    boards: db.boards.map((b) => {
      if (b.customerId) return b;
      count++;
      return { ...b, customerId, updatedAt: now };
    }),
  }));
  return count;
}
