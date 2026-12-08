/**
 * Catálogo de telas: los filtros se leen desde la URL (?categoria=, facetas,
 * precio, búsqueda), los contadores coinciden con computeFabricFacets y los
 * cambios se escriben con router.replace sin desplazar la página.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { APP } from "@/config/app";
import { plural } from "@/lib/format";
import { computeFabricFacets, fabricFiltersFromParams, fabricParams, filterFabrics } from "@/services/fabrics";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { resetSession, useSessionStore } from "@/store/session-store";
import { FabricCatalog } from "../fabric-catalog";
import { fabricCatalogBase } from "../lib";

const nav = vi.hoisted(() => ({ params: new URLSearchParams(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: nav.replace, prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/telas",
  useSearchParams: () => nav.params,
}));

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Calcula lo que el catálogo debería mostrar para una query dada. */
function expected(query: string) {
  const db = getDb();
  const state = fabricFiltersFromParams(new URLSearchParams(query));
  const { category, fabrics: base } = fabricCatalogBase(db, state.categoria);
  return { state, category, base, filtered: filterFabrics(db, base, state), facets: computeFabricFacets(db, base, state) };
}

/** Una subcategoría de telas que tenga telas antimanchas y sin antimanchas. */
function categoryWithMixedStain() {
  const db = getDb();
  const root = db.categories.find((c) => c.kind === "fabrics" && !c.parentId)!;
  for (const c of db.categories.filter((x) => x.parentId === root.id)) {
    const { fabrics } = fabricCatalogBase(db, c.slug);
    const stain = fabrics.filter((f) => f.stainResistant).length;
    if (stain > 0 && stain < fabrics.length) return c;
  }
  throw new Error("sin categoría adecuada en el seed");
}

beforeEach(() => {
  nav.replace.mockReset();
  nav.params = new URLSearchParams();
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
});

describe("filtros de telas desde la URL", () => {
  it("parsea y serializa los parámetros sin perder información", () => {
    const qs = "categoria=linos&color=azul,verde&antimanchas=si&min=10000&max=30000&q=lino&orden=precio-asc&pagina=2";
    const parsed = fabricFiltersFromParams(new URLSearchParams(qs));
    expect(parsed).toMatchObject({ categoria: "linos", values: { color: ["azul", "verde"], antimanchas: ["si"] }, priceMin: 10000, priceMax: 30000, q: "lino", sort: "precio-asc", page: 2 });
    expect(fabricFiltersFromParams(fabricParams(parsed))).toEqual(parsed);
  });

  it("muestra el total, los chips y los contadores de facetas según ?categoria= y ?antimanchas=si", () => {
    const category = categoryWithMixedStain();
    const query = `categoria=${category.slug}&antimanchas=si`;
    nav.params = new URLSearchParams(query);
    const { filtered, facets, base } = expected(query);
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.length).toBeLessThan(base.length);
    expect(filtered.every((f) => f.stainResistant)).toBe(true);

    render(<FabricCatalog />);

    // Título de la categoría y total de resultados (anunciado con aria-live).
    expect(screen.getByRole("heading", { level: 1, name: category.name })).toBeInTheDocument();
    expect(screen.getAllByText(plural(filtered.length, "tela"))[0]).toBeInTheDocument();
    // Una tarjeta por tela de la primera página.
    expect(screen.getAllByRole("group", { name: /^Colores de / })).toHaveLength(Math.min(filtered.length, APP.pageSize));

    // Chips de filtros activos.
    expect(screen.getByRole("button", { name: `Quitar filtro Categoría: ${category.name}` })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar filtro Antimanchas" })).toBeInTheDocument();

    // El interruptor de antimanchas está activo y muestra su contador.
    const stain = facets.find((f) => f.key === "antimanchas")!;
    const stainCount = stain.options.find((o) => o.value === "si")!.count;
    expect(screen.getByRole("switch", { name: new RegExp(`Solo antimanchas\\s*\\(${stainCount}\\)`) })).toBeChecked();

    // Los contadores de "Uso recomendado" coinciden con computeFabricFacets (ya filtrado por antimanchas).
    const apps = facets.find((f) => f.key === "aplicacion")!;
    for (const o of apps.options.slice(0, 6)) {
      const box = screen.getByRole("checkbox", { name: new RegExp(`^${esc(o.label)}\\s*\\(${o.count}\\)$`) });
      expect(box).not.toBeChecked();
      if (o.count === 0) expect(box).toBeDisabled();
    }
  });

  it("al marcar una faceta actualiza la URL con router.replace y sin desplazar", async () => {
    const user = userEvent.setup();
    const query = "antimanchas=si";
    nav.params = new URLSearchParams(query);
    const { facets, state } = expected(query);
    const option = facets.find((f) => f.key === "aplicacion")!.options.find((o) => o.count > 0)!;

    render(<FabricCatalog />);
    await user.click(screen.getByRole("checkbox", { name: new RegExp(`^${esc(option.label)}\\s*\\(${option.count}\\)$`) }));

    const qs = fabricParams({ ...state, page: 1, values: { ...state.values, aplicacion: [option.value] } }).toString();
    expect(nav.replace).toHaveBeenCalledWith(`/telas?${qs}`, { scroll: false });
  });

  it("quitar un chip o limpiar elimina los filtros de la URL", async () => {
    const user = userEvent.setup();
    const category = categoryWithMixedStain();
    nav.params = new URLSearchParams(`categoria=${category.slug}&antimanchas=si`);
    render(<FabricCatalog />);

    await user.click(screen.getByRole("button", { name: "Quitar filtro Antimanchas" }));
    expect(nav.replace).toHaveBeenLastCalledWith(`/telas?categoria=${category.slug}`, { scroll: false });

    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/telas", { scroll: false });
  });

  it("muestra un estado vacío útil cuando ninguna tela coincide", () => {
    nav.params = new URLSearchParams("q=zzzz-no-existe");
    render(<FabricCatalog />);
    expect(screen.getByText("No encontramos telas con estos filtros")).toBeInTheDocument();
    const empty = screen.getByText("No encontramos telas con estos filtros").closest("div")!.parentElement!;
    expect(within(empty).getByRole("link", { name: "Ver muestras" })).toHaveAttribute("href", "/telas/muestras");
    expect(screen.getAllByText(plural(0, "tela"))[0]).toBeInTheDocument();
  });
});
