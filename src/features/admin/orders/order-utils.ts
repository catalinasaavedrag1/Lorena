import type { CartItemKind, Order } from "@/domain";
import type { Tone } from "@/data/vocabulary";

export const ITEM_KIND_LABELS: Record<CartItemKind, string> = {
  product: "Producto estándar",
  configured: "Confección a medida",
  sample: "Muestra de tela",
  fabric_meter: "Tela por metro",
  quote_deposit: "Abono de cotización",
  service: "Servicio",
};

export const PAYMENT_STATUS: Record<Order["payment"]["status"], { label: string; tone: Tone }> = {
  pagado: { label: "Pagado", tone: "success" },
  abono_pagado: { label: "Abono pagado · saldo pendiente", tone: "warning" },
  pendiente: { label: "Pago pendiente", tone: "danger" },
};

export const DOCUMENT_LABELS: Record<Order["document"]["type"], string> = { boleta: "Boleta", factura: "Factura" };

/** Tipo de pedido para filtros. */
export function orderKinds(order: Order): Array<"muestras" | "confeccion" | "cotizacion" | "productos" | "telas"> {
  const kinds = new Set<"muestras" | "confeccion" | "cotizacion" | "productos" | "telas">();
  for (const i of order.items) {
    if (i.kind === "sample") kinds.add("muestras");
    else if (i.kind === "configured") kinds.add("confeccion");
    else if (i.kind === "quote_deposit") kinds.add("cotizacion");
    else if (i.kind === "fabric_meter") kinds.add("telas");
    else kinds.add("productos");
  }
  return [...kinds];
}

/** Cantidad legible según el tipo de línea (unidades vs metros). */
export function itemQuantityLabel(item: Order["items"][number]) {
  if (item.kind === "fabric_meter") return `${String(item.quantity).replace(".", ",")} m`;
  if (item.kind === "quote_deposit") return "1 abono";
  return `${item.quantity} un`;
}
