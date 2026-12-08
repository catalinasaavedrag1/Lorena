"use client";

import { FileDown, Percent, Receipt, ShoppingBag, Wallet } from "lucide-react";
import { useState } from "react";
import type { WorkKind } from "@/domain";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/feedback";
import { WORK_KIND_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { formatCLP } from "@/lib/format";
import {
  type Granularity,
  type ReportRange,
  ordersCsv,
  productionByKind,
  quoteFunnel,
  salesByCategory,
  salesByPeriod,
  salesSummary,
  stageTimes,
  toCsv,
  topFabrics,
  topProducts,
} from "@/services/admin/reports";
import { AdminPage, StatTile } from "@/features/admin/ui";
import { shiftDay, useTodayIso } from "../agenda/dates";
import { BarList, ChartCard, ColumnChart, DataTableView, compactCLP, downloadCsv } from "./charts";

const PERIODS = [
  { value: "30", label: "Últimos 30 días" },
  { value: "90", label: "Últimos 90 días" },
  { value: "180", label: "Últimos 6 meses" },
  { value: "365", label: "Últimos 12 meses" },
] as const;

const pct = (n: number | null) => (n == null ? "—" : `${Math.round(n * 100)} %`);
const days = (n: number | null) => (n == null ? "—" : `${String(n).replace(".", ",")} d`);
const meters = (n: number) => `${String(n).replace(".", ",")} m`;

/** Reportes operativos: ventas, embudo de cotizaciones, producción y rankings. */
export function ReportsView() {
  const today = useTodayIso();
  return (
    <AdminPage
      title="Reportes"
      breadcrumbs={[{ label: "Reportes" }]}
      description="Indicadores calculados en el navegador sobre los datos demostrativos. Montos en CLP con IVA; pedidos cancelados excluidos."
    >
      {today ? <Reports today={today} /> : <PageSkeleton rows={4} />}
    </AdminPage>
  );
}

function Reports({ today }: { today: string }) {
  const db = useDb();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["value"]>("90");
  const [grouping, setGrouping] = useState<Granularity | "auto">("auto");
  const n = Number(period);
  const range: ReportRange = { from: shiftDay(today, -(n - 1)), to: today };
  const previous: ReportRange = { from: shiftDay(today, -(2 * n - 1)), to: shiftDay(today, -n) };
  const granularity: Granularity = grouping === "auto" ? (n <= 90 ? "week" : "month") : grouping;
  const periodLabel = PERIODS.find((p) => p.value === period)!.label.toLowerCase();

  const summary = salesSummary(db, range);
  const prev = salesSummary(db, previous);
  const byPeriod = salesByPeriod(db, range, granularity);
  const byCategory = salesByCategory(db, range);
  const funnel = quoteFunnel(db, range);
  const production = productionByKind(db, range, today);
  const products = topProducts(db, range);
  const fabrics = topFabrics(db, range);
  const approvalRate = funnel.stages[2]!.rate;
  const delta = (a: number, b: number) => (b ? (a - b) / b : undefined);
  const file = (name: string) => `${name}-${range.from}-a-${range.to}.csv`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3" role="group" aria-label="Filtros del reporte">
        <label className="text-[12.5px] text-ink-soft">
          <span className="mb-1 block">Período</span>
          <select value={period} onChange={(e) => setPeriod(e.target.value as typeof period)} className="h-9 rounded-sm border border-line-strong bg-white px-2.5 text-sm text-ink">
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[12.5px] text-ink-soft">
          <span className="mb-1 block">Agrupar ventas por</span>
          <select value={grouping} onChange={(e) => setGrouping(e.target.value as typeof grouping)} className="h-9 rounded-sm border border-line-strong bg-white px-2.5 text-sm text-ink">
            <option value="auto">Automático ({n <= 90 ? "semana" : "mes"})</option>
            <option value="week">Semana</option>
            <option value="month">Mes</option>
          </select>
        </label>
        <p className="pb-2 text-[12.5px] text-ink-soft">
          Del {range.from.split("-").reverse().join("-")} al {range.to.split("-").reverse().join("-")}
        </p>
        <Button className="ml-auto" size="sm" variant="secondary" onClick={() => downloadCsv(file("pedidos"), ordersCsv(db, range))}>
          <FileDown aria-hidden /> Exportar pedidos (CSV)
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Ventas" value={formatCLP(summary.total)} icon={<ShoppingBag />} delta={delta(summary.total, prev.total)} deltaLabel={delta(summary.total, prev.total) != null ? "vs período anterior" : "Sin período anterior comparable"} />
        <StatTile label="Pedidos" value={summary.orders} icon={<Receipt />} delta={delta(summary.orders, prev.orders)} deltaLabel={delta(summary.orders, prev.orders) != null ? "vs período anterior" : undefined} />
        <StatTile label="Ticket promedio" value={formatCLP(summary.average)} icon={<Wallet />} hint={`Saldos por cobrar ${formatCLP(summary.pending)}`} />
        <StatTile label="Aprobación de cotizaciones" value={pct(approvalRate)} icon={<Percent />} hint={`${funnel.stages[2]!.count} de ${funnel.stages[0]!.count} recibidas`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard
          id="ventas-periodo"
          title={`Ventas por ${granularity === "week" ? "semana" : "mes"}`}
          description={`Total con IVA de pedidos creados, ${periodLabel}.`}
          onCsv={() => downloadCsv(file("ventas-por-periodo"), toCsv(["Período", "Desde", "Hasta", "Pedidos", "Ventas (CLP)"], byPeriod.map((b) => [b.label, b.start, b.end, b.orders, b.total])))}
          table={<DataTableView caption="Ventas por período" header={["Período", "Pedidos", "Ventas"]} align={["left", "right", "right"]} rows={byPeriod.map((b) => [b.label, b.orders, formatCLP(b.total)])} />}
        >
          <ColumnChart data={byPeriod.map((b) => ({ key: b.key, label: b.label, value: b.total, detail: `${b.orders} ${b.orders === 1 ? "pedido" : "pedidos"}` }))} label="Ventas por período" format={compactCLP} height={300} />
        </ChartCard>

        <ChartCard
          id="ventas-categoria"
          title="Ventas por categoría"
          description="Suma de líneas de pedido. Los proyectos cotizados se cuentan por el total aprobado."
          onCsv={() => downloadCsv(file("ventas-por-categoria"), toCsv(["Categoría", "Líneas", "Ventas (CLP)", "Participación"], byCategory.map((c) => [c.category, c.lines, c.total, Math.round(c.share * 1000) / 10])))}
          table={<DataTableView caption="Ventas por categoría" header={["Categoría", "Líneas", "Ventas", "Participación"]} align={["left", "right", "right", "right"]} rows={byCategory.map((c) => [c.category, c.lines, formatCLP(c.total), pct(c.share)])} />}
        >
          <BarList label="Ventas por categoría" format={compactCLP} data={foldTail(byCategory, 7).map((c) => ({ key: c.category, name: c.category, label: c.category, value: c.total, sub: `${pct(c.share)} del total · ${c.lines} ${c.lines === 1 ? "línea" : "líneas"}` }))} />
          {byCategory.length > 7 && <p className="mt-3 text-[12px] text-ink-soft">«Otras» agrupa {byCategory.length - 7} categorías menores; el detalle está en la tabla y el CSV.</p>}
        </ChartCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard
          id="embudo"
          title="Embudo de cotizaciones"
          description={`Solicitudes creadas ${periodLabel} (sin borradores internos).`}
          onCsv={() => downloadCsv(file("embudo-cotizaciones"), toCsv(["Etapa", "Cotizaciones", "% de recibidas", "% de la etapa anterior"], funnel.stages.map((s) => [s.label, s.count, Math.round(s.rate * 100), Math.round(s.stepRate * 100)])))}
          table={
            <DataTableView
              caption="Embudo de cotizaciones"
              header={["Etapa", "Cotizaciones", "% de recibidas", "% de la etapa anterior"]}
              align={["left", "right", "right", "right"]}
              rows={funnel.stages.map((s) => [s.label, s.count, pct(s.rate), s.id === "recibidas" ? "—" : pct(s.stepRate)])}
            />
          }
        >
          <BarList
            label="Embudo de cotizaciones"
            format={(v) => String(v)}
            data={funnel.stages.map((s) => ({ key: s.id, name: s.label, label: s.label, value: s.count, sub: s.id === "recibidas" ? "Base del embudo" : `${pct(s.rate)} de las recibidas` }))}
          />
          <p className="mt-4 border-t border-line pt-3 text-[12.5px] text-ink-soft">
            Abiertas {funnel.open} · rechazadas {funnel.rejected} · vencidas {funnel.expired} · canceladas {funnel.cancelled}
          </p>
        </ChartCard>

        <ChartCard
          id="produccion"
          title="Tiempos de producción por tipo"
          description={`Órdenes de trabajo creadas ${periodLabel}. Días corridos.`}
          onCsv={() =>
            downloadCsv(
              file("produccion-por-tipo"),
              toCsv(
                ["Tipo", "Terminadas", "Días promedio (terminadas)", "% a tiempo", "En curso", "Antigüedad promedio (días)", "Atrasadas"],
                production.map((p) => [p.label, p.finished, p.avgLeadDays, p.onTimeRate == null ? null : Math.round(p.onTimeRate * 100), p.active, p.avgActiveAgeDays, p.late]),
              ),
            )
          }
          table={<ProductionTable rows={production} />}
        >
          <ProductionTable rows={production} />
          <p className="mt-3 text-[12px] text-ink-soft">Con pocas órdenes terminadas los promedios son referenciales. El detalle por etapa está abajo.</p>
        </ChartCard>
      </div>

      <StageTimesSection range={range} periodLabel={periodLabel} file={file} />

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard
          id="top-productos"
          title="Productos más vendidos"
          description="Por monto vendido; incluye confecciones a medida."
          onCsv={() => downloadCsv(file("top-productos"), toCsv(["Producto", "Tipo", "Unidades", "Ventas (CLP)"], products.map((p) => [p.name, p.kind === "a_medida" ? "A medida" : "Estándar", p.units, p.total])))}
          table={<DataTableView caption="Productos más vendidos" header={["Producto", "Unidades", "Ventas"]} align={["left", "right", "right"]} rows={products.map((p) => [p.name, p.units, formatCLP(p.total)])} />}
        >
          <BarList label="Productos más vendidos" format={compactCLP} data={products.map((p) => ({ key: p.id, name: p.name, label: p.name, value: p.total, sub: `${p.units} ${p.units === 1 ? "unidad" : "unidades"}` }))} />
        </ChartCard>

        <ChartCard
          id="top-telas"
          title="Telas con más metros"
          description="Metros vendidos por metro + metros asignados a órdenes de trabajo."
          onCsv={() => downloadCsv(file("top-telas"), toCsv(["Tela", "Metros vendidos", "Metros en OT", "Metros totales", "Venta por metro (CLP)"], fabrics.map((f) => [f.name, f.soldMeters, f.workMeters, f.totalMeters, f.revenue])))}
          table={
            <DataTableView
              caption="Telas con más metros"
              header={["Tela", "Vendidos", "En OT", "Total"]}
              align={["left", "right", "right", "right"]}
              rows={fabrics.map((f) => [f.name, meters(f.soldMeters), meters(f.workMeters), meters(f.totalMeters)])}
            />
          }
        >
          <BarList label="Telas con más metros" format={meters} data={fabrics.map((f) => ({ key: f.id, name: f.name, label: f.name, value: f.totalMeters, sub: `${meters(f.soldMeters)} vendidos · ${meters(f.workMeters)} en OT` }))} />
        </ChartCard>
      </div>
    </div>
  );
}

/** Deja las `keep` categorías mayores y agrupa el resto en «Otras». */
function foldTail(rows: ReturnType<typeof salesByCategory>, keep: number) {
  if (rows.length <= keep + 1) return rows;
  const tail = rows.slice(keep);
  return [
    ...rows.slice(0, keep),
    { category: `Otras (${tail.length})`, total: tail.reduce((s, r) => s + r.total, 0), lines: tail.reduce((s, r) => s + r.lines, 0), share: tail.reduce((s, r) => s + r.share, 0) },
  ];
}

function ProductionTable({ rows }: { rows: ReturnType<typeof productionByKind> }) {
  return (
    <DataTableView
      caption="Tiempos de producción por tipo"
      header={["Tipo", "Terminadas", "Promedio", "A tiempo", "En curso", "Antigüedad", "Atrasadas"]}
      align={["left", "right", "right", "right", "right", "right", "right"]}
      rows={rows.map((p) => [p.label, p.finished, days(p.avgLeadDays), pct(p.onTimeRate), p.active, days(p.avgActiveAgeDays), p.late ? <span className="font-medium text-danger">{p.late}</span> : 0])}
    />
  );
}

function StageTimesSection({ range, periodLabel, file }: { range: ReportRange; periodLabel: string; file: (n: string) => string }) {
  const db = useDb();
  const kinds = Object.keys(WORK_KIND_LABELS) as WorkKind[];
  const data = kinds.map((k) => ({ kind: k, rows: stageTimes(db, range, k) }));
  const max = Math.max(0, ...data.flatMap((d) => d.rows.map((r) => r.avgDays ?? 0)));
  return (
    <ChartCard
      id="etapas"
      title="Días promedio por etapa"
      description={`Según el historial de cada orden de trabajo creada ${periodLabel}. Misma escala en los tres tipos.`}
      onCsv={() => downloadCsv(file("dias-por-etapa"), toCsv(["Tipo", "Etapa", "Días promedio", "Pasos medidos"], data.flatMap((d) => d.rows.map((r) => [WORK_KIND_LABELS[d.kind], r.label, r.avgDays, r.samples]))))}
      table={
        <DataTableView
          caption="Días promedio por etapa"
          header={["Tipo", "Etapa", "Días promedio", "Pasos medidos"]}
          align={["left", "left", "right", "right"]}
          rows={data.flatMap((d) => d.rows.map((r) => [WORK_KIND_LABELS[d.kind], r.label, days(r.avgDays), r.samples]))}
        />
      }
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {data.map((d) => (
          <div key={d.kind} className="min-w-0">
            <h3 className="mb-2 font-sans text-[13px] font-semibold">{WORK_KIND_LABELS[d.kind]}</h3>
            <BarList
              label={`Días promedio por etapa · ${WORK_KIND_LABELS[d.kind]}`}
              max={max}
              stacked
              format={days}
              data={d.rows.filter((r) => r.samples > 0).map((r) => ({ key: r.stage, name: r.label, label: r.label, value: r.avgDays ?? 0, sub: `${r.samples} ${r.samples === 1 ? "paso medido" : "pasos medidos"}` }))}
            />
          </div>
        ))}
      </div>
    </ChartCard>
  );
}
