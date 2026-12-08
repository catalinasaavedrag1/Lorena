/**
 * Avance de etapas de producción desde el panel y su sincronización con el
 * pedido vinculado y las reservas de tela.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { getDb, replaceDb } from "@/store/db-store";
import { advanceStage, isFinished, stagesFor, workOrderById, workProgress } from "@/services/production";
import { variantStock } from "@/services/inventory";
import { isLateOn, moveToStage, neighborStages } from "../work-helpers";

describe("producción · avance de etapas", () => {
  beforeEach(() => replaceDb(buildSeedDb(), { save: false }));

  it("avanza una etapa con el botón accesible (siguiente etapa) y registra el historial", () => {
    const wo = getDb().workOrders.find((w) => !isFinished(getDb(), w))!;
    const { next } = neighborStages(getDb(), wo);
    expect(next).toBeDefined();
    const progressBefore = workProgress(getDb(), wo);
    advanceStage(wo.id, "Avance de prueba");
    const after = workOrderById(getDb(), wo.id)!;
    expect(after.stage).toBe(next!.id);
    expect(after.stageHistory.at(-1)).toMatchObject({ stage: next!.id, note: "Avance de prueba" });
    expect(workProgress(getDb(), after)).toBeGreaterThan(progressBefore);
  });

  it("al pasar a «corte» consume la reserva de tela y el pedido queda en confección", () => {
    const db = getDb();
    const wo = db.workOrders.find((w) => w.kind === "confeccion" && w.orderId && db.reservations.some((r) => r.workOrderId === w.id) && stagesFor(db, w.kind).findIndex((s) => s.id === w.stage) < stagesFor(db, w.kind).findIndex((s) => s.id === "corte"))!;
    expect(wo).toBeDefined();
    const res = db.reservations.find((r) => r.workOrderId === wo.id)!;
    const physicalBefore = variantStock(db, res.variantId).total;

    const r = moveToStage(wo.id, "corte", "Inicio de corte", "Taller");
    expect(r.stageLabel).toBe("En corte");
    expect(r.reservationConsumed).toBe(true);
    const after = getDb();
    expect(after.reservations.some((x) => x.workOrderId === wo.id)).toBe(false);
    expect(variantStock(after, res.variantId).total).toBeLessThan(physicalBefore);
    expect(after.orders.find((o) => o.id === wo.orderId)!.status).toBe("en_confeccion");
  });

  it("al quedar «listo» el pedido pasa a despachado o listo para retiro, y al entregar se cierra", () => {
    const db = getDb();
    const wo = db.workOrders.find((w) => w.kind === "confeccion" && w.orderId && w.stage !== "listo" && w.stage !== "entregado")!;
    const order = db.orders.find((o) => o.id === wo.orderId)!;
    const r = moveToStage(wo.id, "listo");
    const expected = order.delivery.method === "retiro" ? "listo_retiro" : "despachado";
    expect(getDb().orders.find((o) => o.id === order.id)!.status).toBe(expected);
    expect(r.orderMessage).toContain(order.number);
    const events = getDb().orders.find((o) => o.id === order.id)!.events;
    expect(events.at(-1)).toMatchObject({ status: expected, note: `Actualizado desde ${wo.number}` });

    moveToStage(wo.id, "entregado");
    expect(isFinished(getDb(), workOrderById(getDb(), wo.id)!)).toBe(true);
    expect(getDb().orders.find((o) => o.id === order.id)!.status).toBe("entregado");
  });

  it("una OT terminada no se considera atrasada", () => {
    const wo = getDb().workOrders[0]!;
    expect(isLateOn(getDb(), { ...wo, dueDate: "2000-01-01" }, "2026-12-08")).toBe(!isFinished(getDb(), wo));
    const last = stagesFor(getDb(), wo.kind).at(-1)!;
    moveToStage(wo.id, last.id);
    expect(isLateOn(getDb(), { ...workOrderById(getDb(), wo.id)!, dueDate: "2000-01-01" }, "2026-12-08")).toBe(false);
  });
});
