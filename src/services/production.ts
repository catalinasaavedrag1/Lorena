/**
 * Producción: órdenes de trabajo con flujos de etapas independientes por tipo
 * (tapicería, confección, instalación), tareas, avances y control de calidad.
 */
import type { Db, ProductionTask, ProgressEntry, WorkKind, WorkOrder, WorkStageDef } from "@/domain";
import { uid } from "@/lib/ids";
import { entity, getDb, updateDb } from "@/store/db-store";

export const workOrderById = (db: Db, id: string | undefined) => db.workOrders.find((w) => w.id === id);
export const stagesFor = (db: Db, kind: WorkKind): WorkStageDef[] => db.settings.pipelines[kind];
export const stageIndex = (db: Db, wo: WorkOrder) => stagesFor(db, wo.kind).findIndex((s) => s.id === wo.stage);
export const stageLabel = (db: Db, wo: WorkOrder) => stagesFor(db, wo.kind).find((s) => s.id === wo.stage)?.label ?? wo.stage;
export const isFinished = (db: Db, wo: WorkOrder) => stageIndex(db, wo) === stagesFor(db, wo.kind).length - 1;
export const workOrdersOf = (db: Db, customerId: string | undefined) => db.workOrders.filter((w) => w.customerId === customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Progreso 0–1 de una orden según su etapa. */
export function workProgress(db: Db, wo: WorkOrder) {
  const total = stagesFor(db, wo.kind).length;
  return total > 1 ? Math.max(0, stageIndex(db, wo)) / (total - 1) : 0;
}

/** Línea de tiempo con fechas registradas por etapa. */
export function workTimeline(db: Db, wo: WorkOrder) {
  const current = stageIndex(db, wo);
  return stagesFor(db, wo.kind).map((stage, i) => ({
    ...stage,
    state: i < current ? ("done" as const) : i === current ? ("current" as const) : ("pending" as const),
    at: [...wo.stageHistory].reverse().find((h) => h.stage === stage.id)?.at,
    progress: wo.progress.filter((p) => p.stage === stage.id),
  }));
}

export const isLate = (wo: WorkOrder, db: Db, today = new Date()) => !isFinished(db, wo) && new Date(`${wo.dueDate}T23:59:59`) < today;

export function setStage(woId: string, stageId: string, note?: string, by = "Equipo de taller") {
  const db = getDb();
  const wo = workOrderById(db, woId);
  if (!wo) return;
  const stages = stagesFor(db, wo.kind);
  entity("workOrders").update(woId, (w) => ({ stage: stageId, stageHistory: [...w.stageHistory, { stage: stageId, at: new Date().toISOString(), note, by }] }));
  // Al terminar, se libera la reserva de tela y se descuenta del inventario.
  if (stageId === stages[stages.length - 1]?.id || stageId === "corte" || stageId === "tapiceria") consumeReservation(woId);
  // Sincroniza el estado del pedido vinculado.
  if (wo.orderId) {
    const order = db.orders.find((o) => o.id === wo.orderId);
    const finished = stageId === stages[stages.length - 1]?.id;
    const ready = stageId === "listo";
    if (order && order.status !== "cancelado") {
      const status = finished ? "entregado" : ready ? (order.delivery.method === "retiro" ? "listo_retiro" : "despachado") : "en_confeccion";
      if (order.status !== status) entity("orders").update(order.id, (o) => ({ status, events: [...o.events, { at: new Date().toISOString(), status, note: `Actualizado desde ${wo.number}` }] }));
    }
  }
}

export function advanceStage(woId: string, note?: string) {
  const db = getDb();
  const wo = workOrderById(db, woId);
  if (!wo) return;
  const stages = stagesFor(db, wo.kind);
  const next = stages[stageIndex(db, wo) + 1];
  if (next) setStage(woId, next.id, note);
}

function consumeReservation(woId: string) {
  const db = getDb();
  const res = db.reservations.find((r) => r.workOrderId === woId);
  if (!res) return;
  let pending = res.meters;
  updateDb((d) => ({
    reservations: d.reservations.filter((r) => r.id !== res.id),
    fabricRolls: d.fabricRolls.map((r) => {
      if (r.variantId !== res.variantId || pending <= 0 || r.remainingM <= 0) return r;
      const take = Math.min(pending, r.remainingM);
      pending = Math.round((pending - take) * 10) / 10;
      return { ...r, remainingM: Math.round((r.remainingM - take) * 10) / 10 };
    }),
  }));
}

export function updateWorkOrder(woId: string, patch: Partial<WorkOrder>) {
  entity("workOrders").patch(woId, patch);
}

export function addProgress(woId: string, entry: Omit<ProgressEntry, "id" | "at">) {
  entity("workOrders").update(woId, (w) => ({ progress: [...w.progress, { ...entry, id: uid("pg"), at: new Date().toISOString() }] }));
}

export function toggleQuality(woId: string, checkId: string) {
  entity("workOrders").update(woId, (w) => ({ quality: w.quality.map((q) => (q.id === checkId ? { ...q, done: !q.done } : q)) }));
}

export function addTask(woId: string, task: Omit<ProductionTask, "id" | "workOrderId" | "done">) {
  entity("workOrders").update(woId, (w) => ({ tasks: [...w.tasks, { ...task, id: uid("tk"), workOrderId: woId, done: false }] }));
}

export function toggleTask(woId: string, taskId: string) {
  entity("workOrders").update(woId, (w) => ({ tasks: w.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) }));
}

export function removeTask(woId: string, taskId: string) {
  entity("workOrders").update(woId, (w) => ({ tasks: w.tasks.filter((t) => t.id !== taskId) }));
}

/** Columnas del tablero kanban para un tipo de trabajo. */
export function kanbanColumns(db: Db, kind: WorkKind) {
  return stagesFor(db, kind).map((stage) => ({ stage, items: db.workOrders.filter((w) => w.kind === kind && w.stage === stage.id) }));
}

/** Tareas de todas las órdenes en un rango de fechas (calendario de producción). */
export function tasksBetween(db: Db, from: string, to: string) {
  return db.workOrders.flatMap((w) => w.tasks.filter((t) => t.date >= from && t.date <= to).map((t) => ({ task: t, workOrder: w })));
}
