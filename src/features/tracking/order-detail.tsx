"use client";

import Link from "next/link";
import { Printer, RotateCcw } from "lucide-react";
import { use } from "react";
import { ItemThumb } from "@/components/art/item-thumb";
import { Button, buttonClass } from "@/components/ui/button";
import { Badge, EmptyState, Notice } from "@/components/ui/feedback";
import { Timeline } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { DELIVERY_LABELS, ORDER_STATUS, PAYMENT_LABELS } from "@/data/vocabulary";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, formatDateTime, formatDays, formatNumber } from "@/lib/format";
import { buyAgain, canViewOrder, orderAppointments, orderProgress, orderWorkOrders, reorderableItems } from "@/services/account";
import { estimatedDate, orderById, orderTimeline } from "@/services/orders";
import { AccountPageHeader, DefinitionList, Section } from "@/features/account/ui";
import { PrintStyles } from "@/features/account/print-styles";
import { useNow } from "@/features/account/use-now";
import { isoDay } from "@/lib/dates";
import { AppointmentItem } from "./appointment-item";
import { ProgressBar } from "./progress-bar";
import { WorkOrderTracker } from "./work-order-tracker";

const PAYMENT_STATUS = { pagado: "Pagado", abono_pagado: "Abono pagado", pendiente: "Pendiente" } as const;

export function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const customer = useCurrentCustomer();
  const now = useNow();
  const data = useQuery((db) => {
    const order = orderById(db, id);
    if (!order) return null;
    return {
      order,
      allowed: canViewOrder(db, customer, order),
      workOrders: orderWorkOrders(db, order),
      appointments: orderAppointments(db, order),
      quotes: db.quotes.filter((q) => order.quoteIds.includes(q.id)),
    };
  }, [id, customer]);

  if (!data || !data.allowed)
    return (
      <EmptyState
        title="No encontramos este pedido"
        description={data ? "Este pedido pertenece a otra cuenta. (Restricción visual de la demo: no es un mecanismo de seguridad.)" : "Puede que el enlace no sea correcto o que los datos de la demostración se hayan restablecido."}
        action={
          <Link href="/mi-cuenta/pedidos" className={buttonClass("secondary")}>
            Volver a mis pedidos
          </Link>
        }
      />
    );

  const { order, workOrders, appointments, quotes } = data;
  const timeline = orderTimeline(order);
  const reorder = reorderableItems(order);
  const reached = timeline.map((s) => s.done).lastIndexOf(true);

  return (
    <div data-print-root>
      <PrintStyles />
      <AccountPageHeader
        back={{ href: "/mi-cuenta/pedidos", label: "Mis pedidos" }}
        title={`Pedido ${order.number}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            Realizado el {formatDate(order.createdAt)}
            <Badge tone={ORDER_STATUS[order.status].tone}>{ORDER_STATUS[order.status].label}</Badge>
            {order.isSampleOrder && <Badge tone="olive">Pedido de muestras</Badge>}
          </span>
        }
        actions={
          <>
            {reorder.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const r = buyAgain(order);
                  if (r.added.length) toast({ title: `Agregamos ${r.added.length} ${r.added.length === 1 ? "producto" : "productos"} al carro`, description: r.failed.length ? `${r.failed.length} no se pudieron agregar: ${r.failed.map((f) => `${f.title} (${f.error})`).join("; ")}` : r.added.join(", "), action: { label: "Ver carro", href: "/carrito" } });
                  else toast.error("No pudimos agregar los productos", r.failed.map((f) => `${f.title}: ${f.error}`).join("; "));
                }}
              >
                <RotateCcw aria-hidden /> Volver a comprar
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => window.print()}>
              <Printer aria-hidden /> Imprimir
            </Button>
          </>
        }
      />

      {order.status === "cancelado" && <Notice tone="danger" title="Pedido cancelado">Si tienes dudas sobre la devolución del pago (simulado), escríbenos.</Notice>}

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <Section title="Seguimiento" id="seguimiento">
            {order.status !== "cancelado" && (
              <div className="mb-5">
                <ProgressBar value={orderProgress(order)} label={`Avance del pedido ${order.number}`} />
                <p className="mt-2 text-[13px] text-ink-soft">
                  {order.status === "entregado"
                    ? "Pedido entregado."
                    : now && estimatedDate(order) < isoDay(now)
                      ? "Estamos terminando tu pedido: te confirmaremos la nueva fecha de entrega."
                      : `Entrega estimada: ${formatDate(`${estimatedDate(order)}T12:00:00`)} (${formatDays(order.delivery.days)}).`}
                </p>
              </div>
            )}
            <Timeline
              entries={timeline.map((s, i) => ({
                id: s.status,
                title: s.label,
                state: order.status === "cancelado" ? "pending" : order.status === "entregado" || i < reached ? "done" : i === reached ? "current" : "pending",
                meta: s.at ? formatDateTime(s.at) : undefined,
                description: order.events.find((e) => e.status === s.status)?.note,
              }))}
            />
          </Section>

          {workOrders.length > 0 && (
            <Section title="Producción y taller" id="produccion">
              <p className="mb-3 text-[13px] text-ink-soft">Cada confección, tapizado o instalación tiene su propia orden de trabajo con etapas.</p>
              <div className="space-y-3">
                {workOrders.map((w, i) => (
                  <WorkOrderTracker key={w.id} workOrder={w} defaultOpen={i === 0 && workOrders.length === 1} />
                ))}
              </div>
            </Section>
          )}

          {appointments.length > 0 && (
            <Section title="Visitas, retiros e instalación" id="citas">
              <ul className="divide-y divide-line">
                {appointments.map((a) => (
                  <li key={a.id} className="py-3.5">
                    <AppointmentItem appointment={a} />
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title={`Productos (${order.items.length})`} id="items">
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4">
                  <ItemThumb visual={item.visual} className="size-20 shrink-0 overflow-hidden rounded-sm bg-linen" title={item.title} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                      <div className="min-w-0">
                        {item.href && item.kind !== "quote_deposit" ? (
                          <Link href={item.href} className="font-medium text-ink hover:text-olive-deep">
                            {item.title}
                          </Link>
                        ) : (
                          <p className="font-medium text-ink">{item.title}</p>
                        )}
                        {item.subtitle && <p className="text-[13px] text-ink-soft">{item.subtitle}</p>}
                      </div>
                      <p className="text-sm font-medium text-ink tabular-nums">{formatCLP(item.lineTotal)}</p>
                    </div>
                    <p className="mt-1 text-[12.5px] text-ink-soft">
                      {item.kind === "fabric_meter" ? `${formatNumber(item.quantity)} m` : `Cantidad: ${item.quantity}`} · {formatCLP(item.unitPrice)} c/u
                      {item.payNowPct < 1 && ` · abono ${Math.round(item.payNowPct * 100)} %: ${formatCLP(item.lineDeposit)}`}
                    </p>
                    {item.specs.length > 0 && (
                      <p className="mt-1 text-[12.5px] text-ink-faint">
                        {item.specs
                          .slice(0, 4)
                          .map((s) => `${s.label}: ${s.value}`)
                          .join(" · ")}
                      </p>
                    )}
                    {item.kind === "quote_deposit" && item.quoteId && (
                      <Link href={`/mi-cuenta/cotizaciones/${item.quoteId}`} className="mt-1 inline-block text-[13px] text-olive-deep underline underline-offset-4">
                        Ver cotización
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <aside className="space-y-8">
          <section aria-labelledby="totales">
            <h2 id="totales" className="mb-3 border-b border-line pb-2 font-serif text-lg">
              Totales
            </h2>
            <dl className="space-y-1.5 text-sm">
              <Row label="Subtotal" value={formatCLP(order.totals.subtotal)} />
              {order.totals.discount > 0 && <Row label={`Descuento${order.couponCode ? ` (${order.couponCode})` : ""}`} value={`− ${formatCLP(order.totals.discount)}`} />}
              <Row label="Despacho" value={order.totals.shipping ? formatCLP(order.totals.shipping) : "Sin costo"} />
              <Row label="Total" value={formatCLP(order.totals.total)} strong />
              <Row label="IVA incluido" value={formatCLP(order.totals.tax)} faint />
              <div className="my-2 border-t border-line" />
              <Row label="Pagado" value={formatCLP(order.payment.paidAmount)} />
              <Row label="Saldo pendiente" value={formatCLP(order.payment.balanceDue)} strong={order.payment.balanceDue > 0} />
            </dl>
            {order.payment.balanceDue > 0 && <p className="mt-2 text-[12.5px] leading-snug text-ink-soft">El saldo se paga al momento de la entrega o instalación (pago simulado).</p>}
          </section>
          <section aria-labelledby="pago">
            <h2 id="pago" className="mb-3 border-b border-line pb-2 font-serif text-lg">
              Pago y entrega
            </h2>
            <DefinitionList
              className="sm:grid-cols-1 sm:gap-y-0.5 [&_dd]:mb-2"
              items={[
                { label: "Medio de pago", value: PAYMENT_LABELS[order.payment.method] },
                { label: "Estado del pago", value: `${PAYMENT_STATUS[order.payment.status]} · ref. ${order.payment.reference}` },
                { label: "Entrega", value: DELIVERY_LABELS[order.delivery.method] },
                ...(order.delivery.method === "despacho" && order.delivery.address
                  ? [{ label: "Dirección", value: `${order.delivery.address.street} ${order.delivery.address.number}${order.delivery.address.apartment ? `, ${order.delivery.address.apartment}` : ""}, ${order.delivery.address.comuna}` }]
                  : order.delivery.comuna
                    ? [{ label: "Comuna", value: `${order.delivery.comuna}, ${order.delivery.region ?? ""}` }]
                    : []),
                { label: "Documento", value: order.document.type === "factura" ? `Factura${order.document.businessName ? ` · ${order.document.businessName}` : ""}` : "Boleta" },
              ]}
            />
          </section>
          {quotes.length > 0 && (
            <section aria-labelledby="cotizaciones">
              <h2 id="cotizaciones" className="mb-3 border-b border-line pb-2 font-serif text-lg">
                Cotizaciones asociadas
              </h2>
              <ul className="space-y-1 text-sm">
                {quotes.map((q) => (
                  <li key={q.id}>
                    <Link href={`/mi-cuenta/cotizaciones/${q.id}`} className="text-olive-deep underline underline-offset-4">
                      {q.number}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, strong, faint }: { label: string; value: string; strong?: boolean; faint?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", faint && "text-[12.5px] text-ink-faint", strong && "font-medium text-ink")}>
      <dt className={faint ? undefined : "text-ink-soft"}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
