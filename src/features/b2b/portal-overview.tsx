"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/feedback";
import { buttonClass } from "@/components/ui/button";
import { ORDER_STATUS } from "@/data/vocabulary";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, plural } from "@/lib/format";
import { orderProgress } from "@/services/account";
import { PROJECT_STATUS, companyOverview } from "@/services/b2b";
import { effectiveStatus } from "@/services/quotes";
import { AccountPageHeader, Section } from "@/features/account/ui";
import { useNow } from "@/features/account/use-now";
import { QuoteStatusBadge } from "@/features/quotes-client/quote-status-badge";
import { ProgressBar } from "@/features/tracking/progress-bar";
import { AccessNotice, useCompanyAccount } from "./portal-shell";

function hint(status: string, paid: boolean) {
  if (status === "enviado") return "Revisar presupuesto y elegir alternativa";
  if (status === "info_pendiente") return "Responder consulta del equipo";
  if (status === "aprobado" && !paid) return "Pagar abono para iniciar producción";
  return "";
}

export function PortalOverview() {
  const { company } = useCompanyAccount();
  const now = useNow();
  const data = useQuery((db) => (company ? companyOverview(db, company.id, now ?? undefined) : null), [company?.id, now?.getTime()]);
  if (!company || !data) return null;
  const stats = [
    { label: "Por responder", value: data.needsAction.length, href: "/empresas/portal/cotizaciones" },
    { label: "Cotizaciones en preparación", value: data.inProgress.length, href: "/empresas/portal/cotizaciones" },
    { label: "Pedidos en curso", value: data.activeOrders.length, href: "/empresas/portal/pedidos" },
    { label: "Proyectos activos", value: data.activeProjects.length, href: "/empresas/portal/proyectos" },
  ];
  return (
    <div>
      <AccountPageHeader title="Resumen" description="El estado de los proyectos, cotizaciones y pedidos de tu empresa." />
      <dl className="grid grid-cols-2 border-y border-line sm:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className={cn("border-line py-4 pr-4", i % 2 === 1 && "border-l pl-4", i === 2 && "sm:border-l sm:pl-4", i >= 2 && "max-sm:border-t")}>
            <dt className="text-[12.5px] text-ink-soft">{s.label}</dt>
            <dd className="mt-1 font-serif text-3xl text-ink tabular-nums">
              <Link href={s.href} className="hover:text-olive-deep">
                {s.value}
              </Link>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-ink-soft">
        Total aprobado en cotizaciones: <span className="font-medium text-ink tabular-nums">{formatCLP(data.approvedTotal)}</span>
        {company.discountPct > 0 && <> · descuento de cuenta {company.discountPct}% (demo)</>}
      </p>

      <Section title="Requiere tu atención" className="mt-10">
        {data.needsAction.length === 0 ? (
          <p className="text-sm text-ink-soft">No hay cotizaciones esperando tu respuesta.</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {data.needsAction.map((q) => {
              const s = now ? effectiveStatus(q, now) : q.status;
              return (
                <li key={q.id}>
                  <Link href={`/mi-cuenta/cotizaciones/${q.id}`} className="group flex items-center justify-between gap-4 py-3">
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink group-hover:text-olive-deep">{q.number}</span>
                        <QuoteStatusBadge quote={q} />
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-ink-soft">{q.request.items.map((i) => i.title).join(", ")}</span>
                      <span className="mt-0.5 block text-[13px] font-medium text-terracotta-deep">{hint(s, !!q.depositOrderId)}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-ink-faint group-hover:text-ink" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <div className="mt-10 grid gap-10 xl:grid-cols-2">
        <Section
          title="Proyectos"
          className="mt-0"
          action={
            <Link href="/empresas/portal/proyectos" className="text-[13px] text-olive-deep underline underline-offset-4">
              Ver todos
            </Link>
          }
        >
          {data.projects.length === 0 ? (
            <p className="text-sm text-ink-soft">Aún no hay proyectos registrados.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {data.projects.slice(0, 4).map((p) => (
                <li key={p.id} className="py-3">
                  <Link href={`/empresas/portal/proyectos#${p.id}`} className="group block">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink group-hover:text-olive-deep">{p.name}</span>
                      <Badge tone={PROJECT_STATUS[p.status].tone}>{PROJECT_STATUS[p.status].label}</Badge>
                    </span>
                    <span className="mt-0.5 block text-[13px] text-ink-soft">
                      {plural(p.rooms.length, "espacio")} · {plural(p.quoteIds.length, "cotización", "cotizaciones")} · actualizado el {formatDate(p.updatedAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="Pedidos recientes"
          className="mt-0"
          action={
            <Link href="/empresas/portal/pedidos" className="text-[13px] text-olive-deep underline underline-offset-4">
              Ver todos
            </Link>
          }
        >
          {data.orders.length === 0 ? (
            <p className="text-sm text-ink-soft">Aún no hay pedidos.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {data.orders.slice(0, 4).map((o) => (
                <li key={o.id} className="py-3">
                  <Link href={`/mi-cuenta/pedidos/${o.id}`} className="group block">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink group-hover:text-olive-deep">Pedido {o.number}</span>
                      <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-ink-soft">{o.items.map((i) => i.title).join(", ")}</span>
                    {o.status !== "cancelado" && <ProgressBar value={orderProgress(o)} label={`Avance del pedido ${o.number}`} className="mt-2 max-w-xs" />}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="mt-10 flex flex-wrap gap-2">
        <Link href="/empresas/cotizar" className={buttonClass("primary")}>
          Solicitar nueva cotización
        </Link>
        <Link href="/empresas/portal/recompra" className={buttonClass("secondary")}>
          Solicitar recompra
        </Link>
        <Link href="/telas/muestras" className={buttonClass("ghost")}>
          Pedir muestras de tela
        </Link>
      </div>
      <AccessNotice className="mt-8" />
    </div>
  );
}
