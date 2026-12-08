"use client";

import Link from "next/link";
import { CalendarCheck2, CalendarClock, CalendarPlus, CalendarX2, UserRoundX } from "lucide-react";
import { useState } from "react";
import type { Appointment, AppointmentStatus } from "@/domain";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/feedback";
import { Input, Label, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { APPOINTMENT_KIND, APPOINTMENT_STATUS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { appointmentsBetween, assignAppointment, setAppointmentStatus } from "@/services/agenda";
import { AdminPage, KeyValueList, Panel, SelectFilter, StatTile, StatusBadge } from "@/features/admin/ui";
import { StaffSelect, staffName } from "../production/staff";
import { AppointmentDialog, SlotPicker, closedReason, submitReschedule } from "./appointment-form";
import { CalendarGrid, CalendarToolbar, calendarRange, type CalendarView } from "./calendar";
import { formatDay, shiftDay, shortDayLabel, useTodayIso, weekday, weekDays } from "./dates";

const KIND_BORDER: Record<Appointment["kind"], string> = {
  visita_tecnica: "border-info",
  toma_medidas: "border-olive",
  retiro: "border-warning",
  entrega: "border-success",
  instalacion: "border-terracotta",
};

/** Agenda semanal/mensual de visitas, medidas, retiros, entregas e instalaciones. */
export function AgendaView() {
  const today = useTodayIso();
  if (!today) return null;
  return <AgendaInner today={today} />;
}

function AgendaInner({ today }: { today: string }) {
  const db = useDb();
  const [view, setView] = useState<CalendarView>("week");
  const [anchor, setAnchor] = useState(today);
  const [kind, setKind] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [assignee, setAssignee] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState<string | null>(null);

  const { from, to } = calendarRange(view, anchor);
  const matches = (a: Appointment) => (!kind.length || kind.includes(a.kind)) && (!status.length || status.includes(a.status)) && (!assignee.length || (assignee[0] === "_none" ? !a.assigneeId : a.assigneeId === assignee[0]));
  const visible = appointmentsBetween(db, from, to).filter(matches);
  const week = weekDays(today);
  const thisWeek = appointmentsBetween(db, week[0]!, week[6]!).filter((a) => a.status !== "cancelada");
  const todays = thisWeek.filter((a) => a.date === today);
  const pending = db.appointments.filter((a) => a.status === "solicitada").sort((a, b) => a.date.localeCompare(b.date));
  const customerName = (id: string) => db.customers.find((c) => c.id === id)?.name ?? "Cliente";

  const renderDay = (day: string, compact: boolean) =>
    visible
      .filter((a) => a.date === day)
      .map((a) => (
        <button
          key={a.id}
          type="button"
          onClick={() => setSelected(a.id)}
          className={cn("block w-full cursor-pointer rounded-xs border-l-2 bg-surface px-1.5 py-1 text-left text-[12px] leading-tight shadow-[0_0_0_1px_var(--brand-line)] hover:bg-white", KIND_BORDER[a.kind], a.status === "cancelada" && "line-through opacity-60")}
        >
          <span className="font-medium tabular-nums">{a.slot.slice(0, 5)}</span> {compact ? customerName(a.customerId).split(" ")[0] : APPOINTMENT_KIND[a.kind].label}
          {compact && <span className="sr-only">: {APPOINTMENT_KIND[a.kind].label}, {customerName(a.customerId)}, {APPOINTMENT_STATUS[a.status].label}</span>}
          {!compact && (
            <>
              <span className="block truncate text-ink-soft">{customerName(a.customerId)} · {a.comuna}</span>
              <span className={cn("block text-[11px]", a.status === "solicitada" ? "text-warning" : "text-ink-faint")}>
                {APPOINTMENT_STATUS[a.status].label}
                {a.assigneeId ? ` · ${staffName(db, a.assigneeId).split(" ")[0]}` : ""}
              </span>
            </>
          )}
        </button>
      ));

  return (
    <AdminPage
      title="Agenda"
      breadcrumbs={[{ label: "Agenda" }]}
      description="Lunes a viernes 4 bloques de 2 horas; sábado 2 bloques; domingo cerrado. Capacidad demostrativa: 2 citas simultáneas por bloque."
      actions={
        <Button onClick={() => setCreating(today)}>
          <CalendarPlus aria-hidden /> Nueva cita
        </Button>
      }
    >
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Citas hoy" value={todays.length} icon={<CalendarCheck2 />} hint={shortDayLabel(today)} />
        <StatTile label="Esta semana" value={thisWeek.length} icon={<CalendarClock />} />
        <StatTile label="Solicitadas por agendar" value={pending.length} icon={<UserRoundX />} status={pending.length ? { tone: "warning", label: "Asignar responsable" } : undefined} />
        <StatTile label="Reprogramadas" value={db.appointments.filter((a) => a.status === "reprogramada").length} icon={<CalendarX2 />} />
      </div>

      <div className="space-y-3">
        <CalendarToolbar view={view} onView={setView} anchor={anchor} onAnchor={setAnchor} today={today} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SelectFilter label="Tipo" options={Object.entries(APPOINTMENT_KIND).map(([value, k]) => ({ value, label: k.label }))} value={kind} onChange={setKind} allLabel="Todos" />
          <SelectFilter label="Estado" options={Object.entries(APPOINTMENT_STATUS).map(([value, s]) => ({ value, label: s.label }))} value={status} onChange={setStatus} allLabel="Todos" />
          <SelectFilter label="Responsable" options={[{ value: "_none", label: "Sin asignar" }, ...db.staff.map((s) => ({ value: s.id, label: s.name }))]} value={assignee} onChange={setAssignee} allLabel="Todos" />
          <div role="group" className="ml-auto flex flex-wrap gap-3 text-[12px] text-ink-soft" aria-label="Leyenda de tipos">
            {Object.entries(APPOINTMENT_KIND).map(([k, v]) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className={cn("h-3 w-0.5 border-l-2", KIND_BORDER[k as Appointment["kind"]])} aria-hidden />
                {v.label}
              </span>
            ))}
          </div>
        </div>
        <CalendarGrid
          view={view}
          anchor={anchor}
          today={today}
          renderDay={renderDay}
          label="Calendario de citas"
          dayNote={(d) => closedReason(d) ?? (weekday(d) === 6 ? "Sábado: 2 bloques" : undefined)}
          canAct={(d) => !closedReason(d) && d >= today}
          onDayAction={setCreating}
          dayActionLabel={(d) => `Nueva cita el ${shortDayLabel(d)}`}
        />
        {!visible.length && <p className="text-sm text-ink-soft">No hay citas en este período con los filtros elegidos.</p>}
      </div>

      {pending.length > 0 && (
        <Panel title="Solicitudes por agendar" className="mt-6" description="Citas pedidas por clientes o creadas sin responsable." flush>
          <ul className="divide-y divide-line">
            {pending.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span>
                  <span className="font-medium">{APPOINTMENT_KIND[a.kind].label}</span> · {customerName(a.customerId)} · {formatDay(a.date)}, {a.slot}
                </span>
                <Button size="sm" variant="secondary" onClick={() => setSelected(a.id)}>
                  Gestionar
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <AppointmentSheet id={selected} onClose={() => setSelected(null)} today={today} />
      <AppointmentDialog open={!!creating} onOpenChange={(o) => !o && setCreating(null)} initial={{ date: creating && !closedReason(creating) ? creating : shiftDay(creating ?? today, 1) }} today={today} />
    </AdminPage>
  );
}

function AppointmentSheet({ id, onClose, today }: { id: string | null; onClose: () => void; today: string }) {
  const db = useDb();
  const a = id ? db.appointments.find((x) => x.id === id) : undefined;
  return (
    <Sheet open={!!a} onOpenChange={(o) => !o && onClose()} title={a ? a.title : "Cita"} description="Detalle de la cita" className="sm:w-[30rem]">
      {a && <AppointmentDetail key={a.id} appointment={a} today={today} />}
    </Sheet>
  );
}

function AppointmentDetail({ appointment: a, today }: { appointment: Appointment; today: string }) {
  const db = useDb();
  const customer = db.customers.find((c) => c.id === a.customerId);
  const quote = a.quoteId ? db.quotes.find((q) => q.id === a.quoteId) : undefined;
  const wo = a.workOrderId ? db.workOrders.find((w) => w.id === a.workOrderId) : undefined;
  const order = a.orderId ? db.orders.find((o) => o.id === a.orderId) : undefined;
  const [nextStatus, setNextStatus] = useState<AppointmentStatus>(a.status);
  const [statusNote, setStatusNote] = useState("");
  const [date, setDate] = useState(a.date >= today ? a.date : "");
  const [slot, setSlot] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const link = "underline decoration-line-strong underline-offset-4 hover:decoration-ink";

  return (
    <div className="space-y-6 px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge map={APPOINTMENT_KIND} value={a.kind} dot={false} />
        <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
      </div>
      <KeyValueList
        columns={1}
        items={[
          { label: "Fecha y bloque", value: `${formatDay(a.date)} · ${a.slot}` },
          { label: "Cliente", value: customer ? <Link className={link} href={`/admin/clientes/${customer.id}`}>{customer.name}</Link> : "—" },
          { label: "Teléfono", value: customer?.phone },
          { label: "Dirección", value: [a.address, a.comuna].filter(Boolean).join(", ") },
          { label: "Cotización", value: quote ? <Link className={link} href={`/admin/cotizaciones/${quote.id}`}>{quote.number}</Link> : undefined },
          { label: "Orden de trabajo", value: wo ? <Link className={link} href={`/admin/produccion/${wo.id}`}>{wo.number} · {wo.title}</Link> : undefined },
          { label: "Pedido", value: order ? <Link className={link} href={`/admin/pedidos/${order.id}`}>{order.number}</Link> : undefined },
          { label: "Notas", value: a.notes },
        ]}
      />

      <div>
        <Label htmlFor="apt-assign">Responsable</Label>
        <StaffSelect
          id="apt-assign"
          value={a.assigneeId}
          roles={["logistica", "produccion"]}
          onChange={(v) => {
            assignAppointment(a.id, v);
            toast({ title: v ? `Asignada a ${staffName(db, v)}` : "Cita sin responsable" });
          }}
        />
      </div>

      <form
        className="space-y-2 border-t border-line pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (nextStatus === a.status) return;
          setAppointmentStatus(a.id, nextStatus, statusNote.trim() || undefined);
          setStatusNote("");
          toast({ title: `Cita ${APPOINTMENT_STATUS[nextStatus].label.toLowerCase()}` });
        }}
      >
        <Label htmlFor="apt-status">Estado</Label>
        <Select id="apt-status" value={nextStatus} onChange={(e) => setNextStatus(e.target.value as AppointmentStatus)}>
          {Object.entries(APPOINTMENT_STATUS).map(([k, s]) => (
            <option key={k} value={k}>
              {s.label}
            </option>
          ))}
        </Select>
        <Input aria-label="Nota del cambio de estado" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} placeholder="Nota (opcional)" />
        <Button type="submit" size="sm" variant="secondary" disabled={nextStatus === a.status}>
          Actualizar estado
        </Button>
      </form>

      {a.status !== "cancelada" && a.status !== "realizada" && (
        <form
          className="space-y-3 border-t border-line pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            const r = submitReschedule(a.id, date, slot, note);
            if (!r.ok) return setError(r.error);
            setError(undefined);
            setSlot("");
            setNote("");
            toast({ title: "Cita reprogramada", description: `${shortDayLabel(date)}, ${slot}` });
          }}
        >
          <h3 className="font-sans text-[13.5px] font-semibold">Reagendar</h3>
          <div>
            <Label htmlFor="apt-date">Nueva fecha</Label>
            <Input id="apt-date" type="date" min={today} value={date} onChange={(e) => { setDate(e.target.value); setSlot(""); }} />
          </div>
          <SlotPicker date={date} value={slot} onChange={setSlot} ignoreId={a.id} />
          <Input aria-label="Motivo del cambio" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Motivo (opcional): cliente pidió otro día…" />
          {error && <Notice tone="warning">{error}</Notice>}
          <Button type="submit" size="sm" disabled={!date || !slot}>
            Reagendar cita
          </Button>
        </form>
      )}

      <section className="border-t border-line pt-4">
        <h3 className="mb-2 font-sans text-[13.5px] font-semibold">Historial</h3>
        <ol className="space-y-1.5 text-[13px]">
          {[...a.history].reverse().map((h, i) => (
            <li key={`${h.at}-${i}`}>
              <span className="text-ink-soft">{formatDateTime(h.at)}</span> · {h.note}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
