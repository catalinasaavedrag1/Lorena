/** Agenda de visitas técnicas, toma de medidas, retiros, entregas e instalaciones. */
import type { Appointment, AppointmentStatus, Db } from "@/domain";
import { TIME_SLOTS } from "@/data/vocabulary";
import { uid } from "@/lib/ids";
import { entity, getDb, upsertEntity } from "@/store/db-store";

export const appointmentsOf = (db: Db, customerId: string | undefined) => db.appointments.filter((a) => a.customerId === customerId).sort((a, b) => a.date.localeCompare(b.date));
export const appointmentsOn = (db: Db, date: string) => db.appointments.filter((a) => a.date === date && a.status !== "cancelada").sort((a, b) => a.slot.localeCompare(b.slot));
export const appointmentsBetween = (db: Db, from: string, to: string) => db.appointments.filter((a) => a.date >= from && a.date <= to).sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot));

/** Bloques libres de un día (máximo 2 citas simultáneas por bloque en la demo). */
export function freeSlots(db: Db, date: string, capacity = 2) {
  const taken = appointmentsOn(db, date);
  const day = new Date(`${date}T12:00:00`).getDay();
  if (day === 0) return [];
  const slots = day === 6 ? TIME_SLOTS.slice(0, 2) : TIME_SLOTS;
  return slots.filter((slot) => taken.filter((a) => a.slot === slot).length < capacity);
}

export function createAppointment(input: Omit<Appointment, "id" | "history" | "status"> & { status?: AppointmentStatus }) {
  const appointment: Appointment = { ...input, id: uid("apt"), status: input.status ?? (input.assigneeId ? "agendada" : "solicitada"), history: [{ at: new Date().toISOString(), note: "Cita creada." }] };
  upsertEntity("appointments", appointment);
  return appointment;
}

export function rescheduleAppointment(id: string, date: string, slot: string, note = "Cita reprogramada.") {
  entity("appointments").update(id, (a) => ({ date, slot, status: "reprogramada", history: [...a.history, { at: new Date().toISOString(), note: `${note} Nueva fecha: ${date}, ${slot}.` }] }));
}

export function setAppointmentStatus(id: string, status: AppointmentStatus, note?: string) {
  entity("appointments").update(id, (a) => ({ status, history: [...a.history, { at: new Date().toISOString(), note: note ?? `Estado: ${status}.` }] }));
}

export function assignAppointment(id: string, assigneeId: string | undefined) {
  entity("appointments").update(id, (a) => ({ assigneeId, status: a.status === "solicitada" && assigneeId ? "agendada" : a.status }));
}

export const appointmentById = (id: string) => getDb().appointments.find((a) => a.id === id);
