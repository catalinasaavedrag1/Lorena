"use client";

import Link from "next/link";
import { Banknote, FileSearch, Printer } from "lucide-react";
import { use, useState } from "react";
import type { Order, OrderStatus } from "@/domain";
import { ItemThumb } from "@/components/art/item-thumb";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Badge, EmptyState, Notice } from "@/components/ui/feedback";
import { Input, Label, Select } from "@/components/ui/field";
import { Timeline } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { DELIVERY_LABELS, ORDER_STATUS, PAYMENT_LABELS, WORK_KIND_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { formatCLP, formatDate, formatDateLong, formatDateTime, formatDays } from "@/lib/format";
import { estimatedDate, orderById, orderTimeline, registerBalancePayment, setOrderStatus } from "@/services/orders";
import { stageLabel, workProgress } from "@/services/production";
import { AdminPage, KeyValueList, Panel, StatusBadge } from "@/features/admin/ui";
import { PrintOnly } from "../quotes/fields";
import { DOCUMENT_LABELS, ITEM_KIND_LABELS, PAYMENT_STATUS, itemQuantityLabel } from "./order-utils";

export function OrderDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <OrderDetail id={id} />;
}

export function OrderDetail({ id }: { id: string }) {
  const db = useDb();
  const order = orderById(db, id);
  const [confirmPay, setConfirmPay] = useState(false);

  if (!order) {
    return (
      <AdminPage title="Pedido no encontrado" breadcrumbs={[{ label: "Pedidos", href: "/admin/pedidos" }, { label: "No encontrado" }]}>
        <EmptyState
          icon={<FileSearch />}
          title="No encontramos este pedido"
          description="Puede haber sido eliminado al restablecer los datos de demostración."
          action={
            <Button asChild variant="secondary">
              <Link href="/admin/pedidos">Volver a pedidos</Link>
            </Button>
          }
        />
      </AdminPage>
    );
  }

  const workOrders = order.workOrderIds.map((w) => db.workOrders.find((x) => x.id === w)).filter((w): w is NonNullable<typeof w> => !!w);
  const quotes = order.quoteIds.map((q) => db.quotes.find((x) => x.id === q)).filter((q): q is NonNullable<typeof q> => !!q);
  const timeline = orderTimeline(order);

  return (
    <>
      <AdminPage
        className="print:hidden"
        title={
          <>
            {order.number} <span className="text-ink-soft">· {order.customer.name}</span>
          </>
        }
        breadcrumbs={[{ label: "Pedidos", href: "/admin/pedidos" }, { label: order.number }]}
        meta={
          <>
            <StatusBadge map={ORDER_STATUS} value={order.status} />
            <StatusBadge map={PAYMENT_STATUS} value={order.payment.status} />
            {order.isSampleOrder && <Badge tone="olive">Solo muestras</Badge>}
            <span className="text-[12.5px] text-ink-soft">Creado {formatDateTime(order.createdAt)}</span>
          </>
        }
        actions={
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer aria-hidden /> Guía de preparación
          </Button>
        }
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-5">
            <Panel title={`Ítems (${order.items.length})`} flush>
              <ul className="divide-y divide-line">
                {order.items.map((item) => (
                  <li key={item.id} className="flex gap-3 px-4 py-3">
                    <ItemThumb visual={item.visual} className="size-14 shrink-0 rounded-sm" title={item.title} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                        <div className="min-w-0">
                          <p className="text-[12px] text-ink-soft">{ITEM_KIND_LABELS[item.kind]}</p>
                          <p className="text-sm font-medium">{item.title}</p>
                          {item.subtitle && <p className="text-[13px] text-ink-soft">{item.subtitle}</p>}
                        </div>
                        <div className="text-right text-sm tabular-nums">
                          <p className="font-medium">{formatCLP(item.lineTotal)}</p>
                          <p className="text-[12px] text-ink-soft">
                            {itemQuantityLabel(item)} × {formatCLP(item.unitPrice)}
                            {item.kind === "fabric_meter" ? "/m" : ""}
                          </p>
                          {item.payNowPct < 1 && <p className="text-[12px] text-warning">Abono {Math.round(item.payNowPct * 100)} %: {formatCLP(item.lineDeposit)}</p>}
                        </div>
                      </div>
                      {item.specs.length > 0 && (
                        <dl className="mt-1.5 grid gap-x-4 text-[12.5px] sm:grid-cols-2">
                          {item.specs.map((s) => (
                            <div key={s.label} className="flex gap-1.5">
                              <dt className="text-ink-soft">{s.label}:</dt>
                              <dd>{s.value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      {item.kind === "quote_deposit" && item.quoteId && (
                        <p className="mt-1 text-[12.5px]">
                          Cotización{" "}
                          <Link href={`/admin/cotizaciones/${item.quoteId}`} className="underline underline-offset-4">
                            {db.quotes.find((q) => q.id === item.quoteId)?.number ?? item.quoteId}
                          </Link>
                        </p>
                      )}
                      {item.kind !== "sample" && item.kind !== "quote_deposit" && <p className="mt-1 text-[12px] text-ink-faint">Plazo {formatDays(item.leadTime)}</p>}
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="space-y-1 border-t border-line px-4 py-3 text-sm tabular-nums">
                <TotalRow label="Subtotal" value={formatCLP(order.totals.subtotal)} />
                {order.totals.discount > 0 && <TotalRow label={`Descuento${order.couponCode ? ` (${order.couponCode})` : ""}`} value={`−${formatCLP(order.totals.discount)}`} />}
                <TotalRow label="Despacho" value={order.totals.shipping ? formatCLP(order.totals.shipping) : "Sin costo"} />
                <TotalRow label="Total" value={formatCLP(order.totals.total)} strong />
                <TotalRow label="IVA incluido" value={formatCLP(order.totals.tax)} muted />
              </dl>
            </Panel>

            <StatusPanel order={order} timeline={timeline} />

            {(workOrders.length > 0 || quotes.length > 0) && (
              <Panel title="Órdenes de trabajo y cotizaciones">
                {workOrders.length > 0 && (
                  <ul className="space-y-2">
                    {workOrders.map((w) => (
                      <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span>
                          <Link href={`/admin/produccion/${w.id}`} className="font-medium underline underline-offset-4">
                            {w.number}
                          </Link>{" "}
                          · {w.title} · {WORK_KIND_LABELS[w.kind]}
                        </span>
                        <span className="inline-flex items-center gap-2 text-[12.5px] text-ink-soft">
                          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-linen" aria-hidden>
                            <span className="block h-full bg-olive-deep" style={{ width: `${Math.round(workProgress(db, w) * 100)}%` }} />
                          </span>
                          {stageLabel(db, w)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {quotes.length > 0 && (
                  <p className="mt-3 text-[13px] text-ink-soft">
                    Abono de:{" "}
                    {quotes.map((q, i) => (
                      <span key={q.id}>
                        {i > 0 && ", "}
                        <Link href={`/admin/cotizaciones/${q.id}`} className="text-ink underline underline-offset-4">
                          {q.number}
                        </Link>
                      </span>
                    ))}
                  </p>
                )}
              </Panel>
            )}
          </div>

          <aside className="space-y-4" aria-label="Datos del pedido">
            <Panel title="Pago">
              <KeyValueList
                columns={1}
                items={[
                  { label: "Medio", value: PAYMENT_LABELS[order.payment.method] },
                  { label: "Referencia (simulada)", value: <span className="font-mono text-[12.5px]">{order.payment.reference}</span> },
                  { label: "Pagado", value: <span className="tabular-nums">{formatCLP(order.payment.paidAmount)}</span> },
                  { label: "Saldo", value: <span className={order.payment.balanceDue ? "font-medium text-warning tabular-nums" : "tabular-nums"}>{formatCLP(order.payment.balanceDue)}</span> },
                ]}
              />
              {order.payment.balanceDue > 0 && order.status !== "cancelado" && (
                <Button className="mt-3" size="sm" variant="secondary" block onClick={() => setConfirmPay(true)}>
                  <Banknote aria-hidden /> Registrar pago del saldo
                </Button>
              )}
              <p className="mt-2 text-[12px] text-ink-faint">Pagos simulados: no hay cobros reales.</p>
            </Panel>
            <Panel title="Entrega">
              <KeyValueList
                columns={1}
                items={[
                  { label: "Modalidad", value: DELIVERY_LABELS[order.delivery.method] },
                  order.delivery.method === "despacho"
                    ? {
                        label: "Dirección",
                        value: order.delivery.address ? (
                          <>
                            {order.delivery.address.street} {order.delivery.address.number}
                            {order.delivery.address.apartment ? `, ${order.delivery.address.apartment}` : ""}
                            <br />
                            {order.delivery.address.comuna}, {order.delivery.address.region}
                            {order.delivery.address.notes && <span className="block text-[12px] text-ink-soft">{order.delivery.address.notes}</span>}
                          </>
                        ) : (
                          [order.delivery.comuna, order.delivery.region].filter(Boolean).join(", ")
                        ),
                      }
                    : { label: "Retiro en", value: db.settings.shipping.pickupAddress },
                  { label: "Fecha estimada", value: formatDateLong(`${estimatedDate(order)}T12:00:00Z`) },
                  { label: "Plazo", value: formatDays(order.delivery.days) },
                  { label: "Costo", value: order.delivery.cost ? formatCLP(order.delivery.cost) : "Sin costo" },
                ]}
              />
            </Panel>
            <Panel title="Cliente y documento">
              <KeyValueList
                columns={1}
                items={[
                  { label: "Cliente", value: order.customerId ? <Link href={`/admin/clientes/${order.customerId}`} className="underline decoration-line-strong underline-offset-4">{order.customer.name}</Link> : `${order.customer.name} (invitado)` },
                  { label: "Contacto", value: <>{order.customer.email}<br />{order.customer.phone}</> },
                  { label: "Documento", value: DOCUMENT_LABELS[order.document.type] },
                  order.document.type === "factura" ? { label: "Razón social / RUT", value: `${order.document.businessName ?? "—"} · ${order.document.rut ?? "—"}` } : { label: "RUT", value: order.customer.rut ?? order.document.rut },
                  order.document.businessActivity ? { label: "Giro", value: order.document.businessActivity } : { label: "Giro", value: "—" },
                ]}
              />
              <p className="mt-2 text-[12px] text-ink-faint">Documento tributario no emitido (demo).</p>
            </Panel>
          </aside>
        </div>
      </AdminPage>
      <ConfirmDialog
        open={confirmPay}
        onOpenChange={setConfirmPay}
        title="Registrar pago del saldo"
        description={`Se registrará el pago de ${formatCLP(order.payment.balanceDue)} y el pedido quedará pagado en su totalidad (simulado).`}
        confirmLabel="Registrar pago"
        onConfirm={() => {
          registerBalancePayment(order.id);
          toast({ title: "Saldo registrado", description: `${order.number} quedó pagado.` });
        }}
      />
      <PreparationGuide order={order} />
    </>
  );
}

function TotalRow({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={strong ? "flex justify-between border-t border-line pt-1.5 text-base font-medium" : "flex justify-between"}>
      <dt className={muted || !strong ? "text-ink-soft" : undefined}>{label}</dt>
      <dd className={muted ? "text-ink-soft" : undefined}>{value}</dd>
    </div>
  );
}

function StatusPanel({ order, timeline }: { order: Order; timeline: ReturnType<typeof orderTimeline> }) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [synced, setSynced] = useState(order.status);
  if (synced !== order.status) {
    setSynced(order.status);
    setStatus(order.status);
  }
  const [note, setNote] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const apply = () => {
    setOrderStatus(order.id, status, note.trim() || undefined);
    setNote("");
    toast({ title: `Pedido ${ORDER_STATUS[status].label.toLowerCase()}`, description: "El cliente lo verá en el seguimiento de su pedido." });
  };
  const events = [...order.events].reverse();
  return (
    <Panel title="Estado y seguimiento">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          {order.status === "cancelado" ? (
            <Notice tone="danger" title="Pedido cancelado" />
          ) : (
            <Timeline entries={timeline.map((t) => ({ id: t.status, title: t.label, meta: t.at ? formatDateTime(t.at) : undefined, state: t.done ? (t.status === order.status ? "current" : "done") : "pending" }))} />
          )}
        </div>
        <div>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (status === order.status) return;
              if (status === "cancelado") return setConfirmCancel(true);
              apply();
            }}
          >
            <Label htmlFor="ord-status">Cambiar estado</Label>
            <Select id="ord-status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
              {Object.entries(ORDER_STATUS).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Input aria-label="Nota del cambio (opcional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota (opcional): n.º de seguimiento, quién retira…" />
            <Button type="submit" size="sm" variant="secondary" disabled={status === order.status}>
              Actualizar estado
            </Button>
          </form>
          <h3 className="mt-5 mb-2 text-[12px] text-ink-soft">Historial</h3>
          <ol className="space-y-1.5 text-[13px]">
            {events.map((e, i) => (
              <li key={`${e.at}-${i}`}>
                <span className="font-medium">{ORDER_STATUS[e.status].label}</span> · <span className="text-ink-soft">{formatDateTime(e.at)}</span>
                {e.note && <span className="block text-ink-soft">{e.note}</span>}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <ConfirmDialog open={confirmCancel} onOpenChange={setConfirmCancel} title="¿Cancelar el pedido?" description="El pedido quedará cancelado. La devolución de dinero se gestionaría fuera de esta demo." confirmLabel="Cancelar pedido" tone="danger" onConfirm={apply} />
    </Panel>
  );
}

/** Guía de preparación imprimible (picking). */
function PreparationGuide({ order }: { order: Order }) {
  const db = useDb();
  const products = order.items.filter((i) => i.kind !== "quote_deposit");
  return (
    <PrintOnly label={`Guía de preparación ${order.number}`}>
      <header className="flex items-start justify-between border-b border-ink/30 pb-2">
        <div>
          <p className="font-serif text-lg">{db.settings.brand.name} · Guía de preparación</p>
          <p>
            Pedido {order.number} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="text-right">
          <p className="font-medium">{DELIVERY_LABELS[order.delivery.method]}</p>
          <p>Entrega estimada: {formatDate(`${estimatedDate(order)}T12:00:00Z`)}</p>
        </div>
      </header>
      <section className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <p className="font-medium">Cliente</p>
          <p>{order.customer.name}</p>
          <p>
            {order.customer.phone} · {order.customer.email}
          </p>
        </div>
        <div>
          <p className="font-medium">{order.delivery.method === "despacho" ? "Despachar a" : "Retira en"}</p>
          {order.delivery.method === "despacho" && order.delivery.address ? (
            <p>
              {order.delivery.address.recipient} · {order.delivery.address.street} {order.delivery.address.number}
              {order.delivery.address.apartment ? `, ${order.delivery.address.apartment}` : ""}, {order.delivery.address.comuna}, {order.delivery.address.region}
              {order.delivery.address.notes ? ` (${order.delivery.address.notes})` : ""}
            </p>
          ) : (
            <p>{order.delivery.method === "retiro" ? db.settings.shipping.pickupAddress : [order.delivery.comuna, order.delivery.region].filter(Boolean).join(", ")}</p>
          )}
        </div>
      </section>
      <table className="mt-4 w-full border-collapse">
        <thead>
          <tr className="border-b border-ink/40 text-left">
            <th className="w-8 py-1">✓</th>
            <th className="py-1">Ítem</th>
            <th className="py-1">Tipo</th>
            <th className="py-1 text-right">Cantidad</th>
          </tr>
        </thead>
        <tbody>
          {products.map((i) => {
            const product = i.productId ? db.products.find((p) => p.id === i.productId) : undefined;
            const sku = product?.variants.find((v) => v.id === i.variantId)?.sku;
            return (
              <tr key={i.id} className="border-b border-ink/15 align-top">
                <td className="py-1.5">
                  <span className="inline-block size-3.5 border border-ink" />
                </td>
                <td className="py-1.5">
                  <strong>{i.title}</strong>
                  {i.subtitle ? ` · ${i.subtitle}` : ""}
                  {sku && <span> · SKU {sku}</span>}
                  {i.specs.length > 0 && <span className="block">{i.specs.map((s) => `${s.label}: ${s.value}`).join(" · ")}</span>}
                </td>
                <td className="py-1.5">{ITEM_KIND_LABELS[i.kind]}</td>
                <td className="py-1.5 text-right">{itemQuantityLabel(i)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {order.items.some((i) => i.kind === "configured" || i.kind === "quote_deposit") && <p className="mt-2">Incluye trabajos de taller: verificar que las órdenes de trabajo estén listas antes de despachar.</p>}
      <p className="mt-4">Preparado por: ____________________ Fecha: ____________ Bultos: ______</p>
      <p className="mt-2 italic">Documento interno de demostración.</p>
    </PrintOnly>
  );
}
