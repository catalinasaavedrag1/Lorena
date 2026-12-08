"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, CalendarClock, Factory, ListChecks } from "lucide-react";
import { useMemo, useState } from "react";
import type { WorkKind, WorkOrder } from "@/domain";
import { Segmented } from "@/components/ui/choice";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Checkbox } from "@/components/ui/choice";
import { WORK_KIND_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { isFinished, stageLabel, tasksBetween, workProgress } from "@/services/production";
import { AdminPage, DataTable, type DataColumn, type DataFilter, SelectFilter, StatTile } from "@/features/admin/ui";
import { CalendarGrid, CalendarToolbar, calendarRange, type CalendarView } from "../agenda/calendar";
import { shiftDay, useTodayIso } from "../agenda/dates";
import { ProductionKanban } from "./kanban";
import { staffName } from "./staff";
import { customerName, isLateOn } from "./work-helpers";

type View = "kanban" | "lista" | "calendario";
const VIEWS: View[] = ["kanban", "lista", "calendario"];
const KINDS: WorkKind[] = ["tapiceria", "confeccion", "instalacion"];

/** Producción: tablero kanban, lista filtrable y calendario de entregas y tareas. */
export function ProductionBoard() {
  const db = useDb();
  const today = useTodayIso();
  const router = useRouter();
  const params = useSearchParams();
  const view = (VIEWS.includes(params.get("vista") as View) ? params.get("vista") : "kanban") as View;
  const kind = (KINDS.includes(params.get("tipo") as WorkKind) ? params.get("tipo") : "tapiceria") as WorkKind;
  const [assignee, setAssignee] = useState<string | undefined>();
  const [lateOnly, setLateOnly] = useState(false);

  const setParam = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/admin/produccion${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const active = db.workOrders.filter((w) => !isFinished(db, w));
  const late = active.filter((w) => isLateOn(db, w, today));
  const weekEnd = today ? shiftDay(today, 7) : null;
  const dueSoon = today && weekEnd ? active.filter((w) => w.dueDate >= today && w.dueDate <= weekEnd) : [];
  const tasksToday = today ? tasksBetween(db, today, today).filter((t) => !t.task.done) : [];

  return (
    <AdminPage
      title="Producción"
      breadcrumbs={[{ label: "Producción" }]}
      description="Órdenes de trabajo de tapicería, confección e instalación, cada una con su propio flujo de etapas. Al mover una orden se sincroniza el estado del pedido vinculado."
      actions={
        <Segmented
          label="Vista"
          value={view}
          onChange={(v) => setParam("vista", v === "kanban" ? undefined : v)}
          options={[
            { value: "kanban", label: "Kanban" },
            { value: "lista", label: "Lista" },
            { value: "calendario", label: "Calendario" },
          ]}
        />
      }
    >
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Órdenes activas" value={active.length} icon={<Factory />} hint={`${db.workOrders.length - active.length} terminadas`} />
        <StatTile label="Atrasadas" value={late.length} icon={<AlertTriangle />} status={late.length ? { tone: "danger", label: "Requieren atención" } : { tone: "success", label: "Al día" }} />
        <StatTile label="Entregas próximos 7 días" value={dueSoon.length} icon={<CalendarClock />} />
        <StatTile label="Tareas pendientes hoy" value={tasksToday.length} icon={<ListChecks />} />
      </div>

      {view !== "lista" && (
        <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <SelectFilter
            label="Responsable"
            allLabel="Todos"
            options={[{ value: "_none", label: "Sin asignar" }, ...db.staff.filter((s) => s.role === "produccion" || s.role === "logistica").map((s) => ({ value: s.id, label: s.name }))]}
            value={assignee ? [assignee] : []}
            onChange={(v) => setAssignee(v[0])}
          />
          <Checkbox checked={lateOnly} onCheckedChange={setLateOnly} label="Solo atrasadas" />
        </div>
      )}

      {view === "kanban" && <ProductionKanban kind={kind} onKind={(k) => setParam("tipo", k === "tapiceria" ? undefined : k)} today={today} assignee={assignee} lateOnly={lateOnly} />}
      {view === "lista" && <WorkOrderList today={today} />}
      {view === "calendario" && today && <ProductionCalendar today={today} assignee={assignee} lateOnly={lateOnly} />}
    </AdminPage>
  );
}

interface ListRow {
  wo: WorkOrder;
  customer: string;
  stage: string;
  progress: number;
  late: boolean;
  finished: boolean;
}

function WorkOrderList({ today }: { today: string | null }) {
  const db = useDb();
  const rows = useMemo<ListRow[]>(
    () => db.workOrders.map((wo) => ({ wo, customer: customerName(db, wo), stage: stageLabel(db, wo), progress: workProgress(db, wo), late: isLateOn(db, wo, today), finished: isFinished(db, wo) })),
    [db, today],
  );
  const columns: DataColumn<ListRow>[] = [
    { id: "numero", header: "OT", primary: true, className: "whitespace-nowrap", cell: (r) => r.wo.number, sortValue: (r) => r.wo.number },
    { id: "trabajo", header: "Trabajo", cell: (r) => <span className="block max-w-64 truncate">{r.wo.title}</span>, sortValue: (r) => r.wo.title },
    { id: "cliente", header: "Cliente", cell: (r) => r.customer, sortValue: (r) => r.customer },
    { id: "tipo", header: "Tipo", cell: (r) => WORK_KIND_LABELS[r.wo.kind], sortValue: (r) => r.wo.kind },
    {
      id: "etapa",
      header: "Etapa",
      cell: (r) => (
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="h-1.5 w-14 overflow-hidden rounded-full bg-linen" aria-hidden>
            <span className="block h-full bg-olive-deep" style={{ width: `${Math.round(r.progress * 100)}%` }} />
          </span>
          {r.stage}
        </span>
      ),
      sortValue: (r) => r.progress,
    },
    { id: "responsable", header: "Responsable", className: "whitespace-nowrap", cell: (r) => staffName(db, r.wo.assigneeId), sortValue: (r) => (r.wo.assigneeId ? staffName(db, r.wo.assigneeId) : null), hideOnMobile: true },
    {
      id: "entrega",
      header: "Entrega",
      cell: (r) => (
        <span className={cn("whitespace-nowrap", r.late && "font-medium text-danger")}>
          {formatDate(r.wo.dueDate)}
          {r.late && " · atrasada"}
        </span>
      ),
      sortValue: (r) => r.wo.dueDate,
    },
    { id: "prioridad", header: "Prioridad", cell: (r) => (r.wo.priority === "alta" ? <Badge tone="danger">Alta</Badge> : <span className="text-ink-soft">Normal</span>), sortValue: (r) => (r.wo.priority === "alta" ? 0 : 1), hideOnMobile: true },
  ];
  const filters: DataFilter<ListRow>[] = [
    { id: "tipo", label: "Tipo", kind: "chips", options: KINDS.map((k) => ({ value: k, label: WORK_KIND_LABELS[k] })), predicate: (r, v) => r.wo.kind === v },
    { id: "estado", label: "Estado", options: [{ value: "activa", label: "En curso" }, { value: "atrasada", label: "Atrasadas" }, { value: "terminada", label: "Terminadas" }], predicate: (r, v) => (v === "atrasada" ? r.late : v === "terminada" ? r.finished : !r.finished) },
    { id: "responsable", label: "Responsable", options: [{ value: "_none", label: "Sin asignar" }, ...db.staff.map((s) => ({ value: s.id, label: s.name }))], predicate: (r, v) => (v === "_none" ? !r.wo.assigneeId : r.wo.assigneeId === v) },
    { id: "prioridad", label: "Prioridad", options: [{ value: "alta", label: "Alta" }, { value: "normal", label: "Normal" }], predicate: (r, v) => r.wo.priority === v },
  ];
  return (
    <DataTable
      label="Órdenes de trabajo"
      rows={rows}
      columns={columns}
      getRowId={(r) => r.wo.id}
      rowHref={(r) => `/admin/produccion/${r.wo.id}`}
      search={{ placeholder: "OT, trabajo o cliente", text: (r) => `${r.wo.number} ${r.wo.title} ${r.customer} ${r.wo.subject}` }}
      filters={filters}
      initialFilters={{ estado: ["activa"] }}
      initialSort={{ id: "entrega", dir: "asc" }}
      rowClassName={(r) => (r.late ? "bg-[color-mix(in_oklab,var(--brand-danger)_5%,transparent)]" : undefined)}
      empty={<EmptyState icon={<Factory />} title="Sin órdenes de trabajo" description="Se crean al pagar el abono de una cotización aprobada o al comprar una confección a medida." />}
    />
  );
}

function ProductionCalendar({ today, assignee, lateOnly }: { today: string; assignee?: string; lateOnly: boolean }) {
  const db = useDb();
  const [view, setView] = useState<CalendarView>("week");
  const [anchor, setAnchor] = useState(today);
  const { from, to } = calendarRange(view, anchor);
  const matches = (w: WorkOrder) => (!assignee || (assignee === "_none" ? !w.assigneeId : w.assigneeId === assignee)) && (!lateOnly || isLateOn(db, w, today));
  const deliveries = db.workOrders.filter((w) => w.dueDate >= from && w.dueDate <= to && matches(w));
  const tasks = tasksBetween(db, from, to).filter(({ task, workOrder }) => (!assignee || task.assigneeId === assignee || workOrder.assigneeId === assignee) && (!lateOnly || isLateOn(db, workOrder, today)));

  const renderDay = (day: string, compact: boolean) => [
    ...deliveries
      .filter((w) => w.dueDate === day)
      .map((w) => {
        const late = isLateOn(db, w, today);
        const done = isFinished(db, w);
        return (
          <Link
            key={`d-${w.id}`}
            href={`/admin/produccion/${w.id}`}
            className={cn("block rounded-xs border-l-2 px-1.5 py-1 text-[12px] leading-tight hover:bg-linen", late ? "border-danger bg-[color-mix(in_oklab,var(--brand-danger)_8%,white)]" : done ? "border-success bg-surface" : "border-terracotta bg-terracotta-soft/40")}
          >
            <span className="font-medium">Entrega {w.number}</span>
            {!compact && <span className="block truncate text-ink-soft">{w.title}</span>}
            {late && !compact && <span className="block text-danger">Atrasada</span>}
          </Link>
        );
      }),
    ...tasks
      .filter(({ task }) => task.date === day)
      .map(({ task, workOrder }) => (
        <Link key={`t-${task.id}`} href={`/admin/produccion/${workOrder.id}`} className={cn("block rounded-xs border-l-2 border-olive bg-olive-soft/40 px-1.5 py-1 text-[12px] leading-tight hover:bg-linen", task.done && "opacity-60")}>
          <span className={cn("font-medium", task.done && "line-through")}>{task.title}</span>
          {!compact && (
            <span className="block truncate text-ink-soft">
              {workOrder.number} · {task.hours} h · {staffName(db, task.assigneeId ?? workOrder.assigneeId)}
            </span>
          )}
        </Link>
      )),
  ];

  return (
    <div className="space-y-3">
      <CalendarToolbar view={view} onView={setView} anchor={anchor} onAnchor={setAnchor} today={today} />
      <p className="flex flex-wrap gap-3 text-[12px] text-ink-soft">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-terracotta" aria-hidden /> Entrega comprometida</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-danger" aria-hidden /> Entrega atrasada</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-olive" aria-hidden /> Tarea de taller</span>
      </p>
      <CalendarGrid view={view} anchor={anchor} today={today} renderDay={renderDay} label="Calendario de producción" />
      {!deliveries.length && !tasks.length && <p className="text-sm text-ink-soft">Sin entregas ni tareas en este período.</p>}
    </div>
  );
}
