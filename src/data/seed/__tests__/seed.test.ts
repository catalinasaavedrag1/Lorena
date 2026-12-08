import { describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";

describe("seed demostrativo", () => {
  const db = buildSeedDb();

  it("cumple los volúmenes mínimos solicitados", () => {
    expect(db.products.length).toBeGreaterThanOrEqual(80);
    expect(db.fabrics.length).toBeGreaterThanOrEqual(30);
    expect(db.collections.length).toBeGreaterThanOrEqual(6);
    expect(db.rooms.length).toBeGreaterThanOrEqual(8);
    expect(db.quotes.length).toBeGreaterThanOrEqual(15);
    expect(db.orders.length).toBeGreaterThanOrEqual(15);
    expect(db.configurators.length).toBe(6);
  });

  it("es determinista para una misma fecha de referencia", () => {
    expect(JSON.stringify(buildSeedDb())).toBe(JSON.stringify(db));
  });

  it("no tiene identificadores duplicados", () => {
    for (const key of ["products", "fabrics", "categories", "quotes", "orders", "workOrders", "customers", "fabricRolls"] as const) {
      const ids = db[key].map((x) => x.id);
      expect(new Set(ids).size, key).toBe(ids.length);
    }
    const skus = db.products.flatMap((p) => p.variants.map((v) => v.sku));
    expect(new Set(skus).size).toBe(skus.length);
  });

  it("mantiene la integridad referencial", () => {
    const cat = new Set(db.categories.map((c) => c.id));
    const fab = new Set(db.fabrics.map((f) => f.id));
    const prd = new Set(db.products.map((p) => p.id));
    const cus = new Set(db.customers.map((c) => c.id));
    const col = new Set(db.collections.map((c) => c.id));
    for (const p of db.products) {
      expect(cat.has(p.categoryId), p.name).toBe(true);
      for (const f of p.compatibleFabricIds) expect(fab.has(f)).toBe(true);
      for (const r of [...p.relatedIds, ...p.complementaryIds]) expect(prd.has(r)).toBe(true);
      for (const c of p.collectionIds) expect(col.has(c)).toBe(true);
      if (p.fabricId) expect(fab.has(p.fabricId)).toBe(true);
    }
    for (const q of db.quotes) expect(cus.has(q.customerId), q.number).toBe(true);
    for (const o of db.orders) if (o.customerId) expect(cus.has(o.customerId)).toBe(true);
    for (const w of db.workOrders) {
      expect(cus.has(w.customerId)).toBe(true);
      const stages = db.settings.pipelines[w.kind].map((s) => s.id);
      expect(stages, w.number).toContain(w.stage);
    }
    for (const c of db.categories) if (c.parentId) expect(cat.has(c.parentId)).toBe(true);
  });

  it("vincula presupuestos aprobados con su pedido de abono y órdenes de trabajo", () => {
    const paid = db.quotes.filter((q) => q.status === "aprobado" && q.depositOrderId);
    expect(paid.length).toBeGreaterThanOrEqual(5);
    for (const q of paid) {
      const order = db.orders.find((o) => o.id === q.depositOrderId)!;
      expect(order.totals.payNow).toBe(q.approval!.snapshot.totals.deposit);
      expect(q.workOrderIds.length).toBeGreaterThan(0);
    }
  });
});
