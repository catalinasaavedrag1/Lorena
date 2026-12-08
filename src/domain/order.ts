import type { Address, CLP, ID, ISODate, ISODateTime, LabelValue, Range } from "./common";
import type { PriceMode, ProductRender } from "./catalog";
import type { ConfigValues, ConfiguratorId } from "./configurator";
import type { PatternKind, TextureKind } from "./fabric";

export type CartItemKind = "product" | "configured" | "sample" | "fabric_meter" | "quote_deposit" | "service";

/** Pistas para representar visualmente la línea (render procedural). */
export interface ItemVisual {
  render: ProductRender;
  hex: string;
  accentHex?: string;
  pattern?: PatternKind;
  texture?: TextureKind;
}

export interface CartItem {
  id: ID;
  kind: CartItemKind;
  title: string;
  subtitle?: string;
  productId?: ID;
  variantId?: ID;
  fabricId?: ID;
  fabricVariantId?: ID;
  configuratorId?: ConfiguratorId;
  configurationId?: ID;
  /** Copia de la configuración para poder editarla sin perder especificaciones. */
  configuration?: { items: ConfigValues[]; shared: ConfigValues };
  quoteId?: ID;
  quantity: number;
  /** Para telas por metro: cantidad de metros por unidad. */
  meters?: number;
  /** Precio unitario con IVA. */
  unitPrice: CLP;
  priceMode: PriceMode;
  /** Porcentaje a pagar ahora (abono). 1 = pago total. */
  payNowPct: number;
  specs: LabelValue[];
  leadTime: Range;
  visual: ItemVisual;
  href?: string;
  addedAt: ISODateTime;
}

export interface Coupon {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  minSubtotal?: CLP;
  description: string;
  active: boolean;
}

export type DeliveryMethod = "despacho" | "retiro";
export type PaymentMethod = "credito" | "debito" | "transferencia";
export type DocumentType = "boleta" | "factura";

export type OrderStatus =
  | "pagado"
  | "en_preparacion"
  | "en_confeccion"
  | "despachado"
  | "listo_retiro"
  | "entregado"
  | "cancelado";

export interface OrderTotals {
  subtotal: CLP;
  discount: CLP;
  shipping: CLP;
  /** IVA incluido en el total. */
  tax: CLP;
  total: CLP;
  /** Monto pagado en esta transacción (incluye abonos). */
  payNow: CLP;
  balance: CLP;
}

export interface OrderItem extends CartItem {
  lineTotal: CLP;
  lineDeposit: CLP;
}

export interface Order {
  id: ID;
  number: string;
  createdAt: ISODateTime;
  customerId?: ID;
  customer: { name: string; email: string; phone: string; rut?: string };
  items: OrderItem[];
  delivery: {
    method: DeliveryMethod;
    address?: Address;
    region?: string;
    comuna?: string;
    date?: ISODate;
    cost: CLP;
    days: Range;
  };
  document: { type: DocumentType; rut?: string; businessName?: string; businessActivity?: string };
  payment: {
    method: PaymentMethod;
    status: "pagado" | "abono_pagado" | "pendiente";
    reference: string;
    last4?: string;
    paidAmount: CLP;
    balanceDue: CLP;
  };
  totals: OrderTotals;
  couponCode?: string;
  status: OrderStatus;
  events: Array<{ at: ISODateTime; status: OrderStatus; note?: string }>;
  quoteIds: ID[];
  workOrderIds: ID[];
  /** Pedido compuesto solo de muestras. */
  isSampleOrder: boolean;
}

export interface Cart {
  items: CartItem[];
  savedForLater: CartItem[];
  couponCode?: string;
}
