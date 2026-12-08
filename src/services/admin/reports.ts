/**
 * Reportes del panel (operaciones): cálculos puros sobre la base simulada.
 * Todas las funciones reciben el rango de fechas `YYYY-MM-DD` (inclusive) ya
 * calculado por la vista, así no dependen del reloj y son fáciles de probar.
 * Los montos son CLP con IVA, tal como se guardan en los pedidos.
 */
import type { Db, Order, OrderItem, Quote, WorkKind, WorkOrder } from "@/domain";
import { QUOTE_KIND_LABELS, WORK_KIND_LABELS } from "@/data/vocabulary";
import { addDays, isoDay, startOfMonth, startOfWeek } from "@/lib/dates";
import { isFinished, stagesFor } from "../production";

export interface ReportRange {
  from: string;
  to: string;
}

export type Granularity = "week" | "month";

const DAY = 86_400_000;
const inRange = (iso: string, r: ReportRange) => {
  const d = iso.slice(0, 10);
  return d >= r.from && d <= r.to;
};
const round1 = (n: number) => Math.round(n * 10) / 10;
const daysBetweenIso = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY;

/** Pedidos del período (sin cancelados). */
export const ordersInRange = (db: Db, r: ReportRange) => db.orders.filter((o) => o.status !== "cancelado" && inRange(o.createdAt, r));

// ——— Ventas

export interface SalesSummary {
  orders: number;
  total: number;
  average: number;
  collected: number;
  pending: number;
}

export function salesSummary(db: Db, r: ReportRange): SalesSummary {
  const orders = ordersInRange(db, r);
  const total = orders.reduce((s, o) => s + o.totals.total, 0);
  return {
    orders: orders.length,
    total,
    average: orders.length ? Math.round(total / orders.length) : 0,
    collected: orders.reduce((s, o) => s + o.payment.paidAmount, 0),
    pending: orders.reduce((s, o) => s + o.payment.balanceDue, 0),
  };
}

export interface PeriodBucket {
  key: string;
  start: string;
  end: string;
  label: string;
  total: number;
  orders: number;
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];
const dayLabel = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;

/** Períodos (semanas lunes–domingo o meses) que cubren el rango. */
export function periodBuckets(r: ReportRange, g: Granularity): Array<Omit<PeriodBucket, "total" | "orders">> {
  const out: Array<Omit<PeriodBucket, "total" | "orders">> = [];
  let cursor = g === "week" ? startOfWeek(new Date(`${r.from}T12:00:00Z`)) : startOfMonth(new Date(`${r.from}T12:00:00Z`));
  for (let guard = 0; guard < 120; guard++) {
    const start = isoDay(cursor);
    if (start > r.to) break;
    const next = g === "week" ? addDays(cursor, 7) : new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
    const end = isoDay(addDays(next, -1));
    out.push({
      key: start,
      start,
      end,
      label: g === "week" ? `Sem. ${dayLabel(start)}` : `${MONTHS[cursor.getUTCMonth()]} ${cursor.getUTCFullYear()}`,
    });
    cursor = next;
  }
  return out;
}

/** Ventas por período (total con IVA y n.º de pedidos). */
export function salesByPeriod(db: Db, r: ReportRange, g: Granularity): PeriodBucket[] {
  const orders = ordersInRange(db, r);
  return periodBuckets(r, g).map((b) => {
    const list = orders.filter((o) => {
      const d = o.createdAt.slice(0, 10);
      return d >= b.start && d <= b.end;
    });
    return { ...b, total: list.reduce((s, o) => s + o.totals.total, 0), orders: list.length };
  });
}

/** Categoría de reporte de una línea de pedido. */
export function itemCategory(db: Db, item: OrderItem): string {
  switch (item.kind) {
    case "product":
    case "service": {
      const product = db.products.find((p) => p.id === item.productId);
      return db.categories.find((c) => c.id === product?.categoryId)?.name ?? "Otros productos";
    }
    case "configured":
      return `A medida · ${db.configurators.find((c) => c.id === item.configuratorId)?.name ?? "Confección"}`;
    case "fabric_meter":
      return "Telas por metro";
    case "sample":
      return "Muestras de tela";
    case "quote_deposit": {
      const q = db.quotes.find((x) => x.id === item.quoteId);
      return `Proyectos cotizados · ${q ? QUOTE_KIND_LABELS[q.kind] : "Otros"}`;
    }
  }
}

export interface CategoryRow {
  category: string;
  total: number;
  lines: number;
  share: number;
}

/** Ventas por categoría (suma de líneas con IVA), de mayor a menor. */
export function salesByCategory(db: Db, r: ReportRange): CategoryRow[] {
  const map = new Map<string, { total: number; lines: number }>();
  for (const o of ordersInRange(db, r)) {
    for (const item of o.items) {
      const key = itemCategory(db, item);
      const cur = map.get(key) ?? { total: 0, lines: 0 };
      cur.total += item.lineTotal;
      cur.lines += 1;
      map.set(key, cur);
    }
  }
  const sum = [...map.values()].reduce((s, v) => s + v.total, 0);
  return [...map.entries()]
    .map(([category, v]) => ({ category, ...v, share: sum ? v.total / sum : 0 }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));
}

// ——— Embudo de cotizaciones

export interface FunnelStage {
  id: "recibidas" | "enviadas" | "aprobadas";
  label: string;
  count: number;
  /** Proporción respecto de la etapa anterior (1 para la primera). */
  stepRate: number;
  /** Proporción respecto de las recibidas. */
  rate: number;
}

const wasSent = (q: Quote) => q.versions.some((v) => v.sentAt);
const wasApproved = (q: Quote) => q.status === "aprobado" || !!q.approval;

/** Embudo de cotizaciones creadas en el período (excluye borradores del equipo). */
export function quoteFunnel(db: Db, r: ReportRange): { stages: FunnelStage[]; rejected: number; expired: number; cancelled: number; open: number } {
  const quotes = db.quotes.filter((q) => q.status !== "borrador" && inRange(q.createdAt, r));
  const received = quotes.length;
  const sent = quotes.filter(wasSent).length;
  const approved = quotes.filter(wasApproved).length;
  const stages: FunnelStage[] = [
    { id: "recibidas", label: "Recibidas", count: received, stepRate: 1, rate: received ? 1 : 0 },
    { id: "enviadas", label: "Presupuesto enviado", count: sent, stepRate: received ? sent / received : 0, rate: received ? sent / received : 0 },
    { id: "aprobadas", label: "Aprobadas", count: approved, stepRate: sent ? approved / sent : 0, rate: received ? approved / received : 0 },
  ];
  return {
    stages,
    rejected: quotes.filter((q) => q.status === "rechazado").length,
    expired: quotes.filter((q) => q.status === "vencido").length,
    cancelled: quotes.filter((q) => q.status === "cancelado").length,
    open: quotes.filter((q) => !wasApproved(q) && !["rechazado", "vencido", "cancelado"].includes(q.status)).length,
  };
}

// ——— Producción

export interface ProductionKindRow {
  kind: WorkKind;
  label: string;
  finished: number;
  /** Días promedio desde la creación hasta la última etapa (terminadas). */
  avgLeadDays: number | null;
  /** Terminadas a tiempo / terminadas. */
  onTimeRate: number | null;
  active: number;
  /** Antigüedad promedio de las órdenes en curso a la fecha `today`. */
  avgActiveAgeDays: number | null;
  late: number;
}

const finishedAt = (db: Db, wo: WorkOrder) => (isFinished(db, wo) ? [...wo.stageHistory].reverse().find((h) => h.stage === wo.stage)?.at : undefined);

/** Tiempos de producción por tipo, para OT creadas en el período. */
export function productionByKind(db: Db, r: ReportRange, today: string): ProductionKindRow[] {
  const wos = db.workOrders.filter((w) => inRange(w.createdAt, r));
  return (Object.keys(WORK_KIND_LABELS) as WorkKind[]).map((kind) => {
    const list = wos.filter((w) => w.kind === kind);
    const done = list.filter((w) => isFinished(db, w));
    const active = list.filter((w) => !isFinished(db, w));
    const leads = done.map((w) => daysBetweenIso(w.createdAt, finishedAt(db, w) ?? w.createdAt));
    const onTime = done.filter((w) => (finishedAt(db, w) ?? "").slice(0, 10) <= w.dueDate).length;
    const ages = active.map((w) => daysBetweenIso(w.createdAt, `${today}T12:00:00Z`));
    return {
      kind,
      label: WORK_KIND_LABELS[kind],
      finished: done.length,
      avgLeadDays: leads.length ? round1(leads.reduce((s, n) => s + n, 0) / leads.length) : null,
      onTimeRate: done.length ? onTime / done.length : null,
      active: active.length,
      avgActiveAgeDays: ages.length ? round1(ages.reduce((s, n) => s + n, 0) / ages.length) : null,
      late: active.filter((w) => w.dueDate < today).length,
    };
  });
}

export interface StageTimeRow {
  stage: string;
  label: string;
  /** Días promedio que las OT permanecieron en la etapa (sólo pasos completados). */
  avgDays: number | null;
  samples: number;
}

/** Días promedio por etapa según el historial de cada OT del tipo. */
export function stageTimes(db: Db, r: ReportRange, kind: WorkKind): StageTimeRow[] {
  const wos = db.workOrders.filter((w) => w.kind === kind && inRange(w.createdAt, r));
  const acc = new Map<string, number[]>();
  for (const wo of wos) {
    const h = [...wo.stageHistory].sort((a, b) => a.at.localeCompare(b.at));
    for (let i = 0; i < h.length - 1; i++) {
      const d = daysBetweenIso(h[i]!.at, h[i + 1]!.at);
      if (d < 0) continue;
      acc.set(h[i]!.stage, [...(acc.get(h[i]!.stage) ?? []), d]);
    }
  }
  return stagesFor(db, kind)
    .slice(0, -1)
    .map((s) => {
      const list = acc.get(s.id) ?? [];
      return { stage: s.id, label: s.label, avgDays: list.length ? round1(list.reduce((a, b) => a + b, 0) / list.length) : null, samples: list.length };
    });
}

// ——— Rankings

export interface TopProductRow {
  id: string;
  name: string;
  kind: "producto" | "a_medida";
  units: number;
  total: number;
}

/** Productos más vendidos por monto (estándar y confecciones a medida). */
export function topProducts(db: Db, r: ReportRange, limit = 8): TopProductRow[] {
  const map = new Map<string, TopProductRow>();
  for (const o of ordersInRange(db, r)) {
    for (const item of o.items) {
      let id: string | undefined;
      let name = item.title;
      let kind: TopProductRow["kind"] = "producto";
      if ((item.kind === "product" || item.kind === "service") && item.productId) {
        id = item.productId;
        name = db.products.find((p) => p.id === item.productId)?.name ?? item.title;
      } else if (item.kind === "configured") {
        id = `cfg:${item.configuratorId ?? item.title}`;
        name = `${db.configurators.find((c) => c.id === item.configuratorId)?.name ?? item.title} (a medida)`;
        kind = "a_medida";
      }
      if (!id) continue;
      const cur = map.get(id) ?? { id, name, kind, units: 0, total: 0 };
      cur.units += item.quantity;
      cur.total += item.lineTotal;
      map.set(id, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.total - a.total || b.units - a.units).slice(0, limit);
}

export interface TopFabricRow {
  id: string;
  name: string;
  /** Metros vendidos como tela por metro. */
  soldMeters: number;
  /** Metros asignados a órdenes de trabajo (confección/tapicería). */
  workMeters: number;
  totalMeters: number;
  revenue: number;
}

/** Telas con más metros (venta por metro + consumo en órdenes de trabajo). */
export function topFabrics(db: Db, r: ReportRange, limit = 8): TopFabricRow[] {
  const map = new Map<string, TopFabricRow>();
  const row = (fabricId: string) => {
    const existing = map.get(fabricId);
    if (existing) return existing;
    const created: TopFabricRow = { id: fabricId, name: db.fabrics.find((f) => f.id === fabricId)?.name ?? "Tela", soldMeters: 0, workMeters: 0, totalMeters: 0, revenue: 0 };
    map.set(fabricId, created);
    return created;
  };
  for (const o of ordersInRange(db, r)) {
    for (const item of o.items) {
      if (item.kind !== "fabric_meter" || !item.fabricId) continue;
      const cur = row(item.fabricId);
      cur.soldMeters += item.quantity;
      cur.revenue += item.lineTotal;
    }
  }
  for (const wo of db.workOrders) {
    if (!wo.fabricId || !wo.fabricMeters || !inRange(wo.createdAt, r)) continue;
    row(wo.fabricId).workMeters += wo.fabricMeters;
  }
  return [...map.values()]
    .map((f) => ({ ...f, soldMeters: round1(f.soldMeters), workMeters: round1(f.workMeters), totalMeters: round1(f.soldMeters + f.workMeters) }))
    .sort((a, b) => b.totalMeters - a.totalMeters || a.name.localeCompare(b.name))
    .slice(0, limit);
}

// ——— CSV

export type CsvCell = string | number | null | undefined;

/** Serializa filas a CSV (separador `;` y BOM para abrir bien en planillas en español). */
export function toCsv(header: string[], rows: CsvCell[][]): string {
  const esc = (v: CsvCell) => {
    if (v == null) return "";
    const s = typeof v === "number" ? String(v).replace(".", ",") : v;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [header, ...rows].map((r) => r.map(esc).join(";")).join("\r\n");
}

/** Detalle de pedidos del período para exportar. */
export function ordersCsv(db: Db, r: ReportRange): string {
  const rows = ordersInRange(db, r)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .flatMap((o: Order) =>
      o.items.map((item) => [o.number, o.createdAt.slice(0, 10), o.customer.name, o.status, itemCategory(db, item), item.title, item.kind === "fabric_meter" ? "m" : "un", item.quantity, item.lineTotal, o.totals.total, o.payment.status]),
    );
  return toCsv(["Pedido", "Fecha", "Cliente", "Estado", "Categoría", "Ítem", "Unidad", "Cantidad", "Total línea (CLP)", "Total pedido (CLP)", "Pago"], rows);
}
