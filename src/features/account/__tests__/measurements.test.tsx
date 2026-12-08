/**
 * Guardar medidas en la cuenta y usarlas en el configurador correspondiente
 * (enlace "Usar en configurador" → /a-medida/<id>?medida=<perfil>).
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedDb } from "@/data/seed";
import type { MeasurementProfile } from "@/domain";
import { measurementConfiguratorHref } from "@/services/account";
import { DEMO_CUSTOMER_ID, measurementToValues, measurementsOf, saveMeasurement, signInDemo } from "@/services/customers";
import { getDb, replaceDb } from "@/store/db-store";
import { resetSession } from "@/store/session-store";
import { resolveInit } from "@/features/configurator/lib/init";
import { MeasurementForm } from "../measurements";

beforeEach(() => {
  replaceDb(buildSeedDb(new Date().toISOString()), { save: false });
  resetSession();
  signInDemo();
});

describe("medidas guardadas", () => {
  it("guarda una ventana desde el formulario de la cuenta", async () => {
    const user = userEvent.setup();
    const onDone = vi.fn<(p: MeasurementProfile) => void>();
    render(
      <>
        <MeasurementForm formId="m-test" customerId={DEMO_CUSTOMER_ID} onDone={onDone} />
        <button type="submit" form="m-test">
          Guardar
        </button>
      </>,
    );
    const before = measurementsOf(getDb(), DEMO_CUSTOMER_ID).length;
    await user.type(screen.getByLabelText("Nombre"), "Ventana escritorio");
    await user.type(screen.getByLabelText("Ambiente"), "Oficina");
    await user.type(screen.getByLabelText("Ancho de la ventana"), "180");
    await user.type(screen.getByLabelText(/Ancho del riel/), "210");
    await user.type(screen.getByLabelText("Altura del riel al piso"), "240");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    const saved = onDone.mock.calls[0]![0];
    expect(saved).toMatchObject({ customerId: DEMO_CUSTOMER_ID, name: "Ventana escritorio", room: "Oficina", kind: "window" });
    expect(saved.data).toMatchObject({ kind: "window", windowWidth: 180, railWidth: 210, railToFloor: 240 });
    expect(measurementsOf(getDb(), DEMO_CUSTOMER_ID)).toHaveLength(before + 1);
  });

  it("valida las medidas obligatorias", async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    render(
      <>
        <MeasurementForm formId="m-test" customerId={DEMO_CUSTOMER_ID} onDone={onDone} />
        <button type="submit" form="m-test">
          Guardar
        </button>
      </>,
    );
    await user.type(screen.getByLabelText("Nombre"), "Sin medidas");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await new Promise((r) => setTimeout(r, 20));
    expect(onDone).not.toHaveBeenCalled();
  });

  it("enlaza al configurador correcto y precarga las medidas", () => {
    const profile = saveMeasurement({ customerId: DEMO_CUSTOMER_ID, name: "Ventana estudio", room: "Estudio", data: { kind: "window", windowWidth: 150, railWidth: 185, railToFloor: 238, panels: 2, mount: "muro" } });
    expect(measurementConfiguratorHref(profile)).toBe(`/a-medida/cortinas?medida=${profile.id}`);
    expect(measurementConfiguratorHref({ id: "x", kind: "table" })).toBe("/a-medida/manteles?medida=x");
    expect(measurementConfiguratorHref({ id: "x", kind: "bed" })).toBe("/a-medida/sabanas?medida=x");
    expect(measurementConfiguratorHref({ id: "x", kind: "furniture" })).toBe("/a-medida/fundas?medida=x");

    expect(measurementToValues(profile)).toMatchObject({ windowWidth: 150, railWidth: 185, railToFloor: 238 });
    const db = getDb();
    const schema = db.configurators.find((c) => c.id === "cortinas")!;
    const init = resolveInit(db, [], schema, { medida: profile.id }, { useDraft: false });
    expect(init.measurementProfileId).toBe(profile.id);
    expect(init.values).toMatchObject({ railWidth: 185 });
    expect(init.notices.some((n) => n.id === "measure")).toBe(true);
  });
});
