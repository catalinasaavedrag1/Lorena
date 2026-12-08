/**
 * DataTable del panel: búsqueda (sin tildes, por palabras), filtros y orden
 * por columna (asc → desc → sin orden, vacíos al final).
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { applyTable, DataTable, type DataColumn, type DataFilter } from "../data-table";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/admin/productos",
  useSearchParams: () => new URLSearchParams(),
}));

interface Row {
  id: string;
  name: string;
  price: number | null;
  kind: "tela" | "producto";
}

const rows: Row[] = [
  { id: "a", name: "Cortina Lino Natural", price: 45990, kind: "producto" },
  { id: "b", name: "Terciopelo Oliva", price: 18990, kind: "tela" },
  { id: "c", name: "Mantel Algodón", price: null, kind: "producto" },
  { id: "d", name: "Lino lavado arena", price: 22990, kind: "tela" },
];

const columns: DataColumn<Row>[] = [
  { id: "name", header: "Nombre", primary: true, sortValue: (r) => r.name, cell: (r) => r.name },
  { id: "price", header: "Precio", align: "right", sortValue: (r) => r.price, cell: (r) => (r.price == null ? "—" : String(r.price)) },
];
const filters: DataFilter<Row>[] = [
  {
    id: "kind",
    label: "Tipo",
    kind: "chips",
    options: [
      { value: "tela", label: "Telas" },
      { value: "producto", label: "Productos" },
    ],
    predicate: (r, v) => r.kind === v,
  },
];
const search = (r: Row) => r.name;

describe("applyTable", () => {
  it("busca sin distinguir tildes ni mayúsculas y exige todas las palabras", () => {
    expect(applyTable(rows, { q: "algodon", search }).map((r) => r.id)).toEqual(["c"]);
    expect(applyTable(rows, { q: "LINO arena", search }).map((r) => r.id)).toEqual(["d"]);
    expect(applyTable(rows, { q: "lino", search }).map((r) => r.id)).toEqual(["a", "d"]);
  });

  it("ordena asc/desc dejando los vacíos al final", () => {
    expect(applyTable(rows, { sort: { id: "price", dir: "asc" }, columns }).map((r) => r.id)).toEqual(["b", "d", "a", "c"]);
    expect(applyTable(rows, { sort: { id: "price", dir: "desc" }, columns }).map((r) => r.id)).toEqual(["a", "d", "b", "c"]);
    expect(applyTable(rows, { sort: { id: "name", dir: "asc" }, columns }).map((r) => r.name)).toEqual(["Cortina Lino Natural", "Lino lavado arena", "Mantel Algodón", "Terciopelo Oliva"]);
  });

  it("combina filtros con la búsqueda", () => {
    expect(applyTable(rows, { q: "lino", search, filters, values: { kind: ["tela"] } }).map((r) => r.id)).toEqual(["d"]);
  });
});

describe("<DataTable>", () => {
  const bodyNames = () =>
    within(screen.getByRole("table", { name: "Inventario de prueba" }))
      .getAllByRole("row")
      .slice(1)
      .map((tr) => within(tr).getAllByRole("cell")[0]!.textContent);

  it("filtra al escribir en la búsqueda y muestra el estado sin resultados", async () => {
    const user = userEvent.setup();
    render(<DataTable label="Inventario de prueba" rows={rows} columns={columns} getRowId={(r) => r.id} search={{ text: search, placeholder: "Buscar" }} filters={filters} />);
    expect(bodyNames()).toHaveLength(4);
    const box = screen.getByRole("searchbox", { name: "Buscar en inventario de prueba" });
    await user.type(box, "terciopelo");
    expect(bodyNames()).toEqual(["Terciopelo Oliva"]);
    await user.clear(box);
    await user.type(box, "seda");
    expect(screen.queryByRole("table", { name: "Inventario de prueba" })).not.toBeInTheDocument();
    expect(screen.getByText(/sin resultados|ningún resultado|no hay resultados/i)).toBeInTheDocument();
  });

  it("ordena al pulsar el encabezado (asc → desc → original) y expone aria-sort", async () => {
    const user = userEvent.setup();
    render(<DataTable label="Inventario de prueba" rows={rows} columns={columns} getRowId={(r) => r.id} />);
    const header = screen.getByRole("columnheader", { name: /Precio/ });
    expect(header).toHaveAttribute("aria-sort", "none");
    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(bodyNames()).toEqual(["Terciopelo Oliva", "Lino lavado arena", "Cortina Lino Natural", "Mantel Algodón"]);
    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(bodyNames()).toEqual(["Cortina Lino Natural", "Lino lavado arena", "Terciopelo Oliva", "Mantel Algodón"]);
    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "none");
    expect(bodyNames()).toEqual(rows.map((r) => r.name));
  });
});
