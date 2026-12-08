"use client";

import { Check, Star } from "lucide-react";
import type { QuoteAlternative, QuoteTotals, QuoteVersion } from "@/domain";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatNumber } from "@/lib/format";
import { lineNet } from "@/services/pricing/totals";
import { versionTotals } from "@/services/quotes";

export function TotalsTable({ totals, discountPct, depositPct, taxRate, className }: { totals: QuoteTotals; discountPct: number; depositPct: number; taxRate: number; className?: string }) {
  const row = (label: string, value: string, opts: { strong?: boolean; soft?: boolean } = {}) => (
    <div className={cn("flex justify-between gap-3", opts.strong && "text-[15px] font-medium text-ink", opts.soft && "text-ink-soft")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
  return (
    <dl className={cn("space-y-1 text-[13px]", className)}>
      {row("Neto", formatCLP(totals.net), { soft: true })}
      {totals.discount > 0 && row(`Descuento (${formatNumber(discountPct)} %)`, `− ${formatCLP(totals.discount)}`, { soft: true })}
      {row(`IVA (${Math.round(taxRate * 100)} %)`, formatCLP(totals.tax), { soft: true })}
      <div className="border-t border-line pt-1.5">{row("Total", formatCLP(totals.total), { strong: true })}</div>
      {row(`Abono (${Math.round(depositPct * 100)} %)`, formatCLP(totals.deposit))}
      {row("Saldo contra entrega", formatCLP(totals.balance), { soft: true })}
    </dl>
  );
}

const UNIT_LABEL: Record<string, string> = { m: "m", un: "un.", "m²": "m²", hr: "h", servicio: "serv.", gl: "gl." };

/** Alternativas de un presupuesto, lado a lado, con totales y selección. */
export function QuoteAlternatives({
  version,
  approvedAlternativeId,
  canChoose,
  onChoose,
  readOnlyNote,
}: {
  version: QuoteVersion;
  approvedAlternativeId?: string;
  canChoose: boolean;
  onChoose?: (alt: QuoteAlternative, totals: QuoteTotals) => void;
  readOnlyNote?: string;
}) {
  const db = useDb();
  const taxRate = db.settings.taxRate;
  const alts = version.alternatives;
  const cols = alts.length >= 3 ? "lg:grid-cols-3" : alts.length === 2 ? "md:grid-cols-2" : "max-w-xl";
  return (
    <div>
      <ul className={cn("scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:overflow-visible sm:px-0 print:grid print:grid-cols-3", cols)} aria-label="Alternativas del presupuesto">
        {alts.map((alt) => {
          const totals = versionTotals(db, version, alt);
          const approved = approvedAlternativeId === alt.id;
          const dimmed = !!approvedAlternativeId && !approved;
          return (
            <li
              key={alt.id}
              className={cn(
                "flex w-[86%] shrink-0 snap-start flex-col rounded-md border bg-surface sm:w-auto",
                approved ? "border-olive-deep ring-1 ring-olive-deep" : alt.recommended && !approvedAlternativeId ? "border-terracotta/60" : "border-line",
                dimmed && "opacity-70",
              )}
            >
              <div className="border-b border-line px-4 pt-4 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="eyebrow">Alternativa {alt.label}</p>
                  {approved ? (
                    <Badge tone="success">
                      <Check className="size-3" aria-hidden /> Aprobada
                    </Badge>
                  ) : alt.recommended ? (
                    <Badge tone="accent">
                      <Star className="size-3" aria-hidden /> Recomendada
                    </Badge>
                  ) : null}
                </div>
                <h3 className="mt-1.5 font-serif text-lg leading-snug">{alt.title}</h3>
                {alt.description && <p className="mt-1 text-[13px] leading-snug text-ink-soft">{alt.description}</p>}
              </div>
              <ul className="flex-1 divide-y divide-line/70 px-4 py-2 text-[13px]" aria-label={`Detalle de la alternativa ${alt.label}`}>
                {alt.lines.map((l) => (
                  <li key={l.id} className="flex justify-between gap-3 py-1.5">
                    <span className="min-w-0">
                      <span className="block text-ink">{l.description || "Ítem"}</span>
                      <span className="block text-[12px] text-ink-faint tabular-nums">
                        {formatNumber(l.quantity, 2)} {UNIT_LABEL[l.unit] ?? l.unit} × {formatCLP(l.unitPrice)}
                      </span>
                    </span>
                    <span className="shrink-0 text-ink-soft tabular-nums">{formatCLP(lineNet(l))}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-line bg-linen/40 px-4 py-3">
                <TotalsTable totals={totals} discountPct={alt.discountPct} depositPct={version.depositPct} taxRate={taxRate} />
                {canChoose && onChoose && (
                  <Button className="mt-3 print:hidden" block variant={alt.recommended ? "primary" : "secondary"} onClick={() => onChoose(alt, totals)}>
                    Aprobar alternativa {alt.label}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[12px] text-ink-faint">
        Valores en pesos chilenos; líneas en valores netos, IVA calculado sobre el total. {readOnlyNote}
      </p>
    </div>
  );
}
