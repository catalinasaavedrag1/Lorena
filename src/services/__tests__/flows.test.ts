/**
 * Flujos de negocio de punta a punta sobre la capa de servicios simulados:
 * comparten la misma base de datos que usan la tienda, la cuenta y el admin.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import type { CartItem, Product } from "@/domain";
import { getDb, replaceDb } from "@/store/db-store";
import { getSession, resetSession } from "@/store/session-store";
import { defaultValues } from "@/services/configurator/schema";
import { priceSingle } from "@/services/pricing/engine";
import {
  addConfiguredToCart,
  addProductToCart,
  addQuoteDepositToCart,
  addSampleToCart,
  applyCoupon,
  cartIssues,
  cartTotals,
  moveToCart,
  saveForLater,
} from "@/services/cart";
import { placeOrder, type CheckoutInput } from "@/services/orders";
import { approveQuote, createQuoteRequest, draftVersion, quoteById, saveQuoteVersion, sendQuoteVersion } from "@/services/quotes";
import { advanceStage, workOrderById } from "@/services/production";
import { productVariantAvailability } from "@/services/inventory";

const configuratorPreviewVisual = { render: "curtain" as const, hex: "#D4C1A9" };

const checkoutInput: CheckoutInput = {
  customer: { name: "Cliente Prueba", email: "cliente.prueba@example.com", phone: "+56 9 1111 2222" },
  delivery: { method: "despacho" as const, region: "Región Metropolitana", comuna: "Ñuñoa", address: { label: "Casa", recipient: "Cliente Prueba", phone: "+56 9 1111 2222", street: "Los Aromos", number: "123", region: "Región Metropolitana", comuna: "Ñuñoa" } },
  document: { type: "boleta" as const },
  payment: { method: "credito" as const },
};

function directProduct(): { product: Product; variantId: string } {
  const db = getDb();
  for (const product of db.products) {
    if (!product.active || product.commerceMode !== "direct") continue;
    const variant = product.variants.find((v) => !v.madeToOrder && v.stock >= 3 && productVariantAvailability(product, v) !== "out_of_stock");
    if (variant) return { product, variantId: variant.id };
  }
  throw new Error("El seed no tiene productos de compra directa con stock");
}

function configured(width: number) {
  const db = getDb();
  const schema = db.configurators.find((c) => c.id === "cortinas")!;
  const values = { ...defaultValues(schema), windowWidth: width - 30, railWidth: width };
  const price = priceSingle(schema, values, { fabrics: db.fabrics, pricing: db.pricing, applications: db.fabricApplications });
  return addConfiguredToCart({
    configuratorId: "cortinas",
    configurationId: `cfg_test_${width}`,
    title: "Cortina a medida",
    items: [values],
    shared: {},
    price,
    specs: [{ label: "Ancho riel", value: `${width} cm` }],
    visual: configuratorPreviewVisual,
  });
}

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
});

describe("flujo 1 · compra directa", () => {
  it("agrega variantes, aplica cupón, paga (simulado) y descuenta stock", async () => {
    const { product, variantId } = directProduct();
    const stockBefore = product.variants.find((v) => v.id === variantId)!.stock;
    expect(addProductToCart(product.id, variantId, 1).ok).toBe(true);
    expect(addProductToCart(product.id, variantId, 1).ok).toBe(true);
    // La misma variante se suma en una sola línea.
    expect(getSession().cart).toHaveLength(1);
    expect(getSession().cart[0]!.quantity).toBe(2);

    const coupon = getDb().settings.coupons.find((c) => c.active && !c.minSubtotal) ?? getDb().settings.coupons.find((c) => c.active)!;
    applyCoupon(coupon.code);

    const result = await placeOrder(checkoutInput);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.number).toMatch(/^PED-\d+$/);
    expect(result.order.payment.reference).toMatch(/^SIM-/);
    expect(result.order.totals.total).toBe(result.order.totals.subtotal - result.order.totals.discount + result.order.totals.shipping);
    expect(getSession().cart).toHaveLength(0);
    expect(getSession().lastOrderId).toBe(result.order.id);

    const after = getDb().products.find((p) => p.id === product.id)!.variants.find((v) => v.id === variantId)!;
    expect(after.stock).toBe(stockBefore - 2);
    // El pedido aparece en el admin (notificación) y en la cuenta del cliente.
    expect(getDb().notifications[0]!.href).toBe(`/admin/pedidos/${result.order.id}`);
    expect(getDb().orders[0]!.customerId).toBe(getSession().customerId);
  });

  it("no permite superar el stock disponible", () => {
    const { product, variantId } = directProduct();
    const stock = product.variants.find((v) => v.id === variantId)!.stock;
    const r = addProductToCart(product.id, variantId, stock + 1);
    expect(r.ok).toBe(false);
  });
});

describe("flujo 2 · confección a medida", () => {
  it("nunca fusiona configuraciones distintas y crea órdenes de trabajo con abono", async () => {
    expect(configured(180).ok).toBe(true);
    expect(configured(240).ok).toBe(true);
    const cart = getSession().cart;
    expect(cart.filter((i) => i.kind === "configured")).toHaveLength(2);
    expect(cart[0]!.unitPrice).toBeLessThan(cart[1]!.unitPrice);

    const totals = cartTotals(cart, getDb().settings);
    expect(totals.balance).toBeGreaterThan(0);
    expect(totals.payNow + totals.balance).toBe(totals.total);

    const result = await placeOrder(checkoutInput);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.workOrderIds).toHaveLength(2);
    expect(result.order.payment.status).toBe("abono_pagado");
    const wo = workOrderById(getDb(), result.order.workOrderIds[0]);
    expect(wo?.kind).toBe("confeccion");
    // El taller avanza la etapa y el cliente ve el progreso.
    const before = wo!.stage;
    advanceStage(wo!.id, "Corte listo");
    expect(workOrderById(getDb(), wo!.id)!.stage).not.toBe(before);
  });

  it("edita una configuración en su misma línea", () => {
    const first = configured(180);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const db = getDb();
    const schema = db.configurators.find((c) => c.id === "cortinas")!;
    const values = { ...defaultValues(schema), windowWidth: 270, railWidth: 300 };
    const price = priceSingle(schema, values, { fabrics: db.fabrics, pricing: db.pricing, applications: db.fabricApplications });
    addConfiguredToCart({ configuratorId: "cortinas", configurationId: "cfg_test_180", title: "Cortina a medida", items: [values], shared: {}, price, specs: [], visual: configuratorPreviewVisual, replaceItemId: first.item!.id });
    expect(getSession().cart).toHaveLength(1);
    expect(getSession().cart[0]!.unitPrice).toBe(price.total);
  });
});

describe("flujo 3 · muestras y guardados", () => {
  it("las primeras muestras son gratuitas y se recalculan al guardar para después", () => {
    const db = getDb();
    const fabrics = db.fabrics.filter((f) => f.active).slice(0, 4);
    for (const f of fabrics) addSampleToCart(f.id, f.variants[0]!.id);
    const samples = () => getSession().cart.filter((i) => i.kind === "sample");
    const free = db.settings.samples.freeCount;
    expect(samples().filter((i) => i.unitPrice === 0)).toHaveLength(Math.min(free, 4));
    const paid = samples().find((i) => i.unitPrice > 0);
    if (paid) {
      saveForLater(samples()[0]!.id);
      expect(samples().every((i) => i.unitPrice === 0)).toBe(true);
      moveToCart(getSession().savedForLater[0]!.id);
      expect(samples().filter((i) => i.unitPrice > 0)).toHaveLength(1);
    }
  });
});

describe("flujo 4 · cotización de tapicería → aprobación → abono → producción", () => {
  it("recorre el ciclo completo cliente ↔ administración", async () => {
    const quote = await createQuoteRequest({
      kind: "tapiceria",
      items: [{ id: "it1", title: "Sillón de un cuerpo", configuratorId: "tapiceria", quantity: 1, values: {}, photos: [], summary: [{ label: "Mueble", value: "Sillón" }] }],
      contact: { name: "Cliente Prueba", email: "tapiceria.prueba@example.com", phone: "+56 9 3333 4444", region: "Región Metropolitana", comuna: "Providencia" },
    });
    expect(quote.number).toMatch(/^COT-/);
    expect(quote.status).toBe("recibida");
    expect(getDb().notifications[0]!.href).toBe(`/admin/cotizaciones/${quote.id}`);

    // No se puede pagar un abono sin aprobación.
    expect(addQuoteDepositToCart(quoteById(getDb(), quote.id)!).ok).toBe(false);

    // Administración: prepara versión con alternativas y la envía.
    const version = draftVersion(getDb(), quoteById(getDb(), quote.id)!, "Equipo");
    version.alternatives = [
      { ...version.alternatives[0]!, label: "A", title: "Tela lino", lines: [{ id: "l1", kind: "labor", description: "Retapizado", quantity: 1, unit: "servicio", unitPrice: 150000 }] },
      { ...version.alternatives[0]!, id: "alt_b", label: "B", title: "Tela terciopelo", recommended: false, lines: [{ id: "l2", kind: "labor", description: "Retapizado", quantity: 1, unit: "servicio", unitPrice: 190000 }] },
    ];
    saveQuoteVersion(quote.id, version);
    expect(quoteById(getDb(), quote.id)!.status).toBe("en_revision");
    await sendQuoteVersion(quote.id, version.id, "Equipo");
    expect(quoteById(getDb(), quote.id)!.status).toBe("enviado");

    // Cliente aprueba la alternativa B: se congela una copia de lo aprobado.
    await approveQuote(quote.id, "alt_b");
    const approved = quoteById(getDb(), quote.id)!;
    expect(approved.status).toBe("aprobado");
    expect(approved.approval?.snapshot.alternative.title).toBe("Tela terciopelo");
    const snapshotTotal = approved.approval!.snapshot.totals.total;

    // Cambios posteriores a la versión no alteran lo aprobado.
    saveQuoteVersion(quote.id, { ...version, alternatives: version.alternatives.map((a) => ({ ...a, lines: a.lines.map((l) => ({ ...l, unitPrice: 1 })) })) });
    expect(quoteById(getDb(), quote.id)!.approval!.snapshot.totals.total).toBe(snapshotTotal);

    // Abono simulado → orden de trabajo de tapicería.
    expect(addQuoteDepositToCart(approved).ok).toBe(true);
    const deposit = getSession().cart.find((i) => i.kind === "quote_deposit") as CartItem;
    expect(cartIssues(getDb(), getSession().cart)).toHaveLength(0);
    const result = await placeOrder({ ...checkoutInput, delivery: { method: "retiro" } });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.totals.payNow).toBe(Math.round(deposit.unitPrice * deposit.payNowPct));
    const paid = quoteById(getDb(), quote.id)!;
    expect(paid.depositOrderId).toBe(result.order.id);
    expect(paid.workOrderIds.length).toBe(1);
    expect(workOrderById(getDb(), paid.workOrderIds[0])?.kind).toBe("tapiceria");
  });
});
