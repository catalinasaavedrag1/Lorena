import { describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { defaultValues } from "@/services/configurator/schema";
import { validateConfiguration } from "@/services/configurator/validation";
import { priceConfiguration, priceSingle } from "@/services/pricing/engine";
import { tableclothFinished } from "@/services/pricing/calculators/manteles";
import { curtainFinishedHeight } from "@/services/pricing/calculators/cortinas";
import { computeOrderTotals, computeQuoteTotals } from "@/services/pricing/totals";

const db = buildSeedDb();
const data = { fabrics: db.fabrics, pricing: db.pricing, applications: db.fabricApplications };
const schema = (id: string) => db.configurators.find((c) => c.id === id)!;
const pick = (code: string) => {
  const f = db.fabrics.find((x) => x.code === code)!;
  return { fabricId: f.id, variantId: f.variants[0]!.id };
};

describe("motor de precios", () => {
  it("calcula la medida terminada del mantel como mesa + 2 × caída", () => {
    expect(tableclothFinished({ shape: "rectangular", length: 180, width: 90, drop: 25 })).toMatchObject({ length: 230, width: 140 });
    expect(tableclothFinished({ shape: "redonda", diameter: 120, drop: 30 })).toMatchObject({ length: 180, width: 180 });
  });

  it("distingue medida terminada y medida de corte en manteles", () => {
    const s = schema("manteles");
    const values = { ...defaultValues(s), shape: "rectangular", length: 180, width: 90, drop: 25, fabric: pick("ALG-208") };
    const price = priceSingle(s, values, data);
    expect(price.results.find((r) => r.label === "Medida terminada")?.value).toContain("230");
    expect(price.results.find((r) => r.label === "Medida de corte")?.value).toBe("240 × 150 cm");
    expect(price.total).toBe(price.net + price.tax);
    expect(price.mode).toBe("calculated");
  });

  it("deriva el alto de la cortina según el largo elegido", () => {
    expect(curtainFinishedHeight({ length: "piso", railToFloor: 250, floorGap: 1 })).toBe(249);
    expect(curtainFinishedHeight({ length: "caida", railToFloor: 250, puddle: 8 })).toBe(258);
    expect(curtainFinishedHeight({ length: "bajo", railToSill: 150 })).toBe(165);
    expect(curtainFinishedHeight({ length: "piso", railToFloor: 250, finalHeight: 240 })).toBe(240);
  });

  it("aumenta el consumo y el precio de cortinas con mayor fruncido", () => {
    const s = schema("cortinas");
    const base = { ...defaultValues(s), fabric: pick("LIN-101") };
    const a = priceSingle(s, { ...base, fullness: "ligero" }, data);
    const b = priceSingle(s, { ...base, fullness: "completo" }, data);
    expect(b.consumption[0]!.meters).toBeGreaterThan(a.consumption[0]!.meters);
    expect(b.total).toBeGreaterThan(a.total);
  });

  it("marca revisión para ventanas sobre 4,5 m y no la presenta como precio final", () => {
    const s = schema("cortinas");
    const price = priceSingle(s, { ...defaultValues(s), railWidth: 520, fabric: pick("LIN-101") }, data);
    expect(price.requiresReview).toBe(true);
    expect(price.mode).toBe("reference");
    expect(price.range!.min).toBeLessThan(price.total);
  });

  it("usa una tela de referencia cuando aún no se elige", () => {
    const s = schema("cojines");
    const price = priceSingle(s, defaultValues(s), data);
    expect(price.isEstimate).toBe(true);
    expect(price.warnings[0]).toMatch(/tela compatible más económica/);
  });

  it("estima tapicería multi-ítem como rango referencial", () => {
    const s = schema("tapiceria");
    const item = { ...defaultValues(s, "item"), furniture: "sofa", sofaSize: "3", works: ["retapizado-completo", "cambio-espuma"], cushions: 3, fabricMode: "asesoria" };
    const price = priceConfiguration(s, [item, { ...item, furniture: "sitial", works: ["retapizado-completo"], cushions: 1 }], defaultValues(s, "request"), data);
    expect(price.mode).toBe("reference");
    expect(price.requiresReview).toBe(true);
    expect(price.range).toBeDefined();
    expect(price.lines.some((l) => l.id === "log-pickup")).toBe(true);
  });

  it("valida medidas fuera de rango y compatibilidad de telas", () => {
    const s = schema("fundas");
    const gasa = db.fabrics.find((f) => f.texture === "gasa")!;
    const values = { ...defaultValues(s), seatWidth: 400, totalWidth: 200, fabric: { fabricId: gasa.id, variantId: gasa.variants[0]!.id } };
    const res = validateConfiguration(s, [values], {}, { fabrics: db.fabrics, applications: db.fabricApplications });
    expect(res.valid).toBe(false);
  });
});

describe("totales", () => {
  it("calcula totales de presupuestos con descuento e IVA", () => {
    const t = computeQuoteTotals({ discountPct: 10, lines: [{ id: "l", kind: "labor", description: "x", quantity: 2, unit: "un", unitPrice: 50000 }] }, 0.5, 0.19);
    expect(t).toEqual({ net: 100000, discount: 10000, tax: 17100, total: 107100, deposit: 53550, balance: 53550 });
  });

  it("aplica abono solo a ítems personalizados y descuento solo a ítems descontables", () => {
    const totals = computeOrderTotals(
      [
        { kind: "product", quantity: 1, unitPrice: 100000, payNowPct: 1 },
        { kind: "configured", quantity: 1, unitPrice: 200000, payNowPct: 0.5 },
        { kind: "sample", quantity: 1, unitPrice: 990, payNowPct: 1 },
      ],
      { coupon: { code: "X", kind: "percent", value: 10, description: "", active: true }, shipping: 4990, taxRate: 0.19 },
    );
    expect(totals.discount).toBe(30000);
    expect(totals.total).toBe(100000 + 200000 + 990 - 30000 + 4990);
    expect(totals.payNow).toBe(90000 + 90000 + 990 + 4990);
    expect(totals.balance).toBe(totals.total - totals.payNow);
  });
});
