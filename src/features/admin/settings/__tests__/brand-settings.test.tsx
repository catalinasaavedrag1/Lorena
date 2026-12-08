/**
 * Identidad de marca desde Configuración: nombre/monograma (se refleja en el
 * logotipo de la tienda) y colores de marca (variables CSS en vivo). Además,
 * sincronización IVA/abono y exportación/importación de datos demo.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { APP } from "@/config/app";
import { Logo } from "@/components/layout/logo";
import { buildSeedDb } from "@/data/seed";
import { tokensToCss } from "@/design-system/tokens";
import { exportDbJson, importDbJson, setBrandColors, updateBrand, updateRates } from "@/services/admin/settings";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { contrastRatio, IdentitySettings } from "../identity-settings";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/admin/configuracion",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  useDbStore.setState({ hydrated: true });
});

describe("servicio de identidad", () => {
  it("valida y normaliza nombre y monograma", async () => {
    expect(await updateBrand({ ...getDb().settings.brand, name: "  " })).toMatchObject({ ok: false });
    expect(await updateBrand({ ...getDb().settings.brand, monogram: "ABCD" })).toMatchObject({ ok: false });
    const ok = await updateBrand({ ...getDb().settings.brand, name: " Hilo & Casa ", shortName: "", monogram: "hc" });
    expect(ok.ok).toBe(true);
    expect(getDb().settings.brand).toMatchObject({ name: "Hilo & Casa", shortName: "Hilo & Casa", monogram: "HC" });
  });

  it("guarda sólo claves de color válidas y genera las variables CSS", () => {
    expect(setBrandColors({ olive: "verde" })).toMatchObject({ ok: false });
    const res = setBrandColors({ olive: "#5f7f3a", charcoal: "#222222" });
    expect(res.ok).toBe(true);
    expect(getDb().settings.brandColors).toEqual({ olive: "#5F7F3A", charcoal: "#222222" });
    const css = tokensToCss(getDb().settings.brandColors);
    expect(css).toContain("--brand-olive:#5F7F3A;");
    expect(css).toContain("--brand-charcoal:#222222;");
  });
});

describe("<IdentitySettings>", () => {
  it("edita el nombre de la marca y el logotipo de la tienda lo refleja", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Logo />
        <IdentitySettings db={getDb()} />
      </>,
    );
    expect(screen.getByRole("link", { name: /Casa Lorena, ir al inicio/ })).toBeInTheDocument();
    const name = screen.getByRole("textbox", { name: "Nombre" });
    await user.clear(name);
    await user.type(name, "Telar del Sur");
    const monogram = screen.getByRole("textbox", { name: /Monograma/ });
    await user.clear(monogram);
    await user.type(monogram, "ts");
    await user.click(screen.getAllByRole("button", { name: "Guardar" })[0]!);
    await waitFor(() => expect(getDb().settings.brand.name).toBe("Telar del Sur"));
    expect(getDb().settings.brand.monogram).toBe("TS");
    expect(screen.getByRole("link", { name: /Telar del Sur, ir al inicio/ })).toBeInTheDocument();
  });

  it("valida colores y aplica los colores de marca personalizados", async () => {
    const user = userEvent.setup();
    render(<IdentitySettings db={getDb()} />);
    const apply = screen.getByRole("button", { name: "Aplicar" });
    expect(apply).toBeDisabled();
    const olive = screen.getByRole("textbox", { name: "Verde oliva" });
    await user.clear(olive);
    await user.type(olive, "#12");
    expect(apply).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("#RRGGBB");
    await user.clear(olive);
    await user.type(olive, "#5F7F3A");
    expect(apply).toBeEnabled();
    await user.click(apply);
    expect(getDb().settings.brandColors).toEqual({ olive: "#5F7F3A" });
  });

  it("advierte cuando el contraste del texto es insuficiente", async () => {
    const user = userEvent.setup();
    render(<IdentitySettings db={getDb()} />);
    const text = screen.getByRole("textbox", { name: "Carbón (texto y botones)" });
    await user.clear(text);
    await user.type(text, "#DDDDDD");
    expect(screen.getByText("Contraste insuficiente")).toBeInTheDocument();
    expect(contrastRatio("#393B32", "#F5F0E7")).toBeGreaterThan(4.5);
  });
});

describe("pagos e impuestos y datos demo", () => {
  it("IVA y abono quedan sincronizados entre Configuración y las reglas de precio", async () => {
    await updateRates({ taxRate: 0.16, depositPct: 0.4 });
    const db = getDb();
    expect(db.settings.taxRate).toBe(0.16);
    expect(db.settings.payments.depositPct).toBe(0.4);
    const global = db.pricing.find((s) => s.id === "global")!;
    expect(global.rules.find((r) => r.key === "taxRate")!.value).toBe(16);
    expect(global.rules.find((r) => r.key === "depositPct")!.value).toBe(40);
    expect(await updateRates({ taxRate: 0.9 })).toMatchObject({ ok: false });
  });

  it("exporta e importa la base (y rechaza versiones incompatibles)", async () => {
    await updateBrand({ ...getDb().settings.brand, name: "Marca exportada" });
    const json = exportDbJson();
    replaceDb(buildSeedDb(), { save: false });
    expect(getDb().settings.brand.name).not.toBe("Marca exportada");
    expect(importDbJson(json)).toMatchObject({ ok: true });
    expect(getDb().settings.brand.name).toBe("Marca exportada");

    const old = JSON.parse(json) as { db: { version: number } };
    old.db.version = APP.dbVersion - 1;
    expect(importDbJson(JSON.stringify(old))).toMatchObject({ ok: false, error: expect.stringMatching(/Versión incompatible/) });
    expect(importDbJson("{no es json")).toMatchObject({ ok: false });
  });
});
