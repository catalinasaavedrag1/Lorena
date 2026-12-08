"use client";

import { Info } from "lucide-react";
import type { BreakdownKind, PriceBreakdown } from "@/domain";
import { Badge } from "@/components/ui/feedback";
import { cn } from "@/lib/cn";
import { formatCLP, formatCm, formatDays, formatMeters, formatNumber } from "@/lib/format";

const KIND_LABEL: Record<BreakdownKind, string> = {
  fabric: "Tela",
  lining: "Forros",
  labor: "Confección",
  finish: "Terminaciones",
  accessory: "Complementos",
  filling: "Rellenos",
  service: "Servicios",
  transport: "Logística",
  installation: "Instalación",
  discount: "Descuentos",
  other: "Otros trabajos",
};
const KIND_ORDER: BreakdownKind[] = ["fabric", "lining", "labor", "finish", "accessory", "filling", "other", "service", "installation", "transport", "discount"];

export const isReference = (p: PriceBreakdown) => p.mode !== "calculated";

/** Rótulo del modo de precio (siempre explícito: es una estimación). */
export function PriceModeBadge({ price, className }: { price: PriceBreakdown; className?: string }) {
  if (isReference(price))
    return (
      <Badge tone="accent" className={className}>
        Precio referencial
      </Badge>
    );
  return (
    <Badge tone="olive" className={className}>
      {price.isEstimate ? "Estimación con tela de referencia" : "Precio calculado"}
    </Badge>
  );
}

/** Monto principal: total calculado o rango referencial. */
export function PriceAmount({ price, size = "lg", className }: { price: PriceBreakdown; size?: "md" | "lg"; className?: string }) {
  const cls = size === "lg" ? "font-serif text-[28px] leading-tight" : "text-lg font-medium";
  if (isReference(price) && price.range)
    return (
      <p className={cn("tabular-nums text-ink", cls, className)}>
        <span className="sr-only">Rango referencial entre </span>
        {formatCLP(price.range.min)}
        <span aria-hidden> – </span>
        <span className="sr-only"> y </span>
        {formatCLP(price.range.max)}
      </p>
    );
  return <p className={cn("tabular-nums text-ink", cls, className)}>{formatCLP(price.total)}</p>;
}

/** Resumen compacto de precio (vista lateral). */
export function PriceHeadline({ price, className }: { price: PriceBreakdown; className?: string }) {
  const ref = isReference(price);
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">{ref ? "Rango estimado" : "Total estimado"}</p>
        <PriceModeBadge price={price} />
      </div>
      <PriceAmount price={price} className="mt-1" />
      <p className="mt-1 text-[13px] leading-snug text-ink-soft">
        {ref
          ? "Requiere revisión técnica: te enviaremos un presupuesto. No es un precio final."
          : `Incluye IVA${price.quantity > 1 ? ` · ${price.quantity} unidades (${formatCLP(price.unitTotal)} c/u)` : ""}. Abono ${Math.round(price.depositPct * 100)} %: ${formatCLP(price.deposit)}.`}
      </p>
      <p className="mt-0.5 text-[13px] text-ink-soft">Plazo estimado: {formatDays(price.leadTime)}</p>
    </div>
  );
}

/** Medidas terminadas, de corte y consumo de tela. */
export function ResultsList({ price, className }: { price: PriceBreakdown; className?: string }) {
  const consumption = price.consumption;
  const extra: Array<{ label: string; value: string; hint?: string }> = [];
  const main = consumption[0];
  if (main?.cutLengthCm) extra.push({ label: "Largo de corte", value: formatCm(main.cutLengthCm), hint: main.widths ? `${formatNumber(main.widths)} ${main.widths === 1 ? "ancho" : "anchos"} de tela` : undefined });
  const rows = [...price.results, ...extra];
  if (!rows.length) return null;
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-3 text-sm", className)}>
      {rows.map((r) => (
        <div key={r.label} className="min-w-0">
          <dt className="text-[12px] text-ink-soft">{r.label}</dt>
          <dd className="font-medium text-ink tabular-nums">{r.value}</dd>
          {r.hint && <dd className="text-[12px] leading-snug text-ink-faint">{r.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** Desglose completo: líneas por categoría, IVA, total, abono y consumo. */
export function PriceBreakdownView({ price, className }: { price: PriceBreakdown; className?: string }) {
  const ref = isReference(price);
  const groups = KIND_ORDER.map((kind) => ({ kind, lines: price.lines.filter((l) => l.kind === kind) })).filter((g) => g.lines.length);
  return (
    <div className={cn("text-sm", className)}>
      <table className="w-full border-collapse">
        <caption className="sr-only">Desglose del precio estimado (valores netos, sin IVA)</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Concepto</th>
            <th scope="col">Monto neto</th>
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.kind} className="border-b border-line">
            <tr>
              <th scope="rowgroup" colSpan={2} className="pt-3 pb-1 text-left text-[11.5px] font-medium tracking-wider text-ink-soft uppercase">
                {KIND_LABEL[g.kind]}
              </th>
            </tr>
            {g.lines.map((l) => (
              <tr key={l.id} className="align-top">
                <th scope="row" className="py-1 pr-3 text-left font-normal text-ink">
                  {l.label}
                  {(l.detail || (l.quantity != null && l.unit)) && (
                    <span className="block text-[12px] text-ink-soft">
                      {l.detail ?? `${formatNumber(l.quantity!, 2)} ${l.unit}${l.unitPrice ? ` × ${formatCLP(l.unitPrice)}` : ""}`}
                    </span>
                  )}
                </th>
                <td className="py-1 text-right tabular-nums text-ink">{formatCLP(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        ))}
        <tfoot>
          <tr>
            <th scope="row" className="pt-3 text-left font-normal text-ink-soft">
              Neto
            </th>
            <td className="pt-3 text-right tabular-nums">{formatCLP(price.net)}</td>
          </tr>
          <tr>
            <th scope="row" className="text-left font-normal text-ink-soft">
              IVA ({Math.round(price.taxRate * 100)} %)
            </th>
            <td className="text-right tabular-nums">{formatCLP(price.tax)}</td>
          </tr>
          <tr className="text-[15px]">
            <th scope="row" className="pt-1.5 text-left font-medium">
              {ref ? "Total estimado (referencial)" : "Total estimado"}
            </th>
            <td className="pt-1.5 text-right font-medium tabular-nums">{formatCLP(price.total)}</td>
          </tr>
          {ref && price.range ? (
            <tr>
              <th scope="row" className="text-left font-normal text-ink-soft">
                Rango referencial
              </th>
              <td className="text-right tabular-nums text-ink-soft">
                {formatCLP(price.range.min)} – {formatCLP(price.range.max)}
              </td>
            </tr>
          ) : (
            <tr>
              <th scope="row" className="text-left font-normal text-ink-soft">
                Abono al confirmar ({Math.round(price.depositPct * 100)} %)
              </th>
              <td className="text-right tabular-nums text-ink-soft">{formatCLP(price.deposit)}</td>
            </tr>
          )}
        </tfoot>
      </table>

      {price.consumption.length > 0 && (
        <div className="mt-4 rounded-md bg-linen/70 px-3 py-2.5">
          <p className="text-[12px] font-medium tracking-wider text-ink-soft uppercase">Consumo de tela calculado</p>
          <ul className="mt-1.5 space-y-1.5">
            {price.consumption.map((c, i) => (
              <li key={`${c.fabricId}-${i}`} className="text-[13px] leading-snug">
                <span className="font-medium tabular-nums">{formatMeters(c.meters)}</span>
                <span className="text-ink-soft">
                  {c.orientation === "horizontal" ? " · tela girada" : ""}
                  {c.seams > 0 ? ` · ${c.seams} ${c.seams === 1 ? "unión" : "uniones"}` : ""} · {formatNumber(c.wastePct)} % de margen
                </span>
                {c.notes.length > 0 && <span className="block text-[12px] text-ink-soft">{c.notes.join(" ")}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 flex gap-1.5 text-[12px] leading-snug text-ink-faint">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {ref ? "Valores referenciales calculados con parámetros de la tienda; el presupuesto final se envía tras la revisión." : "Estimación automática según tus medidas y parámetros vigentes. Montos de líneas sin IVA."}
      </p>
    </div>
  );
}
