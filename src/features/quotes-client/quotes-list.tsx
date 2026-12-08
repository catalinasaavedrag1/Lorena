"use client";

import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Quote } from "@/domain";
import { buttonClass } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { EmptyState } from "@/components/ui/feedback";
import { QUOTE_KIND_LABELS } from "@/data/vocabulary";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { formatCLP, formatDate, plural } from "@/lib/format";
import { quoteDisplayTotal, quoteNeedsAction } from "@/services/account";
import { effectiveStatus, quotesOf } from "@/services/quotes";
import { AccountPageHeader } from "@/features/account/ui";
import { useNow } from "@/features/account/use-now";
import { QuoteStatusBadge } from "./quote-status-badge";

const CLOSED = new Set(["rechazado", "vencido", "cancelado"]);

function actionHint(q: Quote, now: Date | null) {
  const s = now ? effectiveStatus(q, now) : q.status;
  if (s === "enviado") return "Revisa y elige una alternativa";
  if (s === "info_pendiente") return "Responde nuestra consulta";
  if (s === "aprobado" && !q.depositOrderId) return "Paga el abono para iniciar";
  if (s === "aprobado") return "En producción";
  if (s === "modificacion") return "Preparando nueva versión";
  if (s === "vencido") return "Puedes pedir una actualización";
  return null;
}

export function QuotesList() {
  const customer = useCurrentCustomer();
  const data = useQuery((db) => quotesOf(db, customer?.id).map((q) => ({ q, total: quoteDisplayTotal(db, q) })), [customer?.id]);
  return (
    <div>
      <AccountPageHeader
        title="Mis cotizaciones"
        description="Solicitudes de tapicería, confección a medida, instalación y proyectos. Aquí revisas presupuestos, apruebas una alternativa y pagas el abono."
        actions={
          <Link href="/tapiceria/cotizar" className={buttonClass("secondary", "sm")}>
            Nueva solicitud de tapicería
          </Link>
        }
      />
      {data.length === 0 ? (
        <EmptyState
          icon={<FileText />}
          title="No tienes cotizaciones"
          description="Cotiza un retapizado o una confección especial y te enviaremos un presupuesto con alternativas."
          action={
            <>
              <Link href="/tapiceria/cotizar" className={buttonClass("primary")}>
                Cotizar tapicería
              </Link>
              <Link href="/a-medida" className={buttonClass("secondary")}>
                Confección a medida
              </Link>
            </>
          }
        />
      ) : (
        <QuoteFilterList data={data} />
      )}
    </div>
  );
}

/** Lista filtrable de cotizaciones (cuenta personal y portal empresas). */
export function QuoteFilterList({ data, meta }: { data: Array<{ q: Quote; total: { amount: number; prefix: string } | null }>; meta?: (q: Quote) => ReactNode }) {
  const now = useNow();
  const [filter, setFilter] = useState("todas");
  const pending = data.filter(({ q }) => quoteNeedsAction(q, now ?? undefined));
  const list = data.filter(({ q }) => {
    const s = now ? effectiveStatus(q, now) : q.status;
    if (filter === "responder") return quoteNeedsAction(q, now ?? undefined);
    if (filter === "cerradas") return CLOSED.has(s);
    if (filter === "curso") return !CLOSED.has(s);
    return true;
  });
  return (
    <>
      <Segmented
        label="Filtrar cotizaciones"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "todas", label: `Todas (${data.length})` },
          { value: "responder", label: `Por responder (${pending.length})` },
          { value: "curso", label: "En curso" },
          { value: "cerradas", label: "Cerradas" },
        ]}
      />
      <ul className="mt-5 divide-y divide-line border-y border-line" aria-live="polite">
        {list.map(({ q, total }) => {
          const hint = actionHint(q, now);
          const needs = quoteNeedsAction(q, now ?? undefined);
          return (
            <li key={q.id}>
              <Link href={`/mi-cuenta/cotizaciones/${q.id}`} className="group grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-ink group-hover:text-olive-deep">{q.number}</p>
                    <span className="text-[13px] text-ink-soft">{QUOTE_KIND_LABELS[q.kind]}</span>
                    <QuoteStatusBadge quote={q} />
                  </div>
                  <p className="mt-0.5 truncate text-[13px] text-ink-soft">
                    {formatDate(q.createdAt)} · {plural(q.request.items.length, "ítem", "ítems")}: {q.request.items.map((i) => i.title).join(", ")}
                  </p>
                  {meta && <p className="mt-0.5 text-[12.5px] text-ink-faint">{meta(q)}</p>}
                  {hint && <p className={needs ? "mt-1 text-[13px] font-medium text-terracotta-deep" : "mt-1 text-[13px] text-ink-soft"}>{hint}</p>}
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <p className="text-sm text-ink tabular-nums">
                    {total ? (
                      <>
                        {total.prefix && <span className="mr-1 text-[12px] text-ink-soft">{total.prefix}</span>}
                        <span className="font-medium">{formatCLP(total.amount)}</span>
                      </>
                    ) : (
                      <span className="text-[13px] text-ink-soft">Presupuesto en preparación</span>
                    )}
                  </p>
                  <ArrowRight className="size-4 text-ink-faint group-hover:text-ink" aria-hidden />
                </div>
              </Link>
            </li>
          );
        })}
        {list.length === 0 && <li className="py-8 text-center text-sm text-ink-soft">No hay cotizaciones en este filtro.</li>}
      </ul>
    </>
  );
}
