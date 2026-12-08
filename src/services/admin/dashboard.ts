/**
 * Datos del resumen del panel (/admin). Funciones puras que reciben `today`
 * (YYYY-MM-DD) ya resuelto en el cliente, así no dependen del reloj durante
 * el render y son fáciles de probar. Las cifras de ventas usan los mismos
 * cálculos que Reportes (montos con IVA, sin pedidos cancelados).
 */
import type { Appointment, Db, Order, Quote, WorkOrder } from "@/domain";
import { addDays, isoDay } from "@/lib/dates";
import { stockAlerts, type StockAlert } from "@/services/inventory";
import { isFinished } from "@/services/production";
import { effectiveStatus } from "@/services/quotes";
import { salesByCategory, salesByPeriod, salesSummary, type CategoryRow, type PeriodBucket, type ReportRange, type SalesSummary } from "./reports";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Mes en curso hasta hoy y el mismo tramo del mes anterior (para comparar). */
export function monthRanges(today: string): { current: ReportRange; previous: ReportRange; label: string; previousLabel: string } {
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const py = m === 1 ? y - 1 : y;
  const pm = m === 1 ? 12 : m - 1;
  const lastPrev = new Date(Date.UTC(py, pm, 0)).getUTCDate();
  return {
    current: { from: `${y}-${pad(m)}-01`, to: today },
    previous: { from: `${py}-${pad(pm)}-01`, to: `${py}-${pad(pm)}-${pad(Math.min(d, lastPrev))}` },
    label: `${MONTHS[m - 1]} ${y}`,
    previousLabel: MONTHS[pm - 1]!,
  };
}

/** Variación relativa (null si no hay base de comparación). */
export const relDelta = (current: number, previous: number) => (previous > 0 ? (current - previous) / previous : null);

/** Estados de cotización que esperan acción del equipo. */
export const QUOTE_REVIEW_STATUSES = ["recibida", "en_revision", "modificacion"] as const;
const OPEN_ORDER = (o: Order) => o.status !== "entregado" && o.status !== "cancelado";

export interface DashboardData {
  month: { range: ReportRange; label: string; previousLabel: string; sales: SalesSummary; previous: SalesSummary };
  openOrders: { count: number; preparing: number; readyOrShipped: number };
  quotes: { toReview: Quote[]; waitingClient: number };
  production: { active: number; late: WorkOrder[]; dueSoon: WorkOrder[] };
  stock: { alerts: StockAlert[]; out: number };
  weekly: PeriodBucket[];
  byCategory: CategoryRow[];
  agenda: Appointment[];
}

export function dashboardData(db: Db, today: string, weeks = 8): DashboardData {
  const { current, previous, label, previousLabel } = monthRanges(today);
  const now = new Date(`${today}T12:00:00`);

  const open = db.orders.filter(OPEN_ORDER);

  const quotes = db.quotes.map((q) => ({ q, status: effectiveStatus(q, now) }));
  const toReview = quotes
    .filter(({ status }) => (QUOTE_REVIEW_STATUSES as readonly string[]).includes(status))
    .map(({ q }) => q)
    .sort((a, b) => (a.priority === b.priority ? a.createdAt.localeCompare(b.createdAt) : a.priority === "alta" ? -1 : 1));

  const active = db.workOrders.filter((w) => !isFinished(db, w));
  const soonLimit = isoDay(addDays(`${today}T12:00:00Z`, 3));
  const byDue = (a: WorkOrder, b: WorkOrder) => a.dueDate.localeCompare(b.dueDate);
  const late = active.filter((w) => w.dueDate < today).sort(byDue);
  const dueSoon = active.filter((w) => w.dueDate >= today && w.dueDate <= soonLimit).sort(byDue);

  const alerts = stockAlerts(db);
  const weekFrom = isoDay(addDays(`${today}T12:00:00Z`, -7 * (weeks - 1)));
  const agendaTo = isoDay(addDays(`${today}T12:00:00Z`, 6));

  return {
    month: { range: current, label, previousLabel, sales: salesSummary(db, current), previous: salesSummary(db, previous) },
    openOrders: {
      count: open.length,
      preparing: open.filter((o) => o.status === "pagado" || o.status === "en_preparacion" || o.status === "en_confeccion").length,
      readyOrShipped: open.filter((o) => o.status === "despachado" || o.status === "listo_retiro").length,
    },
    quotes: { toReview, waitingClient: quotes.filter(({ status }) => status === "info_pendiente" || status === "enviado").length },
    production: { active: active.length, late, dueSoon },
    stock: { alerts, out: alerts.filter((a) => a.severity === "agotado").length },
    weekly: salesByPeriod(db, { from: weekFrom, to: today }, "week").slice(-weeks),
    byCategory: salesByCategory(db, current),
    agenda: db.appointments
      .filter((a) => a.date >= today && a.date <= agendaTo && a.status !== "cancelada" && a.status !== "realizada")
      .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot)),
  };
}
