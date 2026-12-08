/**
 * Crear y reagendar citas respetando el horario (domingo cerrado, sábado con
 * 2 bloques) y la capacidad de 2 citas simultáneas por bloque.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { TIME_SLOTS } from "@/data/vocabulary";
import { getDb, replaceDb } from "@/store/db-store";
import { assignAppointment, freeSlots, setAppointmentStatus } from "@/services/agenda";
import { type AppointmentDraft, SLOT_CAPACITY, submitAppointment, submitReschedule } from "../appointment-form";

// Fechas lejanas al seed (sin citas): lunes, sábado y domingo.
const MONDAY = "2027-03-01";
const SATURDAY = "2027-03-06";
const SUNDAY = "2027-03-07";

const draft = (over: Partial<AppointmentDraft> = {}): AppointmentDraft => ({
  kind: "visita_tecnica",
  customerId: "cus_valentina",
  title: "Visita técnica sofá",
  date: MONDAY,
  slot: TIME_SLOTS[0],
  address: "Los Alerces 2440",
  comuna: "Ñuñoa",
  notes: "",
  ...over,
});

describe("agenda · capacidad y horario", () => {
  beforeEach(() => replaceDb(buildSeedDb(), { save: false }));

  it("crea hasta 2 citas por bloque y rechaza la tercera", () => {
    expect(SLOT_CAPACITY).toBe(2);
    const a = submitAppointment(draft());
    const b = submitAppointment(draft({ customerId: "cus_matias", assigneeId: "stf_ignacio" }));
    expect(a.ok && b.ok).toBe(true);
    if (a.ok) expect(a.appointment.status).toBe("solicitada");
    if (b.ok) expect(b.appointment.status).toBe("agendada");
    expect(freeSlots(getDb(), MONDAY)).not.toContain(TIME_SLOTS[0]);

    const c = submitAppointment(draft({ customerId: "cus_catalina" }));
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.errors.slot).toMatch(/cupos/);
    expect(getDb().appointments.filter((x) => x.date === MONDAY)).toHaveLength(2);
  });

  it("domingo cerrado y sábado sólo con 2 bloques", () => {
    const sunday = submitAppointment(draft({ date: SUNDAY }));
    expect(sunday.ok).toBe(false);
    if (!sunday.ok) expect(sunday.errors.date).toMatch(/domingo/);
    expect(freeSlots(getDb(), SUNDAY)).toEqual([]);

    expect(freeSlots(getDb(), SATURDAY)).toEqual(TIME_SLOTS.slice(0, 2));
    const late = submitAppointment(draft({ date: SATURDAY, slot: TIME_SLOTS[3] }));
    expect(late.ok).toBe(false);
    if (!late.ok) expect(late.errors.slot).toMatch(/horario/);
    expect(submitAppointment(draft({ date: SATURDAY, slot: TIME_SLOTS[1] })).ok).toBe(true);
  });

  it("valida cliente, título y bloque", () => {
    const r = submitAppointment(draft({ customerId: "", title: "x", slot: "" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["customerId", "slot", "title"]);
  });

  it("reagenda respetando capacidad y deja historial", () => {
    const full1 = submitAppointment(draft({ slot: TIME_SLOTS[1] }));
    const full2 = submitAppointment(draft({ slot: TIME_SLOTS[1], customerId: "cus_matias" }));
    const moving = submitAppointment(draft({ slot: TIME_SLOTS[2], customerId: "cus_catalina" }));
    expect(full1.ok && full2.ok && moving.ok).toBe(true);
    if (!moving.ok) return;
    const id = moving.appointment.id;

    expect(submitReschedule(id, MONDAY, TIME_SLOTS[1], "")).toEqual({ ok: false, error: expect.stringMatching(/cupos/) });
    expect(submitReschedule(id, SUNDAY, TIME_SLOTS[0], "")).toEqual({ ok: false, error: expect.stringMatching(/domingo/) });
    expect(submitReschedule(id, SATURDAY, TIME_SLOTS[2], "")).toEqual({ ok: false, error: expect.stringMatching(/horario/) });
    expect(submitReschedule(id, MONDAY, TIME_SLOTS[2], "")).toEqual({ ok: false, error: expect.stringMatching(/distinto/) });

    expect(submitReschedule(id, SATURDAY, TIME_SLOTS[0], "Cliente pidió sábado")).toEqual({ ok: true });
    const moved = getDb().appointments.find((a) => a.id === id)!;
    expect(moved).toMatchObject({ date: SATURDAY, slot: TIME_SLOTS[0], status: "reprogramada" });
    expect(moved.history.at(-1)!.note).toContain("Cliente pidió sábado.");
    // Liberó el cupo original.
    expect(freeSlots(getDb(), MONDAY)).toContain(TIME_SLOTS[2]);
  });

  it("asignar responsable agenda una cita solicitada y el estado queda en el historial", () => {
    const r = submitAppointment(draft());
    if (!r.ok) throw new Error("no creada");
    assignAppointment(r.appointment.id, "stf_ignacio");
    expect(getDb().appointments.find((a) => a.id === r.appointment.id)!.status).toBe("agendada");
    setAppointmentStatus(r.appointment.id, "realizada", "Visita realizada");
    const a = getDb().appointments.find((x) => x.id === r.appointment.id)!;
    expect(a.status).toBe("realizada");
    expect(a.history.at(-1)!.note).toBe("Visita realizada");
  });
});
