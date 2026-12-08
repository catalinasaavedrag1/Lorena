"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarDays, ClipboardList, Factory, FileText, PackageX, Receipt, TrendingUp } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { APPOINTMENT_KIND, QUOTE_KIND_LABELS, QUOTE_STATUS } from "@/data/vocabulary";
import { Badge } from "@/components/ui/feedback";
import { AdminPage, Panel, StatTile, StatusBadge } from "@/features/admin/ui";
import { useStaff } from "@/features/admin/shell/use-staff";
import { useDb, useHydrated } from "@/hooks/use-store";
import { daysBetween } from "@/lib/dates";
import { formatCLP } from "@/lib/format";
import { dashboardData, relDelta } from "@/services/admin/dashboard";
import { customerById } from "@/services/customers";
import { stageLabel } from "@/services/production";
import { effectiveStatus } from "@/services/quotes";
import { CategorySalesBars, WeeklySalesChart } from "./sales-charts";
import { useToday } from "./use-today";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];
const shortDay = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** "hoy", "ayer", "hace 3 días" a partir de `today` (sin leer el reloj). */
function ago(iso: string, today: string) {
  const d = daysBetween(`${iso.slice(0, 10)}T12:00:00Z`, `${today}T12:00:00Z`);
  return d <= 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`;
}
function dueText(due: string, today: string) {
  const d = daysBetween(`${today}T12:00:00Z`, `${due}T12:00:00Z`);
  if (d < 0) return `atrasada ${-d} ${d === -1 ? "día" : "días"}`;
  return d === 0 ? "vence hoy" : d === 1 ? "vence mañana" : `vence en ${d} días`;
}

/** Ruta /admin: indicadores, gráficos y pendientes accionables. */
export function AdminDashboard() {
  const hydrated = useHydrated();
  const today = useToday();
  const { member } = useStaff();
  return (
    <AdminPage title="Resumen" description="Indicadores y pendientes del negocio con los datos de demostración de este navegador.">
      {!hydrated || !today ? <DashboardSkeleton /> : <DashboardBody today={today} firstName={member?.name.split(" ")[0]} />}
    </AdminPage>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label="Cargando resumen">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-[92px] animate-pulse rounded-md bg-linen/60" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-md bg-linen/60" />
        <div className="h-72 animate-pulse rounded-md bg-linen/60" />
      </div>
    </div>
  );
}

function DashboardBody({ today, firstName }: { today: string; firstName?: string }) {
  const db = useDb();
  const data = useMemo(() => dashboardData(db, today), [db, today]);
  const { month } = data;
  const vs = `vs. 1–${Number(month.range.to.slice(8, 10))} ${month.previousLabel}`;
  const salesDelta = relDelta(month.sales.total, month.previous.total);
  const avgDelta = relDelta(month.sales.average, month.previous.average);
  const lateCount = data.production.late.length;
  const highPriority = data.quotes.toReview.filter((q) => q.priority === "alta").length;

  return (
    <div className="space-y-4">
      {firstName && (
        <p className="text-[13px] text-ink-soft">
          Hola, {firstName}. Período: <span className="text-ink">{month.label}</span> (al {shortDay(today)}).
        </p>
      )}
      <section aria-label="Indicadores" className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        <StatTile label="Ventas del mes" icon={<TrendingUp />} value={formatCLP(month.sales.total)} delta={salesDelta ?? undefined} deltaLabel={salesDelta != null ? vs : "sin datos del mes anterior"} href="/admin/reportes" />
        <StatTile label="Ticket promedio" icon={<Receipt />} value={formatCLP(month.sales.average)} delta={avgDelta ?? undefined} deltaLabel={avgDelta != null ? vs : undefined} hint={`${month.sales.orders} pedidos`} href="/admin/reportes" />
        <StatTile
          label="Pedidos abiertos"
          icon={<ClipboardList />}
          value={data.openOrders.count}
          hint={`${data.openOrders.preparing} en preparación · ${data.openOrders.readyOrShipped} despachados o listos`}
          href="/admin/pedidos"
        />
        <StatTile
          label="Cotizaciones por revisar"
          icon={<FileText />}
          value={data.quotes.toReview.length}
          status={highPriority > 0 ? { tone: "warning", label: `${highPriority} ${highPriority === 1 ? "prioritaria" : "prioritarias"}` } : undefined}
          hint={`${data.quotes.waitingClient} esperan al cliente`}
          href="/admin/cotizaciones"
        />
        <StatTile
          label="Órdenes de trabajo activas"
          icon={<Factory />}
          value={data.production.active}
          status={lateCount > 0 ? { tone: "danger", label: `${lateCount} ${lateCount === 1 ? "atrasada" : "atrasadas"}` } : { tone: "success", label: "Sin atrasos" }}
          hint={data.production.dueSoon.length ? `${data.production.dueSoon.length} vencen en 3 días` : undefined}
          href="/admin/produccion"
        />
        <StatTile
          label="Stock bajo"
          icon={<PackageX />}
          value={data.stock.alerts.length}
          status={data.stock.out > 0 ? { tone: "danger", label: `${data.stock.out} ${data.stock.out === 1 ? "agotado" : "agotados"}` } : data.stock.alerts.length ? { tone: "warning", label: "Bajo el punto de reposición" } : { tone: "success", label: "Todo en orden" }}
          hint="telas y productos"
          href="/admin/inventario"
        />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Panel title="Ventas por semana" description="Últimas 8 semanas (lunes a domingo).">
          <WeeklySalesChart weeks={data.weekly} today={today} />
        </Panel>
        <Panel title={`Ventas por categoría · ${month.label}`} description="Del 1 del mes a hoy, por línea de pedido.">
          <CategorySalesBars rows={data.byCategory} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ActionList
          title="Cotizaciones por revisar"
          description="Prioritarias primero; luego las más antiguas."
          href="/admin/cotizaciones"
          empty="No hay cotizaciones esperando revisión."
          items={data.quotes.toReview.slice(0, 6).map((q) => ({
            id: q.id,
            href: `/admin/cotizaciones/${q.id}`,
            title: (
              <>
                <span className="font-mono text-[12px] text-ink-soft">{q.number}</span> {customerById(db, q.customerId)?.name ?? "Cliente"}
              </>
            ),
            meta: `${QUOTE_KIND_LABELS[q.kind]} · recibida ${ago(q.createdAt, today)}`,
            aside: (
              <span className="flex flex-col items-end gap-1">
                <StatusBadge map={QUOTE_STATUS} value={effectiveStatus(q, new Date(`${today}T12:00:00`))} />
                {q.priority === "alta" && (
                  <Badge tone="warning">
                    <AlertTriangle className="size-3" aria-hidden /> Alta
                  </Badge>
                )}
              </span>
            ),
          }))}
        />
        <ActionList
          title="Producción atrasada o por vencer"
          description="Órdenes de trabajo vencidas o que vencen en los próximos 3 días."
          href="/admin/produccion"
          empty="No hay órdenes atrasadas ni por vencer."
          items={[...data.production.late, ...data.production.dueSoon].slice(0, 6).map((w) => {
            const late = w.dueDate < today;
            return {
              id: w.id,
              href: `/admin/produccion/${w.id}`,
              title: (
                <>
                  <span className="font-mono text-[12px] text-ink-soft">{w.number}</span> {w.title}
                </>
              ),
              meta: `${stageLabel(db, w)} · entrega ${shortDay(w.dueDate)}`,
              aside: (
                <span className={late ? "inline-flex items-center gap-1 text-[12px] font-medium text-danger" : "text-[12px] text-ink-soft"}>
                  {late && <AlertTriangle className="size-3.5" aria-hidden />}
                  {dueText(w.dueDate, today)}
                </span>
              ),
            };
          })}
        />
        <ActionList
          title="Agenda de los próximos 7 días"
          description="Visitas, tomas de medidas, retiros, entregas e instalaciones."
          href="/admin/agenda"
          empty="No hay citas programadas esta semana."
          items={data.agenda.slice(0, 6).map((a) => ({
            id: a.id,
            href: "/admin/agenda",
            title: (
              <>
                <CalendarDays className="mr-1 inline size-3.5 text-ink-faint" aria-hidden />
                {a.date === today ? "Hoy" : shortDay(a.date)} · {a.slot}
              </>
            ),
            meta: `${a.title} · ${a.comuna}`,
            aside: <StatusBadge map={APPOINTMENT_KIND} value={a.kind} />,
          }))}
        />
        <ActionList
          title="Stock bajo"
          description="Agotados primero; luego los más cerca del mínimo."
          href="/admin/inventario"
          empty="Todo el inventario está sobre el punto de reposición."
          items={data.stock.alerts.slice(0, 6).map((s) => ({
            id: `${s.id}-${s.variantId}`,
            href: "/admin/inventario",
            title: (
              <>
                {s.name} <span className="text-ink-soft">· {s.variantName}</span>
              </>
            ),
            meta: `${s.kind === "fabric" ? "Tela" : "Producto"} · mínimo ${s.threshold} ${s.unit}`,
            aside: (
              <span className={s.severity === "agotado" ? "inline-flex items-center gap-1 text-[12px] font-medium text-danger" : "inline-flex items-center gap-1 text-[12px] font-medium text-warning"}>
                <AlertTriangle className="size-3.5" aria-hidden />
                {s.severity === "agotado" ? "Agotado" : `${Math.round(s.available * 10) / 10} ${s.unit}`}
              </span>
            ),
          }))}
        />
      </div>
    </div>
  );
}

function ActionList({ title, description, href, items, empty }: { title: string; description?: string; href: string; empty: string; items: Array<{ id: string; href: string; title: ReactNode; meta: string; aside?: ReactNode }> }) {
  return (
    <Panel
      title={title}
      description={description}
      flush
      actions={
        <Link href={href} className="inline-flex items-center gap-1 text-[12.5px] text-olive-deep underline-offset-4 hover:underline">
          Ver todo <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      {items.length === 0 ? (
        <p className="px-4 py-6 text-center text-[13px] text-ink-soft">{empty}</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((it) => (
            <li key={it.id}>
              <Link href={it.href} className="flex items-center gap-3 px-4 py-2 hover:bg-white focus-visible:bg-white">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-ink">{it.title}</span>
                  <span className="block truncate text-[12px] text-ink-soft">{it.meta}</span>
                </span>
                {it.aside && <span className="shrink-0">{it.aside}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
