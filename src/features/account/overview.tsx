"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, CreditCard, FileQuestion, FileText, LayoutGrid, Ruler, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { ItemThumb } from "@/components/art/item-thumb";
import { Badge, EmptyState, Skeleton } from "@/components/ui/feedback";
import { ORDER_STATUS, QUOTE_KIND_LABELS } from "@/data/vocabulary";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { formatCLP, formatDate, plural } from "@/lib/format";
import { accountOverview, orderProgress } from "@/services/account";
import { configuratorPath } from "@/services/catalog";
import { effectiveStatus } from "@/services/quotes";
import { AppointmentItem } from "@/features/tracking/appointment-item";
import { ProgressBar } from "@/features/tracking/progress-bar";
import { AccountPageHeader, Section, TextLink } from "./ui";
import { useNow } from "@/hooks/use-now";

function StepRow({ icon, title, description, href, cta, tone = "neutral" }: { icon: ReactNode; title: ReactNode; description?: ReactNode; href: string; cta: string; tone?: "neutral" | "accent" }) {
  return (
    <li className="flex items-start gap-3 py-3.5">
      <span className={tone === "accent" ? "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-terracotta-soft text-terracotta-deep [&_svg]:size-4" : "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-linen text-ink-soft [&_svg]:size-4"} aria-hidden>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{title}</p>
        {description && <p className="mt-0.5 text-[13px] text-ink-soft">{description}</p>}
      </div>
      <Link href={href} className="inline-flex shrink-0 items-center gap-1 self-center text-[13px] font-medium text-olive-deep hover:underline hover:underline-offset-4">
        {cta} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </li>
  );
}

export function AccountOverview() {
  const customer = useCurrentCustomer();
  const now = useNow();
  const data = useQuery((db) => (customer && now ? { ...accountOverview(db, customer.id, now), db } : null), [customer?.id, now?.getTime()]);
  if (!customer) return null;
  if (!data || !now) return <Skeleton className="h-64 w-full" />;
  const { db } = data;
  const steps = data.quotesToAnswer.length + data.quotesToPay.length;

  return (
    <div>
      <AccountPageHeader title="Resumen" description="Lo que necesita tu atención y el avance de tus encargos." />

      <Section title="Próximos pasos" id="pasos" action={steps > 0 ? <Badge tone="accent">{plural(steps, "pendiente")}</Badge> : undefined}>
        {steps === 0 && data.quotesInProgress.length === 0 ? (
          <p className="py-3 text-sm text-ink-soft">No tienes acciones pendientes. Cuando te enviemos un presupuesto o necesitemos información, aparecerá aquí.</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.quotesToAnswer.map((q) =>
              effectiveStatus(q, now) === "info_pendiente" ? (
                <StepRow key={q.id} tone="accent" icon={<FileQuestion />} title={`Necesitamos información para ${q.number}`} description={`${QUOTE_KIND_LABELS[q.kind]} · ${q.request.items.map((i) => i.title).join(", ")}`} href={`/mi-cuenta/cotizaciones/${q.id}#responder`} cta="Responder" />
              ) : (
                <StepRow key={q.id} tone="accent" icon={<FileText />} title={`Presupuesto disponible: ${q.number}`} description={`Revisa las alternativas y elige la que prefieras · ${q.request.items.map((i) => i.title).join(", ")}`} href={`/mi-cuenta/cotizaciones/${q.id}`} cta="Revisar" />
              ),
            )}
            {data.quotesToPay.map((q) => (
              <StepRow key={q.id} tone="accent" icon={<CreditCard />} title={`Paga el abono de ${q.number}`} description={`Aprobaste la alternativa ${q.approval!.snapshot.alternative.label}. Abono: ${formatCLP(q.approval!.snapshot.totals.deposit)}.`} href={`/mi-cuenta/cotizaciones/${q.id}#pago`} cta="Pagar abono" />
            ))}
            {data.quotesInProgress.map((q) => (
              <StepRow key={q.id} icon={<FileText />} title={`${q.number} en revisión`} description="Estamos preparando tu presupuesto. Te avisaremos cuando esté listo." href={`/mi-cuenta/cotizaciones/${q.id}`} cta="Ver" />
            ))}
          </ul>
        )}
      </Section>

      <Section title="Pedidos en curso" id="pedidos" action={<TextLink href="/mi-cuenta/pedidos">Ver todos</TextLink>}>
        {data.activeOrders.length === 0 ? (
          <p className="py-3 text-sm text-ink-soft">
            No tienes pedidos en curso. <TextLink href="/">Explorar la tienda</TextLink>
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {data.activeOrders.slice(0, 4).map((o) => (
              <li key={o.id}>
                <Link href={`/mi-cuenta/pedidos/${o.id}`} className="group flex items-center gap-4 py-3.5">
                  <div className="flex -space-x-3">
                    {o.items.slice(0, 3).map((i) => (
                      <ItemThumb key={i.id} visual={i.visual} className="size-12 overflow-hidden rounded-sm border-2 border-canvas bg-linen" />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-ink group-hover:text-olive-deep">{o.number}</p>
                      <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                    </div>
                    <p className="truncate text-[13px] text-ink-soft">
                      {formatDate(o.createdAt)} · {o.items.map((i) => i.title).join(", ")}
                    </p>
                    <ProgressBar value={orderProgress(o)} label={`Avance del pedido ${o.number}`} className="mt-2 max-w-xs" />
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-ink-faint group-hover:text-ink" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Próximas citas" id="citas" action={<TextLink href="/mi-cuenta/citas">Ver agenda</TextLink>}>
        {data.appointments.length === 0 ? (
          <p className="py-3 text-sm text-ink-soft">No tienes visitas, retiros ni instalaciones agendadas.</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.appointments.slice(0, 3).map((a) => (
              <li key={a.id} className="py-3.5">
                <AppointmentItem appointment={a} compact />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Configuraciones guardadas" id="configs" action={<TextLink href="/mi-cuenta/configuraciones">Ver todas</TextLink>}>
        {data.configurations.length === 0 ? (
          <p className="py-3 text-sm text-ink-soft">
            Aún no guardas configuraciones. Diseña <TextLink href="/a-medida">cortinas, manteles o fundas a medida</TextLink> y retómalas cuando quieras.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {data.configurations.slice(0, 3).map((c) => {
              const schema = db.configurators.find((s) => s.id === c.configuratorId);
              return (
                <li key={c.id} className="flex items-center gap-3 py-3">
                  <SlidersHorizontal className="size-4 shrink-0 text-ink-soft" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink">{c.name}</p>
                    <p className="text-[12.5px] text-ink-soft">
                      {schema?.name ?? c.configuratorId} · {c.price ? formatCLP(c.price.total) : "sin precio calculado"} · {formatDate(c.updatedAt)}
                    </p>
                  </div>
                  <TextLink href={`${configuratorPath(db, c.configuratorId)}?config=${c.id}`}>Retomar</TextLink>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {[
          { href: "/mi-cuenta/medidas", icon: <Ruler />, label: "Medidas guardadas", value: plural(data.measurements, "perfil", "perfiles") },
          { href: "/tableros", icon: <LayoutGrid />, label: "Tableros de inspiración", value: plural(data.boards, "tablero") },
          { href: "/mi-cuenta/citas", icon: <CalendarDays />, label: "Agenda", value: plural(data.appointments.length, "cita próxima", "citas próximas") },
        ].map((x) => (
          <Link key={x.href} href={x.href} className="group flex items-center gap-3 rounded-md bg-linen/60 px-4 py-3.5 transition-colors hover:bg-linen [&_svg]:size-4">
            <span className="text-ink-soft" aria-hidden>
              {x.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-ink-soft">{x.label}</span>
              <span className="block text-sm font-medium text-ink">{x.value}</span>
            </span>
            <ArrowRight className="size-4 text-ink-faint group-hover:text-ink" aria-hidden />
          </Link>
        ))}
      </div>
      {steps === 0 && data.activeOrders.length === 0 && data.appointments.length === 0 && data.configurations.length === 0 && (
        <EmptyState className="mt-6" title="Tu cuenta está lista" description="Cuando compres, cotices o guardes medidas, verás aquí el seguimiento." />
      )}
    </div>
  );
}
