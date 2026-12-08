/**
 * Cotizador de tapicería multi-ítem: estado inicial desde la URL, validación
 * por paso del mueble y envío de una solicitud con varios muebles.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfigValues, PhotoRef } from "@/domain";
import { buildSeedDb } from "@/data/seed";
import { defaultValues } from "@/services/configurator/schema";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { getSession, resetSession, useSessionStore } from "@/store/session-store";
import { newItemValues, resolveUpholsteryInit, type UpholsteryInit } from "../lib/quote";
import { UpholsteryQuote } from "../upholstery-quote";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/tapiceria/cotizar",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
});

const schema = () => getDb().configurators.find((c) => c.id === "tapiceria")!;
const photo = (slot: string, hex: string): PhotoRef => ({ id: `ph_${slot}_${hex.slice(1)}`, slot, mediaId: `art:armchair:${hex}`, name: `${slot}.jpg` });

function initWith(items: ConfigValues[], stage = "muebles"): UpholsteryInit {
  const s = schema();
  return {
    items: items.map((values, i) => ({ key: `m${i + 1}`, values: { ...newItemValues(s), ...values } })),
    shared: defaultValues(s, "request"),
    stage,
    editing: null,
    extra: { comments: "", dates: [], timeBand: "indiferente" },
    nextKey: items.length + 1,
    source: "new",
    notices: [],
  };
}

describe("estado inicial del cotizador", () => {
  it("producto= completa el tipo de mueble y el trabajo del servicio", () => {
    const db = getDb();
    const product = db.products.find((p) => p.service?.furniture === "sofa-2")!;
    const init = resolveUpholsteryInit(db, schema(), { producto: product.id });
    expect(init.items).toHaveLength(1);
    expect(init.items[0]!.values).toMatchObject({ furniture: "sofa", sofaSize: "2", works: [product.service!.work] });
    expect(init.items[0]!.productId).toBe(product.id);
    expect(init.editing?.key).toBe("m1");
  });
});

describe("cotizador de tapicería", () => {
  it("no permite avanzar desde Fotos sin la fotografía frontal", async () => {
    const user = userEvent.setup();
    const init = resolveUpholsteryInit(getDb(), schema(), {});
    render(<UpholsteryQuote schema={schema()} init={init} onRestart={() => {}} />);
    await user.click(screen.getByRole("button", { name: /Siguiente: Medidas/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente: Fotos/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente: Estado/ }));
    expect(screen.getByRole("heading", { level: 4, name: "Fotografías" })).toBeInTheDocument();
    expect(screen.getAllByText("Falta la fotografía: frontal.").length).toBeGreaterThan(0);
  });

  it("envía una solicitud con varios muebles (agregar, duplicar y eliminar) y crea la cotización", async () => {
    const user = userEvent.setup();
    const init = initWith([
      { furniture: "sofa", sofaSize: "3", photos: [photo("frontal", "#a39a8c")], fabricMode: "asesoria", works: ["retapizado-completo", "cambio-espuma"] },
      { furniture: "silla", label: "Sillas del comedor", quantity: 6, totalWidth: 45, totalHeight: 95, depth: 50, photos: [photo("frontal", "#6a6152")], fabricMode: "propia" },
    ]);
    render(<UpholsteryQuote schema={schema()} init={init} onRestart={() => {}} />);

    // Dos muebles listos.
    expect(screen.getAllByText("Listo para cotizar")).toHaveLength(2);

    // Duplicar abre la copia en el paso de fotos (sin fotografías).
    await user.click(screen.getByRole("button", { name: /Duplicar Sillas del comedor/ }));
    expect(screen.getByRole("heading", { level: 3, name: /Sillas del comedor \(copia\)/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "Fotografías" })).toBeInTheDocument();

    // Abrir otro mueble deja la copia como tarjeta incompleta; luego se elimina.
    await user.click(screen.getByRole("button", { name: /Editar Sofá 3 cuerpos/ }));
    await user.click(screen.getByRole("button", { name: /Eliminar Sillas del comedor \(copia\)/ }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Eliminar" }));
    expect(screen.queryByRole("heading", { name: /Sillas del comedor \(copia\)/ })).not.toBeInTheDocument();
    expect(screen.getByText("Eliminamos Sillas del comedor (copia). Quedan 2.")).toBeInTheDocument();

    // Logística: comuna y dirección obligatorias para retiro y despacho.
    await user.click(screen.getByRole("button", { name: /^Continuar: logística/ }));
    expect(screen.getByRole("heading", { level: 2, name: "Logística" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Continuar: datos/ }));
    expect(screen.getAllByText(/Ingresa la dirección para el retiro/).length).toBeGreaterThan(0);
    await user.selectOptions(screen.getByLabelText("Comuna"), "Providencia");
    await user.type(screen.getByLabelText(/^Dirección/), "Av. Ejemplo 456");
    await user.click(screen.getByRole("button", { name: /^Continuar: datos/ }));

    // Datos de contacto (sin sesión).
    await user.type(screen.getByLabelText("Nombre y apellido"), "Paula Demo");
    await user.type(screen.getByLabelText("Correo electrónico"), "paula.tapiceria@example.com");
    await user.type(screen.getByLabelText("Teléfono"), "+56 9 1234 5678");
    await user.click(screen.getByRole("button", { name: /^Continuar: resumen/ }));

    // Resumen y envío.
    expect(screen.getByText("Precio referencial, no final")).toBeInTheDocument();
    const before = getDb().quotes.length;
    await user.click(screen.getByRole("button", { name: /Enviar solicitud de cotización/ }));
    expect(await screen.findByRole("heading", { name: "Recibimos tu solicitud" })).toBeInTheDocument();

    const quotes = getDb().quotes;
    expect(quotes).toHaveLength(before + 1);
    const quote = quotes.find((q) => q.request.contact.email === "paula.tapiceria@example.com")!;
    expect(quote.kind).toBe("tapiceria");
    expect(quote.number).toMatch(/^COT-\d{4}-\d{4}$/);
    expect(quote.request.items.map((i) => [i.title, i.quantity, i.photos.length])).toEqual([
      ["Sofá 3 cuerpos", 1, 1],
      ["Sillas del comedor", 6, 1],
    ]);
    expect(quote.request.items.every((i) => i.configuratorId === "tapiceria" && i.estimate?.mode === "reference")).toBe(true);
    expect(quote.request.logistics).toEqual(["retiro-domicilio", "despacho-regreso"]);
    expect(quote.request.contact.comuna).toBe("Providencia");
    expect(screen.getByText(quote.number)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver mi solicitud" })).toHaveAttribute("href", `/mi-cuenta/cotizaciones/${quote.id}`);
    // Sin sesión previa: el servicio inicia sesión con el cliente creado.
    expect(getSession().customerId).toBe(quote.customerId);
  });
});
