/**
 * Motor de configuradores: medidas terminadas/corte, validación por paso,
 * derivación a cotización, ítems de carro distintos y edición desde el carro.
 */
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfigValues, ConfiguratorSchema } from "@/domain";
import { buildSeedDb } from "@/data/seed";
import { defaultValues, effectiveValues } from "@/services/configurator/schema";
import { fabricIncompatibility } from "@/services/configurator/validation";
import { priceSingle } from "@/services/pricing/engine";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { getSession, resetSession, useSessionStore } from "@/store/session-store";
import { ConfiguratorEngine } from "../engine/configurator-engine";
import { ConfiguratorScreen } from "../configurator-screen";
import type { ConfiguratorInit } from "../lib/init";

const push = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace, prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/a-medida/test",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  push.mockReset();
  replace.mockReset();
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
});

const schemaOf = (id: string) => getDb().configurators.find((c) => c.id === id)!;

/** Primera tela compatible (con un color disponible) para el configurador. */
function compatibleFabric(schema: ConfiguratorSchema) {
  const db = getDb();
  const ctx = { fabrics: db.fabrics, applications: db.fabricApplications };
  const fabric = db.fabrics.find((f) => f.active && !fabricIncompatibility(f, schema.fabricApplication, ctx) && f.variants.some((v) => v.availability !== "out_of_stock"))!;
  return { fabricId: fabric.id, variantId: fabric.variants.find((v) => v.availability !== "out_of_stock")!.id };
}

function init(schema: ConfiguratorSchema, values: ConfigValues, stepId?: string, extra: Partial<ConfiguratorInit> = {}): ConfiguratorInit {
  return { values: { ...defaultValues(schema), ...values }, stepId, visited: stepId ? schema.steps.map((s) => s.id) : [], source: "new", notices: [], ...extra };
}

const summaryId = (schema: ConfiguratorSchema) => schema.steps.find((s) => s.component === "summary")!.id;

describe("manteles a medida", () => {
  it("muestra la medida terminada y la de corte: mesa 180×90 con caída 25 → 230×140", () => {
    const schema = schemaOf("manteles");
    const values = { shape: "rectangular", length: 180, width: 90, drop: 25 };
    const price = priceSingle(schema, effectiveValues(schema, { ...defaultValues(schema), ...values }), { fabrics: getDb().fabrics, pricing: getDb().pricing, applications: getDb().fabricApplications });
    expect(price.results.find((r) => r.label === "Medida terminada")?.value).toBe("230 cm × 140 cm");

    render(<ConfiguratorEngine schema={schema} init={init(schema, values)} onRestart={() => {}} />);
    // Vista previa: mesa, mantel terminado y corte.
    expect(screen.getByText("Terminado 230 × 140 cm")).toBeInTheDocument();
    expect(screen.getByText("Mesa 180 × 90 cm")).toBeInTheDocument();
    expect(screen.getAllByText(/Corte \d+ × \d+ cm/).length).toBeGreaterThan(0);
    // Resultados del cálculo junto al precio.
    const finished = screen.getAllByText("Medida terminada")[0]!.closest("div")!;
    expect(within(finished).getByText("230 cm × 140 cm")).toBeInTheDocument();
    expect(screen.getAllByText("Medida de corte").length).toBeGreaterThan(0);
  });

  it("un paso inválido bloquea el avance, anuncia el error y enfoca el campo", async () => {
    const user = userEvent.setup();
    const schema = schemaOf("manteles");
    render(<ConfiguratorEngine schema={schema} init={init(schema, {}, "medidas")} onRestart={() => {}} />);
    const length = screen.getByLabelText(/Largo de la mesa/);
    await user.clear(length);
    await user.type(length, "10");
    await user.click(screen.getAllByRole("button", { name: /^Continuar/ })[0]!);

    // Sigue en el paso de medidas, con el error visible y el foco en el campo.
    expect(screen.getByRole("heading", { level: 2, name: /Medidas de la mesa/ }).closest("li")).toHaveAttribute("aria-current", "step");
    expect(screen.getAllByText("El mínimo es 40 cm.").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("alert").some((a) => a.textContent?.includes("Revisa este dato para continuar"))).toBe(true);
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Largo de la mesa/)));
  });
});

describe("cortinas a medida", () => {
  it("un riel de más de 450 cm deriva a cotización y no permite agregar al carro", () => {
    const schema = schemaOf("cortinas");
    const values = { railWidth: 480, windowWidth: 440, fabric: compatibleFabric(schema) };
    const price = priceSingle(schema, effectiveValues(schema, { ...defaultValues(schema), ...values }), { fabrics: getDb().fabrics, pricing: getDb().pricing, applications: getDb().fabricApplications });
    expect(price.requiresReview).toBe(true);
    expect(price.mode).toBe("reference");

    render(<ConfiguratorEngine schema={schema} init={init(schema, values, summaryId(schema))} onRestart={() => {}} />);
    expect(screen.getByText("Esta configuración requiere revisión técnica")).toBeInTheDocument();
    expect(screen.getByText(/Ventanas sobre 4,5 m requieren evaluación/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Solicitar cotización" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Agregar al carro/ })).not.toBeInTheDocument();
  });
});

describe("carro con configuraciones", () => {
  it("dos configuraciones distintas generan dos ítems separados", async () => {
    const user = userEvent.setup();
    const schema = schemaOf("manteles");
    const fabric = compatibleFabric(schema);
    const first = render(<ConfiguratorEngine schema={schema} init={init(schema, { fabric, drop: 25 }, summaryId(schema))} onRestart={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Agregar al carro/ })[0]!);
    expect(getSession().cart).toHaveLength(1);
    first.unmount();

    render(<ConfiguratorEngine schema={schema} init={init(schema, { fabric, drop: 30 }, summaryId(schema))} onRestart={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Agregar al carro/ })[0]!);
    const cart = getSession().cart;
    expect(cart).toHaveLength(2);
    expect(cart[0]!.id).not.toBe(cart[1]!.id);
    expect(cart[0]!.kind).toBe("configured");
    expect(cart[0]!.configurationId).not.toBe(cart[1]!.configurationId);
    expect(cart.map((i) => i.configuration?.items[0]?.drop)).toEqual([25, 30]);
  });

  it("editar= abre la configuración del carro y reemplaza el mismo ítem", async () => {
    const user = userEvent.setup();
    const schema = schemaOf("manteles");
    const fabric = compatibleFabric(schema);
    const view = render(<ConfiguratorEngine schema={schema} init={init(schema, { fabric, drop: 25 }, summaryId(schema))} onRestart={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Agregar al carro/ })[0]!);
    const original = getSession().cart[0]!;
    view.unmount();

    render(<ConfiguratorScreen schema={schema} params={{ editar: original.id }} />);
    // Abre directamente en el resumen, en modo edición.
    expect(screen.getAllByRole("button", { name: /Guardar cambios en el carro/ }).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole("button", { name: /Editar/ }).find((b) => b.textContent?.includes("medidas"))!);
    const drop = screen.getByLabelText(/Caída deseada por lado/);
    await user.clear(drop);
    await user.type(drop, "35");
    await user.click(screen.getAllByRole("button", { name: /^Continuar/ })[0]!);
    // Vuelve al resumen recorriendo los pasos restantes.
    while (screen.queryAllByRole("button", { name: /Guardar cambios en el carro/ }).length === 0) await user.click(screen.getAllByRole("button", { name: /^Continuar/ })[0]!);
    await act(async () => {
      await user.click(screen.getAllByRole("button", { name: /Guardar cambios en el carro/ })[0]!);
    });

    const cart = getSession().cart;
    expect(cart).toHaveLength(1);
    expect(cart[0]!.id).toBe(original.id);
    expect(cart[0]!.configuration?.items[0]?.drop).toBe(35);
    expect(push).toHaveBeenCalledWith("/carrito");
  });
});
