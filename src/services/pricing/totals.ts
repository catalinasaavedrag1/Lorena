import type { CartItem, Coupon, OrderTotals, QuoteAlternative, QuoteLine, QuoteTotals } from "@/domain";

export const lineNet = (l: Pick<QuoteLine, "quantity" | "unitPrice">) => Math.round(l.quantity * l.unitPrice);

/** Totales de una alternativa de presupuesto (líneas en valores netos). */
export function computeQuoteTotals(alt: Pick<QuoteAlternative, "lines" | "discountPct">, depositPct: number, taxRate: number): QuoteTotals {
  const net = alt.lines.reduce((s, l) => s + lineNet(l), 0);
  const discount = Math.round((net * (alt.discountPct || 0)) / 100);
  const taxable = net - discount;
  const tax = Math.round(taxable * taxRate);
  const total = taxable + tax;
  const deposit = Math.round(total * depositPct);
  return { net, discount, tax, total, deposit, balance: total - deposit };
}

/** Partes del carrito que admiten descuentos (no aplican a abonos de cotizaciones ni muestras). */
export function isDiscountable(item: Pick<CartItem, "kind">): boolean {
  return item.kind === "product" || item.kind === "configured" || item.kind === "fabric_meter";
}

export function couponDiscount(coupon: Coupon | undefined, discountableSubtotal: number): number {
  if (!coupon || !coupon.active) return 0;
  if (coupon.minSubtotal && discountableSubtotal < coupon.minSubtotal) return 0;
  const raw = coupon.kind === "percent" ? (discountableSubtotal * coupon.value) / 100 : coupon.value;
  return Math.min(Math.round(raw), discountableSubtotal);
}

/** Totales del carrito/pedido. Los precios unitarios incluyen IVA. */
export function computeOrderTotals(
  items: Array<Pick<CartItem, "kind" | "quantity" | "unitPrice" | "payNowPct">>,
  opts: { coupon?: Coupon; shipping: number; taxRate: number },
): OrderTotals & { discountable: number } {
  const lineTotal = (i: (typeof items)[number]) => Math.round(i.unitPrice * i.quantity);
  const subtotal = items.reduce((s, i) => s + lineTotal(i), 0);
  const discountable = items.filter(isDiscountable).reduce((s, i) => s + lineTotal(i), 0);
  const discount = couponDiscount(opts.coupon, discountable);
  const total = subtotal - discount + opts.shipping;
  const tax = Math.round(total - total / (1 + opts.taxRate));
  // Lo que se paga ahora: cada línea según su porcentaje, descontando el cupón de forma proporcional.
  const payItems = items.reduce((s, i) => {
    const lt = lineTotal(i);
    const share = isDiscountable(i) && discountable > 0 ? (lt / discountable) * discount : 0;
    return s + Math.round((lt - share) * i.payNowPct);
  }, 0);
  const payNow = payItems + opts.shipping;
  return { subtotal, discount, shipping: opts.shipping, tax, total, payNow, balance: total - payNow, discountable };
}
