/** Datos del resumen del panel: rangos de fechas y coherencia de los indicadores. */
import { describe, expect, it } from "vitest";
import { APP } from "@/config/app";
import { buildSeedDb } from "@/data/seed";
import { dashboardData, monthRanges, relDelta } from "@/services/admin/dashboard";
import { salesSummary } from "@/services/admin/reports";
import { isFinished } from "@/services/production";
import { effectiveStatus } from "@/services/quotes";
import { compactCLP, niceTicks } from "../sales-charts";

describe("monthRanges", () => {
  it("compara con el mismo tramo del mes anterior (y ajusta meses cortos y enero)", () => {
    expect(monthRanges("2026-12-08")).toMatchObject({ current: { from: "2026-12-01", to: "2026-12-08" }, previous: { from: "2026-11-01", to: "2026-11-08" }, label: "diciembre 2026" });
    expect(monthRanges("2027-03-31").previous).toEqual({ from: "2027-02-01", to: "2027-02-28" });
    expect(monthRanges("2027-01-15").previous).toEqual({ from: "2026-12-01", to: "2026-12-15" });
  });
  it("relDelta devuelve null sin base de comparación", () => {
    expect(relDelta(150, 100)).toBeCloseTo(0.5);
    expect(relDelta(10, 0)).toBeNull();
  });
});

describe("dashboardData", () => {
  const db = buildSeedDb();
  const today = APP.seedAnchor.slice(0, 10);
  const data = dashboardData(db, today);

  it("usa los mismos cálculos de ventas que Reportes", () => {
    expect(data.month.sales).toEqual(salesSummary(db, data.month.range));
    expect(data.weekly).toHaveLength(8);
    expect(data.weekly.at(-1)!.end >= today).toBe(true);
  });

  it("lista sólo cotizaciones que esperan al equipo, prioritarias primero", () => {
    const now = new Date(`${today}T12:00:00`);
    for (const q of data.quotes.toReview) expect(["recibida", "en_revision", "modificacion"]).toContain(effectiveStatus(q, now));
    const firstNormal = data.quotes.toReview.findIndex((q) => q.priority === "normal");
    if (firstNormal >= 0) expect(data.quotes.toReview.slice(firstNormal).every((q) => q.priority === "normal")).toBe(true);
  });

  it("clasifica atrasos y vencimientos sólo entre órdenes no terminadas", () => {
    for (const w of data.production.late) {
      expect(w.dueDate < today).toBe(true);
      expect(isFinished(db, w)).toBe(false);
    }
    for (const w of data.production.dueSoon) expect(w.dueDate >= today).toBe(true);
    expect(data.production.active).toBe(db.workOrders.filter((w) => !isFinished(db, w)).length);
  });

  it("agenda de 7 días sin citas canceladas ni realizadas", () => {
    for (const a of data.agenda) {
      expect(a.date >= today).toBe(true);
      expect(["cancelada", "realizada"]).not.toContain(a.status);
    }
  });
});

describe("ejes del gráfico", () => {
  it("genera marcas redondas que cubren el máximo", () => {
    expect(niceTicks(4_700_000)).toEqual([0, 2_000_000, 4_000_000, 6_000_000]);
    expect(niceTicks(900_000)).toEqual([0, 250_000, 500_000, 750_000, 1_000_000]);
    expect(niceTicks(0)).toEqual([0]);
    expect(compactCLP(1_500_000)).toBe("$1,5 M");
    expect(compactCLP(850_000)).toBe("$850 mil");
  });
});
