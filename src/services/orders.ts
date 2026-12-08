/**
 * Checkout simulado: crea el pedido, registra abonos de cotizaciones, genera
 * órdenes de trabajo para confecciones y descuenta inventario.
 * No existe integración con medios de pago reales.
 */
import type { Address, AdminNotification, CartItem, Db, DeliveryMethod, DocumentType, Order, OrderItem, OrderStatus, PaymentMethod, WorkOrder } from "@/domain";
import { addBusinessDays, addDays, isoDay } from "@/lib/dates";
import { uid } from "@/lib/ids";
import { simulateLatency } from "@/lib/delay";
import { entity, getDb, updateDb } from "@/store/db-store";
import { getSession, updateSession } from "@/store/session-store";
import { cartIssues, cartLeadTime, cartTotals, findCoupon, shippingQuote } from "./cart";
import { findOrCreateCustomer, signIn } from "./customers";
import { createWorkOrdersForQuote } from "./quotes";

export const orderById = (db: Db, id: string | undefined) => db.orders.find((o) => o.id === id);
export const ordersOf = (db: Db, customerId: string | undefined) => db.orders.filter((o) => o.customerId === customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export interface CheckoutInput {
  customer: { name: string; email: string; phone: string; rut?: string };
  delivery: { method: DeliveryMethod; address?: Omit<Address, "id">; region?: string; comuna?: string; date?: string };
  document: { type: DocumentType; rut?: string; businessName?: string; businessActivity?: string };
  payment: { method: PaymentMethod };
  saveAddress?: boolean;
}

export type CheckoutResult = { ok: true; order: Order } | { ok: false; error: string };

/** Flujo de estados de pedido para la línea de tiempo del cliente. */
export function orderTimeline(order: Order): Array<{ status: OrderStatus; label: string; done: boolean; at?: string }> {
  const flow: OrderStatus[] = order.delivery.method === "retiro" ? ["pagado", "en_preparacion", "listo_retiro", "entregado"] : ["pagado", "en_preparacion", "despachado", "entregado"];
  if (order.items.some((i) => i.kind === "configured" || i.kind === "quote_deposit")) flow.splice(2, 0, "en_confeccion");
  const labels: Record<OrderStatus, string> = { pagado: "Pago confirmado", en_preparacion: "En preparación", en_confeccion: "En confección", despachado: "Despachado", listo_retiro: "Listo para retiro", entregado: "Entregado", cancelado: "Cancelado" };
  const reachedIndex = flow.indexOf(order.status);
  return flow.map((s, i) => ({ status: s, label: labels[s], done: order.status === "cancelado" ? false : i <= reachedIndex, at: order.events.find((e) => e.status === s)?.at }));
}

function consumeInventory(items: CartItem[]) {
  const variantQty = new Map<string, number>();
  for (const i of items) if (i.kind === "product" && i.variantId) variantQty.set(i.variantId, (variantQty.get(i.variantId) ?? 0) + i.quantity);
  const fabricMeters = new Map<string, number>();
  for (const i of items) if (i.kind === "fabric_meter" && i.fabricVariantId) fabricMeters.set(i.fabricVariantId, (fabricMeters.get(i.fabricVariantId) ?? 0) + i.quantity);
  updateDb((db) => {
    const products = db.products.map((p) =>
      p.variants.some((v) => variantQty.has(v.id))
        ? { ...p, salesCount: p.salesCount + p.variants.reduce((s, v) => s + (variantQty.get(v.id) ?? 0), 0), variants: p.variants.map((v) => (variantQty.has(v.id) && !v.madeToOrder ? { ...v, stock: Math.max(0, v.stock - variantQty.get(v.id)!) } : v)) }
        : p,
    );
    // Telas: se descuentan primero de remanentes y luego del rollo con menos metros.
    const remaining = new Map(fabricMeters);
    const rolls = [...db.fabricRolls]
      .sort((a, b) => Number(b.isRemnant) - Number(a.isRemnant) || a.remainingM - b.remainingM)
      .map((r) => {
        const need = remaining.get(r.variantId);
        if (!need || r.remainingM <= 0) return r;
        const take = Math.min(need, r.remainingM);
        remaining.set(r.variantId, Math.round((need - take) * 10) / 10);
        return { ...r, remainingM: Math.round((r.remainingM - take) * 10) / 10 };
      });
    return { products, fabricRolls: rolls };
  });
}

function workOrdersForConfigured(order: Order, items: OrderItem[]): WorkOrder[] {
  const db = getDb();
  let counter = db.settings.counters.workOrder;
  const today = new Date();
  return items
    .filter((i) => i.kind === "configured")
    .map((item) => {
      counter += 1;
      const kind = item.configuratorId === "tapiceria" ? "tapiceria" : "confeccion";
      const stages = db.settings.pipelines[kind];
      const stage = stages.some((s) => s.id === "abono") ? "abono" : stages[0]!.id;
      const fabricSpec = item.configuration?.items[0]?.fabric as { fabricId?: string; variantId?: string } | undefined;
      return {
        id: uid("wo"),
        number: `OT-${String(counter).padStart(4, "0")}`,
        kind,
        customerId: order.customerId!,
        orderId: order.id,
        title: item.title,
        subject: item.title,
        dimensions: item.specs.find((s) => /medida|riel|mesa|colchón|ancho/i.test(s.label))?.value ?? "",
        fabricId: fabricSpec?.fabricId,
        fabricVariantId: fabricSpec?.variantId,
        materials: [],
        finishes: item.specs.filter((s) => /terminaci|forro|vivo|cierre|relleno/i.test(s.label)).map((s) => `${s.label}: ${s.value}`),
        photos: [],
        progress: [],
        startDate: isoDay(today),
        dueDate: isoDay(addBusinessDays(today, item.leadTime.max)),
        stage,
        stageHistory: stages.slice(0, stages.findIndex((s) => s.id === stage) + 1).map((s) => ({ stage: s.id, at: today.toISOString(), by: "Sistema" })),
        notes: item.specs.map((s) => `${s.label}: ${s.value}`).join(" · "),
        quality: [
          { id: "q1", label: "Medidas verificadas", done: false },
          { id: "q2", label: "Costuras y terminaciones", done: false },
          { id: "q3", label: "Limpieza y embalaje", done: false },
        ],
        total: item.lineTotal,
        balanceDue: item.lineTotal - item.lineDeposit,
        priority: "normal" as const,
        tasks: [],
        createdAt: today.toISOString(),
      } satisfies WorkOrder;
    });
}

export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  await simulateLatency("slow");
  const db = getDb();
  const session = getSession();
  const items = session.cart;
  if (!items.length) return { ok: false, error: "Tu carrito está vacío." };
  const issues = cartIssues(db, items);
  if (issues.length) return { ok: false, error: issues[0]!.message };
  if (input.delivery.method === "despacho" && (!input.delivery.region || !input.delivery.comuna)) return { ok: false, error: "Completa la región y comuna de despacho." };

  const customer = session.customerId ? db.customers.find((c) => c.id === session.customerId) : undefined;
  const owner = customer ?? findOrCreateCustomer({ ...input.customer, region: input.delivery.region, comuna: input.delivery.comuna, street: input.delivery.address?.street, number: input.delivery.address?.number });
  if (!customer) signIn(owner.id);

  const shipping = shippingQuote(items, db.settings, input.delivery.method, input.delivery.region);
  const totals = cartTotals(items, db.settings, { couponCode: session.couponCode, shipping: shipping.cost });
  const orderNumber = db.settings.counters.order + 1;
  const now = new Date();
  const orderItems: OrderItem[] = items.map((i) => ({ ...i, lineTotal: Math.round(i.unitPrice * i.quantity), lineDeposit: Math.round(i.unitPrice * i.quantity * i.payNowPct) }));
  const lead = cartLeadTime(items);
  const order: Order = {
    id: `ord_${orderNumber}`,
    number: `PED-${orderNumber}`,
    createdAt: now.toISOString(),
    customerId: owner.id,
    customer: { name: input.customer.name, email: input.customer.email, phone: input.customer.phone, rut: input.customer.rut },
    items: orderItems,
    delivery: {
      method: input.delivery.method,
      address: input.delivery.address ? { ...input.delivery.address, id: uid("adr") } : undefined,
      region: input.delivery.region,
      comuna: input.delivery.comuna,
      date: input.delivery.date ?? isoDay(addBusinessDays(now, Math.max(shipping.days.max, lead.max))),
      cost: shipping.cost,
      days: { min: Math.max(shipping.days.min, lead.min), max: Math.max(shipping.days.max, lead.max) },
    },
    document: input.document,
    payment: { method: input.payment.method, status: totals.balance > 0 ? "abono_pagado" : "pagado", reference: `SIM-${orderNumber}-${now.getTime().toString(36).slice(-5).toUpperCase()}`, paidAmount: totals.payNow, balanceDue: totals.balance },
    totals: { subtotal: totals.subtotal, discount: totals.discount, shipping: totals.shipping, tax: totals.tax, total: totals.total, payNow: totals.payNow, balance: totals.balance },
    couponCode: findCoupon(db.settings, session.couponCode)?.code,
    status: "pagado",
    events: [{ at: now.toISOString(), status: "pagado", note: "Pago simulado aprobado." }],
    quoteIds: items.filter((i) => i.kind === "quote_deposit" && i.quoteId).map((i) => i.quoteId!),
    workOrderIds: [],
    isSampleOrder: items.every((i) => i.kind === "sample"),
  };

  const configuredWOs = workOrdersForConfigured(order, orderItems);
  order.workOrderIds = configuredWOs.map((w) => w.id);
  const notifications: AdminNotification[] = [
    { id: uid("ntf"), at: now.toISOString(), title: order.isSampleOrder ? "Nueva solicitud de muestras" : "Nuevo pedido", body: `${order.number} · ${owner.name} · $${order.totals.total.toLocaleString("es-CL")}`, href: `/admin/pedidos/${order.id}`, read: false },
  ];
  updateDb((d) => ({
    orders: [order, ...d.orders],
    workOrders: [...configuredWOs, ...d.workOrders],
    notifications: [...notifications, ...d.notifications],
    settings: { ...d.settings, counters: { ...d.settings.counters, order: orderNumber, workOrder: d.settings.counters.workOrder + configuredWOs.length } },
    configurations: d.configurations.map((c) => (items.some((i) => i.configurationId === c.id) ? { ...c, status: "ordered" as const, updatedAt: now.toISOString() } : c)),
  }));

  // Abonos de cotizaciones aprobadas → órdenes de trabajo.
  for (const qid of order.quoteIds) {
    entity("quotes").update(qid, (q) => ({
      depositOrderId: order.id,
      updatedAt: now.toISOString(),
      events: [...q.events, { id: uid("qe"), at: now.toISOString(), type: "payment" as const, by: "cliente" as const, message: `Abono pagado en el pedido ${order.number}.`, public: true }],
    }));
    const woIds = createWorkOrdersForQuote(qid, order.id);
    entity("orders").update(order.id, (o) => ({ workOrderIds: [...o.workOrderIds, ...woIds] }));
  }

  consumeInventory(items);
  if (input.saveAddress && input.delivery.address && input.delivery.method === "despacho") {
    entity("customers").update(owner.id, (c) => ({ addresses: [...c.addresses, { ...input.delivery.address!, id: uid("adr"), isDefault: c.addresses.length === 0 }] }));
  }
  updateSession(() => ({ cart: [], couponCode: undefined, lastOrderId: order.id }));
  return { ok: true, order: getDb().orders.find((o) => o.id === order.id)! };
}

// ——— Administración

export function setOrderStatus(orderId: string, status: OrderStatus, note?: string) {
  entity("orders").update(orderId, (o) => ({ status, events: [...o.events, { at: new Date().toISOString(), status, note }] }));
}

export function registerBalancePayment(orderId: string) {
  entity("orders").update(orderId, (o) => ({ payment: { ...o.payment, status: "pagado" as const, paidAmount: o.totals.total, balanceDue: 0 }, totals: { ...o.totals, balance: 0 } }));
}

/** Fecha estimada de entrega en texto ISO (para mostrar). */
export const estimatedDate = (order: Order) => order.delivery.date ?? isoDay(addDays(order.createdAt, order.delivery.days.max));
