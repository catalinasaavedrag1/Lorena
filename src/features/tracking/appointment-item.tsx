"use client";

import { CalendarClock, MapPin } from "lucide-react";
import { useMemo, useState } from "react";
import type { Appointment } from "@/domain";
import { Button } from "@/components/ui/button";
import { ChoiceCards } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Badge, Notice } from "@/components/ui/feedback";
import { Field, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { APPOINTMENT_KIND, APPOINTMENT_STATUS } from "@/data/vocabulary";
import { useDisclosure } from "@/hooks/use-disclosure";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { isoDay } from "@/lib/dates";
import { formatDateLong } from "@/lib/format";
import { availableDates, canReschedule } from "@/services/account";
import { rescheduleAppointment } from "@/services/agenda";
import { useNow } from "@/features/account/use-now";

const dayLabel = (date: string) => formatDateLong(`${date}T12:00:00`);

/** Cita (visita, retiro, entrega, instalación) con opción de reagendar. */
export function AppointmentItem({ appointment, className, compact }: { appointment: Appointment; className?: string; compact?: boolean }) {
  const now = useNow();
  const today = now ? isoDay(now) : "";
  const dialog = useDisclosure();
  const editable = !!now && canReschedule(appointment, today);
  const past = !!now && appointment.date < today;
  return (
    <div className={cn("flex flex-wrap items-start gap-x-4 gap-y-2", className)}>
      <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-sm bg-linen text-ink" aria-hidden>
        <span className="text-[10px] tracking-wider uppercase">{new Intl.DateTimeFormat("es-CL", { month: "short", timeZone: "UTC" }).format(new Date(`${appointment.date}T12:00:00Z`)).replace(".", "")}</span>
        <span className="font-serif text-lg leading-none">{Number(appointment.date.slice(8, 10))}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-ink">{appointment.title}</p>
          <Badge tone={APPOINTMENT_KIND[appointment.kind].tone}>{APPOINTMENT_KIND[appointment.kind].label}</Badge>
          <Badge tone={APPOINTMENT_STATUS[appointment.status].tone} dot>
            {APPOINTMENT_STATUS[appointment.status].label}
          </Badge>
        </div>
        <p className="mt-0.5 text-[13px] text-ink-soft">
          <span className="first-letter:uppercase">{dayLabel(appointment.date)}</span> · {appointment.slot}
          {past && appointment.status !== "realizada" && " · fecha pasada"}
        </p>
        {!compact && (
          <p className="mt-0.5 flex items-center gap-1 text-[13px] text-ink-soft">
            <MapPin className="size-3.5" aria-hidden /> {appointment.address}, {appointment.comuna}
          </p>
        )}
        {appointment.status === "solicitada" && <p className="mt-1 text-[12.5px] text-ink-soft">Te confirmaremos el horario por correo o WhatsApp (simulado).</p>}
      </div>
      {editable && (
        <Button size="sm" variant="secondary" onClick={dialog.onOpen} className="print:hidden">
          <CalendarClock aria-hidden /> Reagendar
        </Button>
      )}
      {editable && <RescheduleDialog open={dialog.open} onOpenChange={dialog.setOpen} appointment={appointment} now={now!} />}
    </div>
  );
}

function RescheduleDialog({ open, onOpenChange, appointment, now }: { open: boolean; onOpenChange: (o: boolean) => void; appointment: Appointment; now: Date }) {
  const db = useDb();
  const dates = useMemo(() => (open ? availableDates(db, now, 12) : []), [db, now, open]);
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [note, setNote] = useState("");
  const selected = dates.find((d) => d.date === (date || dates[0]?.date));
  const effectiveDate = selected?.date ?? "";
  const effectiveSlot = selected?.slots.includes(slot) ? slot : "";
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Reagendar cita"
      description={`${appointment.title} · actualmente ${dayLabel(appointment.date)}, ${appointment.slot}`}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={!effectiveDate || !effectiveSlot}
            onClick={() => {
              rescheduleAppointment(appointment.id, effectiveDate, effectiveSlot, note.trim() ? `Reprogramada por el cliente: ${note.trim()}.` : "Reprogramada por el cliente.");
              toast({ title: "Cita reagendada", description: `${dayLabel(effectiveDate)}, ${effectiveSlot}.` });
              onOpenChange(false);
            }}
          >
            Confirmar nueva fecha
          </Button>
        </>
      }
    >
      {dates.length === 0 ? (
        <Notice tone="warning">No hay bloques disponibles en las próximas semanas. Escríbenos y coordinamos otra fecha.</Notice>
      ) : (
        <div className="space-y-4">
          <Field label="Fecha">
            {(a) => (
              <Select {...a} value={effectiveDate} onChange={(e) => setDate(e.target.value)}>
                {dates.map((d) => (
                  <option key={d.date} value={d.date}>
                    {dayLabel(d.date)} · {d.slots.length} {d.slots.length === 1 ? "bloque libre" : "bloques libres"}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink">Horario</p>
            <ChoiceCards label="Horario" value={effectiveSlot} onChange={setSlot} size="sm" columns={2} options={(selected?.slots ?? []).map((s) => ({ value: s, label: s }))} />
          </div>
          <Field label="Comentario" optional>
            {(a) => <Textarea {...a} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: preferimos que llamen al llegar." />}
          </Field>
          <p className="text-[12.5px] text-ink-soft">Disponibilidad simulada: máximo dos citas por bloque. El equipo confirmará el cambio.</p>
        </div>
      )}
    </Dialog>
  );
}
