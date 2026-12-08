/** Cálculos de reportes sobre el seed: coherencia de ventas, embudo y CSV. */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { getDb, replaceDb } from "@/store/db-store";
import { ordersCsv, periodBuckets, productionByKind, quoteFunnel, salesByCategory, salesByPeriod, salesSummary, stageTimes, toCsv, topFabrics, topProducts } from "@/services/admin/reports";

const ALL = { from: "2000-01-01", to: "2100-12-31" };

describe("reportes", () => {
  beforeEach(() => replaceDb(buildSeedDb(), { save: false }));

  it("ventas por período y por categoría suman lo mismo que el total", () => {
    const db = getDb();
    const total = salesSummary(db, ALL).total;
    expect(total).toBeGreaterThan(0);
    const dates = db.orders.map((o) => o.createdAt.slice(0, 10)).sort();
    const range = { from: dates[0]!, to: dates.at(-1)! };
    for (const g of ["week", "month"] as const) expect(salesByPeriod(db, range, g).reduce((s, b) => s + b.total, 0)).toBe(salesSummary(db, range).total);
    const cats = salesByCategory(db, ALL);
    const lines = db.orders.filter((o) => o.status !== "cancelado").flatMap((o) => o.items).reduce((s, i) => s + i.lineTotal, 0);
    expect(cats.reduce((s, c) => s + c.total, 0)).toBe(lines);
    expect(cats.reduce((s, c) => s + c.share, 0)).toBeCloseTo(1, 5);
  });

  it("semanas de lunes a domingo y meses completos", () => {
    const weeks = periodBuckets({ from: "2026-12-02", to: "2026-12-20" }, "week");
    expect(weeks.map((w) => w.start)).toEqual(["2026-11-30", "2026-12-07", "2026-12-14"]);
    expect(weeks[0]!.end).toBe("2026-12-06");
    const months = periodBuckets({ from: "2026-10-15", to: "2026-12-01" }, "month");
    expect(months.map((m) => `${m.start}/${m.end}`)).toEqual(["2026-10-01/2026-10-31", "2026-11-01/2026-11-30", "2026-12-01/2026-12-31"]);
  });

  it("embudo: recibidas ≥ enviadas ≥ aprobadas", () => {
    const f = quoteFunnel(getDb(), ALL);
    const [r, s, a] = f.stages.map((x) => x.count);
    expect(r).toBeGreaterThanOrEqual(s!);
    expect(s).toBeGreaterThanOrEqual(a!);
    expect(a).toBeGreaterThan(0);
    expect(f.stages[2]!.rate).toBeCloseTo(a! / r!, 5);
  });

  it("producción, rankings y CSV", () => {
    const db = getDb();
    const prod = productionByKind(db, ALL, "2026-12-08");
    expect(prod.map((p) => p.kind)).toEqual(["tapiceria", "confeccion", "instalacion"]);
    expect(prod.reduce((s, p) => s + p.finished + p.active, 0)).toBe(db.workOrders.length);
    expect(stageTimes(db, ALL, "tapiceria").every((s) => s.avgDays == null || s.avgDays >= 0)).toBe(true);
    const tp = topProducts(db, ALL);
    expect(tp.length).toBeGreaterThan(0);
    expect(tp.every((p, i) => i === 0 || tp[i - 1]!.total >= p.total)).toBe(true);
    expect(topFabrics(db, ALL).every((f) => Math.abs(f.totalMeters - (f.soldMeters + f.workMeters)) < 0.11)).toBe(true);

    expect(toCsv(["a", "b"], [["x;y", 1.5], ['dijo "hola"', null]])).toBe('﻿a;b\r\n"x;y";1,5\r\n"dijo ""hola""";');
    const csv = ordersCsv(db, ALL);
    expect(csv.split("\r\n")[0]).toContain("Pedido;Fecha;Cliente");
    expect(csv.split("\r\n").length - 1).toBe(db.orders.filter((o) => o.status !== "cancelado").flatMap((o) => o.items).length);
  });
});
