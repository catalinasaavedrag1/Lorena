"use client";

import { useState } from "react";
import type { Appointment, AppointmentKind } from "@/domain";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/feedback";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { APPOINTMENT_KIND, TIME_SLOTS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { appointmentsOn, createAppointment, freeSlots, rescheduleAppointment } from "@/services/agenda";
import { getDb } from "@/store/db-store";
import { StaffSelect } from "../production/staff";
import { shortDayLabel, weekday } from "./dates";

export const SLOT_CAPACITY = 2;

/** Explica por qué un día no admite citas (o undefined si las admite). */
export function closedReason(day: string) {
  return weekday(day) === 0 ? "Domingo: cerrado" : undefined;
}

/** Selector de bloque horario respetando capacidad (2 citas por bloque) y horario (sábado 2 bloques, domingo cerrado). */
export function SlotPicker({ date, value, onChange, ignoreId, error }: { date: string; value: string; onChange: (slot: string) => void; ignoreId?: string; error?: string }) {
  const db = useDb();
  const taken = date ? appointmentsOn(db, date) : [];
  const sat = date && weekday(date) === 6;
  const closed = date ? closedReason(date) : undefined;
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium">Bloque horario</legend>
      {!date ? (
        <p className="text-[13px] text-ink-soft">Elige primero una fecha.</p>
      ) : closed ? (
        <p className="text-[13px] text-warning">{closed}. Elige otro día.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Bloque horario">
          {TIME_SLOTS.map((slot) => {
            const outside = sat && !TIME_SLOTS.slice(0, 2).includes(slot);
            const used = taken.filter((a) => a.slot === slot && a.id !== ignoreId).length;
            const available = !outside && used < SLOT_CAPACITY;
            const selected = value === slot;
            return (
              <button
                key={slot}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!available}
                onClick={() => onChange(slot)}
                className={cn(
                  "cursor-pointer rounded-sm border px-3 py-2 text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  selected ? "border-olive-deep bg-olive-soft/50 ring-1 ring-olive-deep" : "border-line-strong bg-white hover:border-ink",
                )}
              >
                <span className="block font-medium">{slot}</span>
                <span className="block text-[12px] text-ink-soft">{outside ? "Fuera de horario (sábado)" : `${Math.max(0, SLOT_CAPACITY - used)} de ${SLOT_CAPACITY} cupos libres`}</span>
              </button>
            );
          })}
        </div>
      )}
      {error && (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export interface AppointmentDraft {
  kind: AppointmentKind;
  customerId: string;
  title: string;
  date: string;
  slot: string;
  assigneeId?: string;
  address: string;
  comuna: string;
  notes: string;
  quoteId?: string;
  workOrderId?: string;
  orderId?: string;
}

/** Valida y crea una cita (exportado para pruebas). */
export function submitAppointment(draft: AppointmentDraft): { ok: true; appointment: Appointment } | { ok: false; errors: Partial<Record<keyof AppointmentDraft, string>> } {
  const errors: Partial<Record<keyof AppointmentDraft, string>> = {};
  if (!draft.customerId) errors.customerId = "Elige el cliente.";
  if (draft.title.trim().length < 3) errors.title = "Escribe un título breve.";
  if (!draft.date) errors.date = "Elige una fecha.";
  else if (closedReason(draft.date)) errors.date = "El taller no agenda citas los domingos.";
  if (!draft.slot) errors.slot = "Elige un bloque horario.";
  if (draft.date && draft.slot && !errors.date) {
    const allowed: readonly string[] = weekday(draft.date) === 6 ? TIME_SLOTS.slice(0, 2) : TIME_SLOTS;
    if (!allowed.includes(draft.slot)) errors.slot = "Ese bloque está fuera del horario de atención.";
    else if (!(freeSlots(getDb(), draft.date, SLOT_CAPACITY) as readonly string[]).includes(draft.slot)) errors.slot = "Ese bloque ya no tiene cupos (máximo 2 citas simultáneas).";
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  const appointment = createAppointment({ ...draft, title: draft.title.trim(), notes: draft.notes.trim() });
  return { ok: true, appointment };
}

/** Reagenda validando capacidad (exportado para pruebas). */
export function submitReschedule(id: string, date: string, slot: string, note: string): { ok: true } | { ok: false; error: string } {
  const db = getDb();
  const current = db.appointments.find((a) => a.id === id);
  if (!current) return { ok: false, error: "Cita no encontrada." };
  if (!date || !slot) return { ok: false, error: "Elige fecha y bloque." };
  if (closedReason(date)) return { ok: false, error: "El taller no agenda citas los domingos." };
  if (current.date === date && current.slot === slot) return { ok: false, error: "Elige una fecha u horario distinto al actual." };
  const occupied = appointmentsOn(db, date).filter((a) => a.slot === slot && a.id !== id).length;
  const allowed = weekday(date) === 6 ? TIME_SLOTS.slice(0, 2) : TIME_SLOTS;
  if (!(allowed as readonly string[]).includes(slot)) return { ok: false, error: "Ese bloque está fuera del horario de atención." };
  if (occupied >= SLOT_CAPACITY) return { ok: false, error: "Ese bloque ya no tiene cupos (máximo 2 citas simultáneas)." };
  rescheduleAppointment(id, date, slot, note.trim() ? `${note.trim()}.` : undefined);
  return { ok: true };
}

/** Diálogo para crear una cita (agenda o desde una OT/cotización). */
export function AppointmentDialog({ open, onOpenChange, initial, lockCustomer, today }: { open: boolean; onOpenChange: (o: boolean) => void; initial: Partial<AppointmentDraft>; lockCustomer?: boolean; today: string | null }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Nueva cita" description="Visitas, toma de medidas, retiros, entregas e instalaciones (agenda demostrativa)." size="lg">
      {open && <AppointmentForm initial={initial} lockCustomer={lockCustomer} today={today} onDone={() => onOpenChange(false)} />}
    </Dialog>
  );
}

function AppointmentForm({ initial, lockCustomer, today, onDone }: { initial: Partial<AppointmentDraft>; lockCustomer?: boolean; today: string | null; onDone: () => void }) {
  const db = useDb();
  const firstCustomer = db.customers.find((c) => c.id === initial.customerId);
  const address = firstCustomer?.addresses.find((a) => a.isDefault) ?? firstCustomer?.addresses[0];
  const [d, setD] = useState<AppointmentDraft>({
    kind: initial.kind ?? "visita_tecnica",
    customerId: initial.customerId ?? "",
    title: initial.title ?? "",
    date: initial.date ?? "",
    slot: initial.slot ?? "",
    assigneeId: initial.assigneeId,
    address: initial.address ?? (address ? `${address.street} ${address.number}`.trim() : ""),
    comuna: initial.comuna ?? address?.comuna ?? "",
    notes: initial.notes ?? "",
    quoteId: initial.quoteId,
    workOrderId: initial.workOrderId,
    orderId: initial.orderId,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof AppointmentDraft, string>>>({});
  const customer = db.customers.find((c) => c.id === d.customerId);
  const quotes = db.quotes.filter((q) => q.customerId === d.customerId);
  const workOrders = db.workOrders.filter((w) => w.customerId === d.customerId);

  const pickCustomer = (id: string) => {
    const c = db.customers.find((x) => x.id === id);
    const a = c?.addresses.find((x) => x.isDefault) ?? c?.addresses[0];
    setD({ ...d, customerId: id, address: a ? `${a.street} ${a.number}`.trim() : "", comuna: a?.comuna ?? "", quoteId: undefined, workOrderId: undefined });
  };

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const r = submitAppointment(d);
        if (!r.ok) {
          setErrors(r.errors);
          return;
        }
        toast({ title: "Cita agendada", description: `${APPOINTMENT_KIND[d.kind].label} · ${shortDayLabel(d.date)}, ${d.slot}` });
        onDone();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo de cita">
          {(p) => (
            <Select {...p} value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value as AppointmentKind })}>
              {Object.entries(APPOINTMENT_KIND).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Cliente" error={errors.customerId}>
          {(p) => (
            <Select {...p} value={d.customerId} disabled={lockCustomer} onChange={(e) => pickCustomer(e.target.value)}>
              <option value="">Elegir cliente…</option>
              {[...db.customers]
                .sort((a, b) => a.name.localeCompare(b.name, "es"))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </Select>
          )}
        </Field>
        <Field label="Título" error={errors.title} className="sm:col-span-2">
          {(p) => <Input {...p} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Ej.: Retiro sofá 3 cuerpos" />}
        </Field>
        <Field label="Fecha" error={errors.date} help="Lunes a viernes 4 bloques; sábado 2; domingo cerrado.">
          {(p) => <Input {...p} type="date" min={today ?? undefined} value={d.date} onChange={(e) => setD({ ...d, date: e.target.value, slot: "" })} />}
        </Field>
        <div>
          <Label htmlFor="apt-assignee">Responsable</Label>
          <StaffSelect id="apt-assignee" value={d.assigneeId} onChange={(v) => setD({ ...d, assigneeId: v })} roles={["logistica", "produccion"]} />
          <p className="mt-1.5 text-[12px] text-ink-soft">Con responsable, la cita queda «Agendada»; sin él, «Solicitada».</p>
        </div>
      </div>
      <SlotPicker date={d.date} value={d.slot} onChange={(slot) => setD({ ...d, slot })} error={errors.slot} />
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Dirección">
          {(p) => <Input {...p} value={d.address} onChange={(e) => setD({ ...d, address: e.target.value })} />}
        </Field>
        <Field label="Comuna">
          {(p) => <Input {...p} value={d.comuna} onChange={(e) => setD({ ...d, comuna: e.target.value })} />}
        </Field>
      </div>
      {customer && (quotes.length > 0 || workOrders.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cotización vinculada" optional>
            {(p) => (
              <Select {...p} value={d.quoteId ?? ""} onChange={(e) => setD({ ...d, quoteId: e.target.value || undefined })}>
                <option value="">Sin cotización</option>
                {quotes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.number}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Orden de trabajo vinculada" optional>
            {(p) => (
              <Select {...p} value={d.workOrderId ?? ""} onChange={(e) => setD({ ...d, workOrderId: e.target.value || undefined })}>
                <option value="">Sin orden de trabajo</option>
                {workOrders.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.number} · {w.title}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      )}
      <Field label="Notas" optional>
        {(p) => <Textarea {...p} rows={2} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} placeholder="Acceso, estacionamiento, piso, contacto en terreno…" />}
      </Field>
      {Object.keys(errors).length > 0 && <Notice tone="warning">Revisa los campos marcados.</Notice>}
      <div className="flex justify-end gap-2 border-t border-line pt-3">
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit">Agendar cita</Button>
      </div>
    </form>
  );
}
