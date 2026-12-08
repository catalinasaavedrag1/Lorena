/** Utilidades de producción para el panel (lectura + acciones con mensajes). */
import type { Db, WorkOrder } from "@/domain";
import { ORDER_STATUS } from "@/data/vocabulary";
import { getDb } from "@/store/db-store";
import { isFinished, setStage, stagesFor, workOrderById } from "@/services/production";

export const customerName = (db: Db, wo: WorkOrder) => db.customers.find((c) => c.id === wo.customerId)?.name ?? "Cliente";

/** Etapas vecinas para mover una OT con botones. */
export function neighborStages(db: Db, wo: WorkOrder) {
  const stages = stagesFor(db, wo.kind);
  const i = stages.findIndex((s) => s.id === wo.stage);
  return { prev: i > 0 ? stages[i - 1] : undefined, next: i >= 0 ? stages[i + 1] : undefined, index: i, total: stages.length };
}

/** true si la OT está atrasada respecto de `todayIso` (YYYY-MM-DD). */
export const isLateOn = (db: Db, wo: WorkOrder, todayIso: string | null) => !!todayIso && !isFinished(db, wo) && wo.dueDate < todayIso;

/**
 * Mueve la OT a una etapa y devuelve un resumen de lo sincronizado
 * (estado del pedido vinculado, reserva de tela consumida).
 */
export function moveToStage(woId: string, stageId: string, note?: string, by?: string): { stageLabel: string; orderMessage?: string; reservationConsumed: boolean } {
  const before = getDb();
  const wo = workOrderById(before, woId);
  const orderBefore = wo?.orderId ? before.orders.find((o) => o.id === wo.orderId) : undefined;
  const hadReservation = before.reservations.some((r) => r.workOrderId === woId);
  setStage(woId, stageId, note, by);
  const after = getDb();
  const orderAfter = orderBefore ? after.orders.find((o) => o.id === orderBefore.id) : undefined;
  const stageLabel = wo ? (stagesFor(after, wo.kind).find((s) => s.id === stageId)?.label ?? stageId) : stageId;
  return {
    stageLabel,
    orderMessage: orderBefore && orderAfter && orderBefore.status !== orderAfter.status ? `Pedido ${orderAfter.number}: ${ORDER_STATUS[orderAfter.status].label}.` : undefined,
    reservationConsumed: hadReservation && !after.reservations.some((r) => r.workOrderId === woId),
  };
}
