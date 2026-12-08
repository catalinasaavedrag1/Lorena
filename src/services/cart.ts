/**
 * Carrito: reglas puras (precios de muestras, despacho, validaciones) y
 * acciones sobre la sesión. Las configuraciones a medida nunca se fusionan
 * por SKU: cada una conserva sus especificaciones.
 */
import type { CartItem, ConfiguratorId, Coupon, Db, DeliveryMethod, ItemVisual, LabelValue, PriceBreakdown, Product, Quote, Settings } from "@/domain";
import { uid } from "@/lib/ids";
import { getDb } from "@/store/db-store";
import { getSession, updateSession } from "@/store/session-store";
import { productById, productVisual, variantLabel } from "./catalog";
import { fabricById } from "./fabrics";
import { productVariantAvailability } from "./inventory";
import { computeOrderTotals, isDiscountable } from "./pricing/totals";

export type CartResult = { ok: true; item?: CartItem } | { ok: false; error: string };

// ——— Reglas puras

/** Asigna precio a las muestras: las primeras N son gratuitas. */
export function normalizeSamples(items: CartItem[], settings: Settings): CartItem[] {
  let index = 0;
  return items.map((item) => {
    if (item.kind !== "sample") return item;
    const unitPrice = index < settings.samples.freeCount ? 0 : settings.samples.unitPrice;
    index++;
    return item.unitPrice === unitPrice ? item : { ...item, unitPrice };
  });
}

export const isSampleOnly = (items: CartItem[]) => items.length > 0 && items.every((i) => i.kind === "sample");
export const needsShipping = (items: CartItem[]) => items.some((i) => i.kind !== "quote_deposit");

export function zoneFor(settings: Settings, region: string | undefined) {
  return settings.shipping.zones.find((z) => region && z.regions.includes(region));
}

export function shippingQuote(items: CartItem[], settings: Settings, method: DeliveryMethod, region?: string) {
  if (!needsShipping(items) || method === "retiro") return { cost: 0, days: { min: 1, max: 2 }, free: false, label: method === "retiro" ? "Retiro en tienda" : "Sin despacho" };
  const zone = zoneFor(settings, region);
  const days = zone?.days ?? { min: 3, max: 7 };
  if (isSampleOnly(items)) return { cost: settings.samples.shippingCost, days: { min: 2, max: 4 }, free: false, label: "Envío de muestras" };
  const merchandise = items.filter((i) => i.kind !== "quote_deposit" && i.kind !== "sample").reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  if (merchandise >= settings.shipping.freeThreshold) return { cost: 0, days, free: true, label: "Despacho gratis" };
  return { cost: zone?.cost ?? settings.shipping.zones[0]?.cost ?? 0, days, free: false, label: zone ? `Despacho ${zone.name}` : "Despacho" };
}

export function findCoupon(settings: Settings, code: string | undefined): Coupon | undefined {
  if (!code) return undefined;
  return settings.coupons.find((c) => c.active && c.code.toUpperCase() === code.trim().toUpperCase());
}

export function cartTotals(items: CartItem[], settings: Settings, opts: { couponCode?: string; shipping?: number } = {}) {
  const coupon = findCoupon(settings, opts.couponCode);
  return computeOrderTotals(items, { coupon, shipping: opts.shipping ?? 0, taxRate: settings.taxRate });
}

export function couponMessage(settings: Settings, items: CartItem[], code: string): string | null {
  const coupon = findCoupon(settings, code);
  if (!coupon) return "El cupón no existe o no está vigente.";
  const discountable = items.filter(isDiscountable).reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  if (discountable === 0) return "El cupón no aplica a muestras ni a abonos de cotizaciones.";
  if (coupon.minSubtotal && discountable < coupon.minSubtotal) return `Este cupón requiere compras desde $${coupon.minSubtotal.toLocaleString("es-CL")}.`;
  return null;
}

export const cartLeadTime = (items: CartItem[]) =>
  items.reduce((acc, i) => ({ min: Math.max(acc.min, i.leadTime.min), max: Math.max(acc.max, i.leadTime.max) }), { min: 0, max: 0 });

/** Problemas que impiden pagar (stock, cotizaciones no aprobadas, configuraciones en revisión). */
export function cartIssues(db: Db, items: CartItem[]): Array<{ itemId: string; message: string }> {
  const issues: Array<{ itemId: string; message: string }> = [];
  for (const item of items) {
    if (item.kind === "product") {
      const p = productById(db, item.productId);
      const v = p?.variants.find((x) => x.id === item.variantId);
      if (!p || !v || !p.active) issues.push({ itemId: item.id, message: "Este producto ya no está disponible." });
      else if (productVariantAvailability(p, v) === "out_of_stock") issues.push({ itemId: item.id, message: "Sin stock disponible." });
      else if (!v.madeToOrder && p.commerceMode === "direct" && item.quantity > v.stock) issues.push({ itemId: item.id, message: `Solo quedan ${v.stock} unidades.` });
    }
    if (item.kind === "quote_deposit") {
      const q = db.quotes.find((x) => x.id === item.quoteId);
      if (!q || q.status !== "aprobado") issues.push({ itemId: item.id, message: "La cotización debe estar aprobada para pagar el abono." });
      else if (q.depositOrderId) issues.push({ itemId: item.id, message: "El abono de esta cotización ya fue pagado." });
    }
    if ((item.kind === "fabric_meter" || item.kind === "sample") && !fabricById(db, item.fabricId)?.active) issues.push({ itemId: item.id, message: "Esta tela ya no está disponible." });
  }
  return issues;
}

// ——— Acciones

function setCart(recipe: (items: CartItem[]) => CartItem[]) {
  const settings = getDb().settings;
  updateSession((s) => ({ cart: normalizeSamples(recipe(s.cart), settings) }));
}

export function addProductToCart(productId: string, variantId: string, quantity = 1): CartResult {
  const db = getDb();
  const product = productById(db, productId);
  const variant = product?.variants.find((v) => v.id === variantId);
  if (!product || !variant) return { ok: false, error: "Producto no encontrado." };
  if (product.commerceMode !== "direct") return { ok: false, error: "Este producto se configura o cotiza." };
  const availability = productVariantAvailability(product, variant);
  if (availability === "out_of_stock") return { ok: false, error: "Sin stock para esta variante." };
  const existing = getSession().cart.find((i) => i.kind === "product" && i.variantId === variantId);
  const nextQty = (existing?.quantity ?? 0) + quantity;
  if (!variant.madeToOrder && nextQty > variant.stock) return { ok: false, error: `Solo hay ${variant.stock} unidades disponibles.` };
  let item: CartItem;
  if (existing) {
    item = { ...existing, quantity: nextQty };
    setCart((items) => items.map((i) => (i.id === existing.id ? item : i)));
  } else {
    item = productCartItem(db, product, variantId, quantity);
    setCart((items) => [...items, item]);
  }
  return { ok: true, item };
}

export function productCartItem(db: Db, product: Product, variantId: string, quantity: number): CartItem {
  const variant = product.variants.find((v) => v.id === variantId)!;
  return {
    id: uid("ci"),
    kind: "product",
    title: product.name,
    subtitle: variantLabel(db, product, variant),
    productId: product.id,
    variantId,
    quantity,
    unitPrice: variant.price,
    priceMode: "fixed",
    payNowPct: 1,
    specs: [{ label: "SKU", value: variant.sku }],
    leadTime: variant.madeToOrder ? product.leadTime : { min: 1, max: 3 },
    visual: productVisual(db, product, variant),
    href: `/producto/${product.slug}`,
    addedAt: new Date().toISOString(),
  };
}

export function addFabricMeters(fabricId: string, variantId: string, meters: number): CartResult {
  const db = getDb();
  const fabric = fabricById(db, fabricId);
  const variant = fabric?.variants.find((v) => v.id === variantId);
  if (!fabric || !variant) return { ok: false, error: "Tela no encontrada." };
  const m = Math.round(meters * 10) / 10;
  if (!(m >= 0.5)) return { ok: false, error: "El mínimo de venta es 0,5 m." };
  const existing = getSession().cart.find((i) => i.kind === "fabric_meter" && i.fabricVariantId === variantId);
  const item: CartItem = existing
    ? { ...existing, quantity: Math.round((existing.quantity + m) * 10) / 10, meters: Math.round((existing.quantity + m) * 10) / 10 }
    : {
        id: uid("ci"),
        kind: "fabric_meter",
        title: `${fabric.name} por metro`,
        subtitle: `${variant.name} · ${fabric.code}`,
        fabricId,
        fabricVariantId: variantId,
        quantity: m,
        meters: m,
        unitPrice: fabric.pricePerMeter,
        priceMode: "fixed",
        payNowPct: 1,
        specs: [
          { label: "Ancho del rollo", value: `${fabric.rollWidthCm} cm` },
          { label: "Composición", value: fabric.composition },
        ],
        leadTime: { min: 1, max: 3 },
        visual: { render: "fabric-bolt", hex: variant.hex, accentHex: variant.accentHex, pattern: fabric.pattern, texture: fabric.texture },
        href: `/telas/${fabric.slug}`,
        addedAt: new Date().toISOString(),
      };
  setCart((items) => (existing ? items.map((i) => (i.id === existing.id ? item : i)) : [...items, item]));
  return { ok: true, item };
}

export function addSampleToCart(fabricId: string, variantId: string): CartResult {
  const db = getDb();
  const fabric = fabricById(db, fabricId);
  const variant = fabric?.variants.find((v) => v.id === variantId);
  if (!fabric || !variant) return { ok: false, error: "Tela no encontrada." };
  if (!fabric.sampleAvailable) return { ok: false, error: "Esta tela no tiene muestras disponibles." };
  const cart = getSession().cart;
  if (cart.some((i) => i.kind === "sample" && i.fabricVariantId === variantId)) return { ok: false, error: "Esta muestra ya está en tu carrito." };
  if (cart.filter((i) => i.kind === "sample").length >= db.settings.samples.maxPerRequest) return { ok: false, error: `Puedes pedir hasta ${db.settings.samples.maxPerRequest} muestras por solicitud.` };
  const item: CartItem = {
    id: uid("ci"),
    kind: "sample",
    title: `Muestra ${fabric.name}`,
    subtitle: variant.name,
    fabricId,
    fabricVariantId: variantId,
    quantity: 1,
    unitPrice: db.settings.samples.unitPrice,
    priceMode: "fixed",
    payNowPct: 1,
    specs: [{ label: "Formato", value: "Muestra 15 × 15 cm" }],
    leadTime: { min: 2, max: 4 },
    visual: { render: "fabric-bolt", hex: variant.hex, accentHex: variant.accentHex, pattern: fabric.pattern, texture: fabric.texture },
    href: `/telas/${fabric.slug}`,
    addedAt: new Date().toISOString(),
  };
  setCart((items) => [...items, item]);
  return { ok: true, item };
}

export function addConfiguredToCart(input: {
  configuratorId: ConfiguratorId;
  configurationId: string;
  title: string;
  items: Record<string, unknown>[];
  shared: Record<string, unknown>;
  price: PriceBreakdown;
  specs: LabelValue[];
  visual: ItemVisual;
  productId?: string;
  replaceItemId?: string;
}): CartResult {
  if (input.price.requiresReview) return { ok: false, error: "Esta configuración requiere revisión: solicita una cotización." };
  const item: CartItem = {
    id: input.replaceItemId ?? uid("ci"),
    kind: "configured",
    title: input.title,
    subtitle: input.specs.slice(0, 2).map((s) => s.value).join(" · "),
    productId: input.productId,
    configuratorId: input.configuratorId,
    configurationId: input.configurationId,
    configuration: { items: structuredClone(input.items), shared: structuredClone(input.shared) },
    quantity: 1,
    unitPrice: input.price.total,
    priceMode: "calculated",
    payNowPct: input.price.depositPct,
    specs: input.specs,
    leadTime: input.price.leadTime,
    visual: input.visual,
    href: `/a-medida/${input.configuratorId}?config=${input.configurationId}`,
    addedAt: new Date().toISOString(),
  };
  setCart((items) => (input.replaceItemId && items.some((i) => i.id === input.replaceItemId) ? items.map((i) => (i.id === input.replaceItemId ? item : i)) : [...items, item]));
  return { ok: true, item };
}

export function addQuoteDepositToCart(quote: Quote): CartResult {
  if (quote.status !== "aprobado" || !quote.approval) return { ok: false, error: "La cotización debe estar aprobada." };
  if (quote.depositOrderId) return { ok: false, error: "El abono ya fue pagado." };
  const existing = getSession().cart.find((i) => i.kind === "quote_deposit" && i.quoteId === quote.id);
  if (existing) return { ok: true, item: existing };
  const { totals, alternative, version } = quote.approval.snapshot;
  const item: CartItem = {
    id: uid("ci"),
    kind: "quote_deposit",
    title: `Abono cotización ${quote.number}`,
    subtitle: `Alternativa ${alternative.label}: ${alternative.title}`,
    quoteId: quote.id,
    quantity: 1,
    unitPrice: totals.total,
    priceMode: "fixed",
    payNowPct: version.depositPct,
    specs: [
      { label: "Total aprobado", value: `$${totals.total.toLocaleString("es-CL")}` },
      { label: "Abono", value: `${Math.round(version.depositPct * 100)} %` },
    ],
    leadTime: version.leadTime,
    visual: { render: quote.kind === "tapiceria" ? "armchair" : quote.kind === "instalacion" ? "rod" : "curtain", hex: "#7B8266" },
    href: `/mi-cuenta/cotizaciones/${quote.id}`,
    addedAt: new Date().toISOString(),
  };
  setCart((items) => [...items, item]);
  return { ok: true, item };
}

export function updateCartQuantity(itemId: string, quantity: number): CartResult {
  const db = getDb();
  const item = getSession().cart.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: "Ítem no encontrado." };
  if (item.kind === "sample" || item.kind === "quote_deposit") return { ok: false, error: "La cantidad no es editable." };
  const q = item.kind === "fabric_meter" ? Math.max(0.5, Math.round(quantity * 10) / 10) : Math.max(1, Math.round(quantity));
  if (item.kind === "product") {
    const v = productById(db, item.productId)?.variants.find((x) => x.id === item.variantId);
    if (v && !v.madeToOrder && q > v.stock) return { ok: false, error: `Solo hay ${v.stock} unidades disponibles.` };
  }
  setCart((items) => items.map((i) => (i.id === itemId ? { ...i, quantity: q, meters: i.kind === "fabric_meter" ? q : i.meters } : i)));
  return { ok: true };
}

export function removeFromCart(itemId: string) {
  setCart((items) => items.filter((i) => i.id !== itemId));
}

export function saveForLater(itemId: string) {
  const item = getSession().cart.find((i) => i.id === itemId);
  if (!item) return;
  const settings = getDb().settings;
  updateSession((s) => ({ cart: normalizeSamples(s.cart.filter((i) => i.id !== itemId), settings), savedForLater: [item, ...s.savedForLater] }));
}

export function moveToCart(itemId: string) {
  const item = getSession().savedForLater.find((i) => i.id === itemId);
  if (!item) return;
  const settings = getDb().settings;
  updateSession((s) => ({ savedForLater: s.savedForLater.filter((i) => i.id !== itemId), cart: normalizeSamples([...s.cart, item], settings) }));
}

export function removeSaved(itemId: string) {
  updateSession((s) => ({ savedForLater: s.savedForLater.filter((i) => i.id !== itemId) }));
}

export function applyCoupon(code: string): { ok: boolean; message: string } {
  const db = getDb();
  const error = couponMessage(db.settings, getSession().cart, code);
  if (error) return { ok: false, message: error };
  const coupon = findCoupon(db.settings, code)!;
  updateSession(() => ({ couponCode: coupon.code }));
  return { ok: true, message: coupon.description };
}

export function removeCoupon() {
  updateSession(() => ({ couponCode: undefined }));
}

export function clearCart() {
  updateSession(() => ({ cart: [], couponCode: undefined }));
}
