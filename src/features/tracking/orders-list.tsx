"use client";

import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Order } from "@/domain";
import { ItemThumb } from "@/components/art/item-thumb";
import { buttonClass } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { ORDER_STATUS } from "@/data/vocabulary";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { formatCLP, formatDate, plural } from "@/lib/format";
import { isOrderActive, orderProgress } from "@/services/account";
import { ordersOf } from "@/services/orders";
import { AccountPageHeader } from "@/features/account/ui";
import { ProgressBar } from "./progress-bar";

export function OrdersList() {
  const customer = useCurrentCustomer();
  const orders = useQuery((db) => ordersOf(db, customer?.id), [customer?.id]);
  return (
    <div>
      <AccountPageHeader title="Mis pedidos" description="Compras, abonos de cotizaciones y muestras. Revisa el estado, los pagos y el seguimiento de cada uno." />
      {orders.length === 0 ? (
        <EmptyState
          icon={<Package />}
          title="Aún no tienes pedidos"
          description="Cuando compres en la tienda o pagues el abono de una cotización, verás aquí su seguimiento."
          action={
            <Link href="/" className={buttonClass("primary")}>
              Ir a la tienda
            </Link>
          }
        />
      ) : (
        <OrderFilterList orders={orders} />
      )}
    </div>
  );
}

/** Lista filtrable de pedidos (cuenta personal y portal empresas). */
export function OrderFilterList({ orders, meta }: { orders: Order[]; meta?: (o: Order) => ReactNode }) {
  const [filter, setFilter] = useState("todos");
  const list = orders.filter((o) => (filter === "curso" ? isOrderActive(o) : filter === "cerrados" ? !isOrderActive(o) : true));
  return (
    <>
      <Segmented
        label="Filtrar pedidos"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "todos", label: `Todos (${orders.length})` },
          { value: "curso", label: `En curso (${orders.filter(isOrderActive).length})` },
          { value: "cerrados", label: "Finalizados" },
        ]}
      />
      <ul className="mt-5 divide-y divide-line border-y border-line" aria-live="polite">
        {list.map((o) => (
          <li key={o.id}>
            <Link href={`/mi-cuenta/pedidos/${o.id}`} className="group grid gap-3 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-5">
              <div className="flex -space-x-3">
                {o.items.slice(0, 3).map((i) => (
                  <ItemThumb key={i.id} visual={i.visual} className="size-14 overflow-hidden rounded-sm border-2 border-canvas bg-linen" />
                ))}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-ink group-hover:text-olive-deep">Pedido {o.number}</p>
                  <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                  {o.isSampleOrder && <Badge tone="olive">Muestras</Badge>}
                  {o.payment.balanceDue > 0 && <Badge tone="warning">Saldo pendiente</Badge>}
                </div>
                <p className="mt-0.5 truncate text-[13px] text-ink-soft">
                  {formatDate(o.createdAt)} · {plural(o.items.length, "ítem", "ítems")} · {o.items.map((i) => i.title).join(", ")}
                </p>
                {meta && <p className="mt-0.5 text-[12.5px] text-ink-faint">{meta(o)}</p>}
                {o.status !== "cancelado" && <ProgressBar value={orderProgress(o)} label={`Avance del pedido ${o.number}`} className="mt-2 max-w-sm" />}
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="text-right">
                  <p className="text-sm font-medium text-ink tabular-nums">{formatCLP(o.totals.total)}</p>
                  {o.payment.balanceDue > 0 && <p className="text-[12px] text-ink-soft tabular-nums">Saldo {formatCLP(o.payment.balanceDue)}</p>}
                </div>
                <ArrowRight className="size-4 text-ink-faint group-hover:text-ink" aria-hidden />
              </div>
            </Link>
          </li>
        ))}
        {list.length === 0 && <li className="py-8 text-center text-sm text-ink-soft">No hay pedidos en este filtro.</li>}
      </ul>
    </>
  );
}
