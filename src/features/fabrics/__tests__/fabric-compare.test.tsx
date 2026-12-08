/**
 * Comparador de telas: hasta 4 columnas, filas con diferencias marcadas,
 * "solo diferencias", quitar telas y estado vacío.
 */
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Fabric } from "@/domain";
import { buildSeedDb } from "@/data/seed";
import { COMPARE_MAX, toggleCompare } from "@/services/preferences";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { getSession, resetSession, useSessionStore } from "@/store/session-store";
import { toggleFabricCompare } from "../actions";
import { FabricCompareView } from "../fabric-compare";
import { compareRows } from "../lib";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/telas/comparar",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
});

/** n telas activas con precios por metro distintos. */
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function distinctFabrics(n: number): Fabric[] {
  const out: Fabric[] = [];
  for (const f of getDb().fabrics.filter((x) => x.active)) {
    if (out.some((o) => o.pricePerMeter === f.pricePerMeter)) continue;
    out.push(f);
    if (out.length === n) return out;
  }
  throw new Error("sin telas suficientes");
}

describe("comparador de telas", () => {
  it("muestra el estado vacío con un enlace al catálogo", () => {
    render(<FabricCompareView />);
    expect(screen.getByText("Aún no hay telas para comparar")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explorar telas" })).toHaveAttribute("href", "/telas");
  });

  it("no permite más de 4 telas", () => {
    const fabrics = distinctFabrics(COMPARE_MAX + 1);
    act(() => {
      for (const f of fabrics.slice(0, COMPARE_MAX)) expect(toggleCompare("fabrics", f.id).ok).toBe(true);
      expect(toggleFabricCompare(fabrics[COMPARE_MAX]!)).toBe(false);
    });
    expect(getSession().compare.fabrics).toEqual(fabrics.slice(0, COMPARE_MAX).map((f) => f.id));
  });

  it("compara lado a lado, marca diferencias y destaca el menor precio", async () => {
    const user = userEvent.setup();
    const fabrics = distinctFabrics(3);
    act(() => fabrics.forEach((f) => toggleCompare("fabrics", f.id)));
    const rows = compareRows(getDb(), fabrics);
    const differing = rows.filter((r) => r.differs);
    expect(differing.some((r) => r.id === "precio")).toBe(true);

    render(<FabricCompareView />);
    const table = screen.getByRole("table");
    const heads = within(table).getAllByRole("columnheader");
    expect(heads).toHaveLength(3);
    fabrics.forEach((f, i) => expect(within(heads[i]!).getByRole("link", { name: f.name })).toHaveAttribute("href", `/telas/${f.slug}`));

    // Una fila por atributo (más la fila de acciones), con las diferencias marcadas.
    for (const r of rows) expect(within(table).getByRole("rowheader", { name: new RegExp(`^${esc(r.label)}`) })).toBeInTheDocument();
    expect(within(table).getAllByText("Diferente")).toHaveLength(differing.length);

    // El precio más bajo queda destacado en su columna.
    const cheapest = fabrics.reduce((a, b) => (b.pricePerMeter < a.pricePerMeter ? b : a));
    const priceRow = within(table).getByRole("rowheader", { name: /^Precio/ }).closest("tr")!;
    const cells = within(priceRow).getAllByRole("cell");
    expect(cells[fabrics.indexOf(cheapest)]).toHaveTextContent("Menor precio");

    // Solo diferencias.
    await user.click(screen.getByRole("switch", { name: "Mostrar solo diferencias" }));
    expect(within(table).getAllByRole("rowheader")).toHaveLength(differing.length);
  });

  it("quita telas de la comparación y vuelve al estado vacío", async () => {
    const user = userEvent.setup();
    const [a, b] = distinctFabrics(2);
    act(() => [a!, b!].forEach((f) => toggleCompare("fabrics", f.id)));
    render(<FabricCompareView />);

    await user.click(screen.getByRole("button", { name: `Quitar ${a!.name} de la comparación` }));
    expect(getSession().compare.fabrics).toEqual([b!.id]);
    expect(screen.getAllByRole("columnheader")).toHaveLength(1);
    expect(screen.getByText("Agrega al menos otra tela para ver las diferencias.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Vaciar comparación" }));
    expect(getSession().compare.fabrics).toEqual([]);
    expect(screen.getByText("Aún no hay telas para comparar")).toBeInTheDocument();
  });
});
