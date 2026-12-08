/**
 * Ajustes de inventario desde el panel: unidades de productos (con motivo y
 * bitácora) y metros de tela (rollos, retazos y reservas).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { getDb, replaceDb } from "@/store/db-store";
import { stockAlerts, variantStock } from "@/services/inventory";
import { addFabricRoll, adjustProductStock, adjustRoll, inventoryMovements, registerRemnant, releaseReservation, reserveFabric, setReorderPoint } from "@/services/admin/inventory";

const firstStockVariant = () => {
  const p = getDb().products.find((x) => x.active && x.commerceMode === "direct" && x.variants.some((v) => !v.madeToOrder))!;
  return { product: p, variant: p.variants.find((v) => !v.madeToOrder)! };
};

const someFabric = () => {
  const f = getDb().fabrics.find((x) => x.active && x.variants.length)!;
  return { fabric: f, variant: f.variants[0]! };
};

describe("inventario · productos (unidades)", () => {
  beforeEach(() => replaceDb(buildSeedDb(), { save: false }));

  it("ajusta el stock con motivo y lo registra en la bitácora", () => {
    const { product, variant } = firstStockVariant();
    const before = inventoryMovements(getDb()).length;
    expect(adjustProductStock(product.id, variant.id, variant.stock + 5, "Conteo físico", "Carolina")).toEqual({ ok: true });
    const updated = getDb().products.find((p) => p.id === product.id)!.variants.find((v) => v.id === variant.id)!;
    expect(updated.stock).toBe(variant.stock + 5);
    const log = inventoryMovements(getDb());
    expect(log.length).toBe(before + 1);
    expect(log[0]!.kind).toBe("Ajuste de stock");
    expect(log[0]!.detail).toContain("(+5)");
    expect(log[0]!.detail).toContain("Conteo físico");
  });

  it("rechaza stock negativo, decimal o sin motivo", () => {
    const { product, variant } = firstStockVariant();
    expect(adjustProductStock(product.id, variant.id, -1, "x").ok).toBe(false);
    expect(adjustProductStock(product.id, variant.id, 1.5, "x").ok).toBe(false);
    expect(adjustProductStock(product.id, variant.id, 3, "  ").ok).toBe(false);
    expect(getDb().products.find((p) => p.id === product.id)!.variants.find((v) => v.id === variant.id)!.stock).toBe(variant.stock);
  });

  it("el punto de reorden genera (o quita) la alerta de stock bajo", () => {
    const { product, variant } = firstStockVariant();
    adjustProductStock(product.id, variant.id, 2, "Venta en tienda física");
    setReorderPoint(product.id, variant.id, 5);
    expect(stockAlerts(getDb()).some((a) => a.variantId === variant.id && a.severity === "bajo" && a.unit === "un")).toBe(true);
    setReorderPoint(product.id, variant.id, 1);
    expect(stockAlerts(getDb()).some((a) => a.variantId === variant.id)).toBe(false);
  });
});

describe("inventario · telas (metros, rollos y retazos)", () => {
  beforeEach(() => replaceDb(buildSeedDb(), { save: false }));

  it("ingresar un rollo y un retazo suma metros; disponible = físico − reservas", () => {
    const { fabric, variant } = someFabric();
    const s0 = variantStock(getDb(), variant.id);
    const roll = addFabricRoll({ fabricId: fabric.id, variantId: variant.id, lengthM: 50, lot: "L-TEST" });
    expect(roll.ok).toBe(true);
    const rem = registerRemnant({ fabricId: fabric.id, variantId: variant.id, lengthM: 2.4 });
    expect(rem.ok).toBe(true);
    const s1 = variantStock(getDb(), variant.id);
    expect(s1.total).toBeCloseTo(s0.total + 52.4, 1);
    expect(s1.rolls).toBe(s0.rolls + 1);
    expect(s1.remnants).toBe(s0.remnants + 1);
    expect(s1.available).toBeCloseTo(Math.max(0, s1.total - s1.reserved), 1);
  });

  it("reservar descuenta del disponible y liberar lo devuelve sin tocar los rollos", () => {
    const { fabric, variant } = someFabric();
    addFabricRoll({ fabricId: fabric.id, variantId: variant.id, lengthM: 30 });
    const s0 = variantStock(getDb(), variant.id);
    expect(reserveFabric({ fabricId: fabric.id, variantId: variant.id, meters: s0.available + 1 }).ok).toBe(false);
    const res = reserveFabric({ fabricId: fabric.id, variantId: variant.id, meters: 6.5, note: "Prueba" });
    expect(res.ok).toBe(true);
    expect(variantStock(getDb(), variant.id).available).toBeCloseTo(s0.available - 6.5, 1);
    expect(releaseReservation(res.reservationId!, "Cliente cambió de tela")).toEqual({ ok: true });
    const s2 = variantStock(getDb(), variant.id);
    expect(s2.available).toBeCloseTo(s0.available, 1);
    expect(s2.total).toBeCloseTo(s0.total, 1);
    expect(inventoryMovements(getDb())[0]!.kind).toBe("Reserva liberada");
  });

  it("ajusta los metros de un rollo con motivo (merma)", () => {
    const { fabric, variant } = someFabric();
    const r = addFabricRoll({ fabricId: fabric.id, variantId: variant.id, lengthM: 20 });
    expect(adjustRoll(r.rollId!, 18.5, "Merma por defecto de tejido")).toEqual({ ok: true });
    expect(getDb().fabricRolls.find((x) => x.id === r.rollId)!.remainingM).toBe(18.5);
    expect(adjustRoll(r.rollId!, 10, "").ok).toBe(false);
    expect(addFabricRoll({ fabricId: fabric.id, variantId: variant.id, lengthM: 0 }).ok).toBe(false);
    expect(registerRemnant({ fabricId: fabric.id, variantId: variant.id, lengthM: 25 }).ok).toBe(false);
  });
});
