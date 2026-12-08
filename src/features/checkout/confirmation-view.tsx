"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ClipboardList } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { DELIVERY_LABELS, PAYMENT_LABELS } from "@/data/vocabulary";
import { CartLine } from "@/features/cart/cart-line";
import { OrderSummary } from "@/features/cart/order-summary";
import { useHydrated, useQuery, useSession } from "@/hooks/use-store";
import { formatDate, formatDays } from "@/lib/format";
import { estimatedDate, orderById } from "@/services/orders";

/** Confirmación del pedido con número, pago simulado y próximos pasos. */
export function ConfirmationView() {
  const hydrated = useHydrated();
  const params = useSearchParams();
  const lastOrderId = useSession((s) => s.lastOrderId);
  const id = params.get("pedido") ?? lastOrderId;
  const data = useQuery((db) => {
    const order = orderById(db, id ?? undefined);
    return order ? { order, workOrders: db.workOrders.filter((w) => order.workOrderIds.includes(w.id)), quotes: db.quotes.filter((q) => order.quoteIds.includes(q.id)) } : null;
  }, [id]);

  if (!hydrated) return <PageSkeleton />;
  if (!data)
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={<ClipboardList />}
          title="No encontramos el pedido"
          description="Revisa tus compras en Mi cuenta."
          action={
            <Link href="/mi-cuenta/pedidos" className={buttonClass("primary")}>
              Mis pedidos
            </Link>
          }
        />
      </div>
    );

  const { order, workOrders, quotes } = data;
  return (
    <div className="container-page max-w-4xl py-10 md:py-14">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-12 text-olive" aria-hidden />
        <p className="eyebrow mt-5">Pedido confirmado</p>
        <h1 className="text-title mt-2">¡Gracias, {order.customer.name.split(" ")[0]}!</h1>
        <p className="mt-3 text-ink-soft">
          Tu número de pedido es <span className="font-medium text-ink">{order.number}</span>. Enviaríamos el detalle a {order.customer.email} (envío simulado).
        </p>
      </div>
      <Notice tone="demo" className="mt-8">
        Pago simulado aprobado · referencia {order.payment.reference}. No se realizó ningún cobro real.
      </Notice>

      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <section aria-labelledby="h-entrega">
          <h2 id="h-entrega" className="text-heading mb-4">
            Entrega y pago
          </h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-soft">Entrega</dt>
            <dd>{DELIVERY_LABELS[order.delivery.method]}</dd>
            {order.delivery.address && (
              <>
                <dt className="text-ink-soft">Dirección</dt>
                <dd>
                  {order.delivery.address.street} {order.delivery.address.number}
                  {order.delivery.address.apartment ? `, ${order.delivery.address.apartment}` : ""}, {order.delivery.address.comuna}
                </dd>
              </>
            )}
            <dt className="text-ink-soft">Fecha estimada</dt>
            <dd>
              {formatDate(estimatedDate(order))} <span className="text-ink-soft">({formatDays(order.delivery.days)})</span>
            </dd>
            <dt className="text-ink-soft">Documento</dt>
            <dd className="capitalize">{order.document.type}</dd>
            <dt className="text-ink-soft">Medio de pago</dt>
            <dd>{PAYMENT_LABELS[order.payment.method]}</dd>
          </dl>
          {(workOrders.length > 0 || quotes.length > 0) && (
            <div className="mt-6 rounded-sm bg-linen p-4 text-sm">
              <p className="font-medium">Próximos pasos</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
                {workOrders.length > 0 && <li>Iniciamos {workOrders.length === 1 ? "la orden de trabajo" : `${workOrders.length} órdenes de trabajo`} en el taller. Podrás seguir cada etapa desde tu cuenta.</li>}
                {quotes.map((q) => (
                  <li key={q.id}>
                    Abono registrado para la cotización {q.number}. Coordinaremos {q.kind === "tapiceria" ? "el retiro del mueble" : "la confección"}.
                  </li>
                ))}
                {order.totals.balance > 0 && <li>El saldo se paga al momento de la entrega.</li>}
              </ul>
            </div>
          )}
        </section>
        <section aria-labelledby="h-resumen">
          <h2 id="h-resumen" className="text-heading mb-2">
            Resumen
          </h2>
          <ul className="divide-y divide-line">
            {order.items.map((i) => (
              <li key={i.id}>
                <CartLine item={i} compact />
              </li>
            ))}
          </ul>
          <OrderSummary className="mt-3 border-t border-line pt-4" totals={order.totals} couponCode={order.couponCode} />
        </section>
      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <Link href={`/mi-cuenta/pedidos/${order.id}`} className={buttonClass("primary", "lg")}>
          Seguir mi pedido
        </Link>
        <Link href="/" className={buttonClass("secondary", "lg")}>
          Volver a la tienda
        </Link>
      </div>
    </div>
  );
}
