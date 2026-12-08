/**
 * Compra de telas: por metro (mínimo 0,5 m, tramos de 0,1 m) y muestras
 * (las primeras N sin costo, las siguientes con precio).
 */
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Fabric, FabricVariant } from "@/domain";
import { buildSeedDb } from "@/data/seed";
import { formatCLP } from "@/lib/format";
import { addFabricMeters, addSampleToCart, removeFromCart } from "@/services/cart";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { getSession, resetSession, useSessionStore } from "@/store/session-store";
import { buyMeters } from "../actions";
import { BuyByMeter } from "../buy-by-meter";
import { variantStatus, type VariantStatus } from "../lib";
import { SamplesView, SampleTray } from "../samples-view";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/telas/muestras",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
});

/** Un color con stock suficiente para comprar al menos 2 m. */
function stockedVariant(): { fabric: Fabric; variant: FabricVariant; status: VariantStatus } {
  const db = getDb();
  for (const fabric of db.fabrics.filter((f) => f.active)) {
    for (const variant of fabric.variants) {
      const status = variantStatus(db, fabric, variant);
      if (status.availability === "in_stock" && status.maxMeters >= 2) return { fabric, variant, status };
    }
  }
  throw new Error("sin telas con stock en el seed");
}

/** Los primeros n colores (de telas distintas cuando es posible) con muestra disponible. */
function sampleVariants(n: number) {
  const out: Array<{ fabric: Fabric; variant: FabricVariant }> = [];
  for (const fabric of getDb().fabrics.filter((f) => f.active && f.sampleAvailable)) {
    out.push({ fabric, variant: fabric.variants[0]! });
    if (out.length === n) return out;
  }
  throw new Error("sin muestras suficientes en el seed");
}

describe("compra por metro", () => {
  it("permite bajar hasta 0,5 m (no menos) y agrega esa cantidad al carro con el total en vivo", async () => {
    const user = userEvent.setup();
    const { fabric, variant, status } = stockedVariant();
    render(<BuyByMeter fabric={fabric} variant={variant} status={status} />);

    const input = screen.getByRole("textbox", { name: `Metros de ${fabric.name}` });
    const minus = screen.getByRole("button", { name: "Disminuir" });
    expect(input).toHaveValue("1");
    expect(screen.getByText(formatCLP(fabric.pricePerMeter))).toBeInTheDocument();

    for (let i = 0; i < 5; i++) await user.click(minus);
    expect(input).toHaveValue("0,5");
    expect(minus).toBeDisabled();
    expect(screen.getByText(formatCLP(Math.round(fabric.pricePerMeter * 0.5)))).toBeInTheDocument();

    // Un valor escrito bajo el mínimo vuelve a 0,5 m.
    fireEvent.change(input, { target: { value: "0,2" } });
    expect(input).toHaveValue("0,5");

    await user.click(screen.getByRole("button", { name: /Agregar 0,5 m al carro/ }));
    await waitFor(() => expect(getSession().cart).toHaveLength(1));
    const item = getSession().cart[0]!;
    expect(item).toMatchObject({ kind: "fabric_meter", fabricId: fabric.id, fabricVariantId: variant.id, quantity: 0.5, meters: 0.5, unitPrice: fabric.pricePerMeter });
  });

  it("sube en tramos de 0,1 m sin errores de redondeo", async () => {
    const user = userEvent.setup();
    const { fabric, variant, status } = stockedVariant();
    render(<BuyByMeter fabric={fabric} variant={variant} status={status} />);
    const plus = screen.getByRole("button", { name: "Aumentar" });
    for (let i = 0; i < 3; i++) await user.click(plus);
    expect(screen.getByRole("textbox", { name: `Metros de ${fabric.name}` })).toHaveValue("1,3");
    expect(screen.getByRole("button", { name: /Agregar 1,3 m al carro/ })).toBeInTheDocument();
  });

  it("el servicio rechaza menos de 0,5 m y acumula metros del mismo color", () => {
    const { fabric, variant } = stockedVariant();
    const r = addFabricMeters(fabric.id, variant.id, 0.3);
    expect(r).toEqual({ ok: false, error: "El mínimo de venta es 0,5 m." });
    act(() => void expect(buyMeters(fabric, variant, 0.4)).toBe(false));
    expect(getSession().cart).toHaveLength(0);

    act(() => void addFabricMeters(fabric.id, variant.id, 0.5));
    act(() => void addFabricMeters(fabric.id, variant.id, 0.7));
    expect(getSession().cart).toHaveLength(1);
    expect(getSession().cart[0]!.quantity).toBe(1.2);
  });

  it("sin stock no ofrece comprar y explica la reposición", () => {
    const { fabric, variant } = stockedVariant();
    const status: VariantStatus = { availability: "out_of_stock", label: "Sin stock", tone: "danger", detail: `Reposición en ${fabric.restockDays} días`, availableM: 0, canBuy: false, maxMeters: 0 };
    render(<BuyByMeter fabric={fabric} variant={variant} status={status} />);
    expect(screen.queryByRole("button", { name: /al carro/ })).not.toBeInTheDocument();
    expect(screen.getByText("Sin stock")).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`Reposición en ${fabric.restockDays} días`))).toBeInTheDocument();
  });
});

describe("muestras gratuitas y pagadas", () => {
  it("las primeras muestras son sin costo y las siguientes se cobran", () => {
    const { freeCount, unitPrice } = getDb().settings.samples;
    const picks = sampleVariants(freeCount + 1);
    act(() => {
      for (const { fabric, variant } of picks) expect(addSampleToCart(fabric.id, variant.id).ok).toBe(true);
    });
    const prices = getSession().cart.filter((i) => i.kind === "sample").map((i) => i.unitPrice);
    expect(prices).toEqual([...Array(freeCount).fill(0), unitPrice]);

    // No se puede pedir dos veces el mismo color.
    expect(addSampleToCart(picks[0]!.fabric.id, picks[0]!.variant.id)).toMatchObject({ ok: false });

    // Al quitar una gratuita, la pagada pasa a ser sin costo.
    act(() => removeFromCart(getSession().cart[0]!.id));
    expect(getSession().cart.map((i) => i.unitPrice)).toEqual(Array(freeCount).fill(0));
  });

  it("la bandeja muestra «Sin costo» para las gratuitas y el precio para las demás", () => {
    const { freeCount, unitPrice } = getDb().settings.samples;
    act(() => {
      for (const { fabric, variant } of sampleVariants(freeCount + 1)) addSampleToCart(fabric.id, variant.id);
    });
    render(<SampleTray />);
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(freeCount + 1);
    expect(within(list).getAllByText("Sin costo")).toHaveLength(freeCount);
    expect(within(list).getByText(formatCLP(unitPrice))).toBeInTheDocument();
    expect(screen.getByText("Total muestras").nextElementSibling).toHaveTextContent(formatCLP(unitPrice));
    expect(screen.getByRole("link", { name: "Solicitar muestras" })).toHaveAttribute("href", "/checkout");
  });

  it("desde el selector de muestras se agregan y quitan colores", async () => {
    const user = userEvent.setup();
    const { freeCount, unitPrice } = getDb().settings.samples;
    const picks = sampleVariants(freeCount + 1);
    render(<SamplesView />);
    for (const { fabric, variant } of picks) await user.click(screen.getByRole("button", { name: `Agregar muestra de ${fabric.name} color ${variant.name}` }));

    const samples = getSession().cart.filter((i) => i.kind === "sample");
    expect(samples.map((i) => i.unitPrice)).toEqual([...Array(freeCount).fill(0), unitPrice]);
    const last = picks[picks.length - 1]!;
    const toggle = screen.getByRole("button", { name: `Quitar muestra de ${last.fabric.name} color ${last.variant.name}` });
    expect(toggle).toHaveAttribute("aria-pressed", "true");

    await user.click(toggle);
    expect(getSession().cart.filter((i) => i.kind === "sample")).toHaveLength(freeCount);
  });
});
