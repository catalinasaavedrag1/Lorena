"use client";

import type { ReactNode } from "react";
import type { OrderTotals } from "@/domain";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";

/** Resumen de totales (carro y checkout). Todos los montos incluyen IVA. */
export function OrderSummary({ totals, shippingLabel, shippingPending, className, children, couponCode }: { totals: OrderTotals; shippingLabel?: string; shippingPending?: boolean; className?: string; children?: ReactNode; couponCode?: string }) {
  const row = (label: ReactNode, value: ReactNode, cls?: string) => (
    <div className={cn("flex items-baseline justify-between gap-4", cls)}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
  return (
    <div className={className}>
      <dl className="space-y-2 text-sm">
        {row("Subtotal", formatCLP(totals.subtotal))}
        {totals.discount > 0 && row(`Descuento${couponCode ? ` (${couponCode})` : ""}`, `− ${formatCLP(totals.discount)}`, "text-olive-deep")}
        {row(shippingLabel ?? "Despacho", shippingPending ? <span className="text-ink-soft">Se calcula en el checkout</span> : totals.shipping === 0 ? "Sin costo" : formatCLP(totals.shipping))}
        <div className="my-3 border-t border-line" />
        {row(<span className="font-medium">Total</span>, <span className="font-serif text-xl">{formatCLP(totals.total)}</span>)}
        <p className="text-right text-xs text-ink-soft">Incluye IVA por {formatCLP(totals.tax)}</p>
        {totals.balance > 0 && (
          <div className="mt-3 space-y-1.5 rounded-sm bg-linen p-3">
            {row(<span className="font-medium">Pagas hoy</span>, <span className="font-medium">{formatCLP(totals.payNow)}</span>)}
            {row(<span className="text-ink-soft">Saldo al entregar</span>, <span className="text-ink-soft">{formatCLP(totals.balance)}</span>)}
            <p className="text-xs text-ink-soft">Los trabajos a medida y las cotizaciones aprobadas se reservan con un abono.</p>
          </div>
        )}
      </dl>
      {children}
    </div>
  );
}
