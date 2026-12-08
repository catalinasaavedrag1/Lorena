/**
 * Tableros de inspiración: crear, agregar (también desde «Guardar en tablero»),
 * reordenar, subtotal referencial y paso de productos al carro.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { DEMO_CUSTOMER_ID, signInDemo } from "@/services/customers";
import { addToBoard, boardById, boardSubtotal, boardsOf, createBoard, moveBoardItem, removeFromBoard } from "@/services/boards";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { getSession, resetSession } from "@/store/session-store";
import { AddToBoardButton } from "../add-to-board-button";
import { addBoardProductsToCart, boardCartCandidates } from "../board-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }), usePathname: () => "/tableros", useSearchParams: () => new URLSearchParams() }));

function fixedProduct() {
  const p = getDb().products.find((x) => x.active && x.commerceMode === "direct" && x.priceMode === "fixed" && x.variants.some((v) => v.stock > 2 && !v.madeToOrder))!;
  return { product: p, variant: p.variants.find((v) => v.stock > 2 && !v.madeToOrder)! };
}

beforeEach(() => {
  replaceDb(buildSeedDb(new Date().toISOString()), { save: false });
  useDbStore.setState({ hydrated: true });
  resetSession();
});

describe("tableros (servicios)", () => {
  it("crea, agrega sin duplicar, reordena, quita y calcula el subtotal", () => {
    const db = getDb();
    const { product, variant } = fixedProduct();
    const fabric = db.fabrics.find((f) => f.active)!;
    const board = createBoard({ name: "  Comedor  ", customerId: DEMO_CUSTOMER_ID });
    expect(board.name).toBe("Comedor");
    expect(boardsOf(getDb(), DEMO_CUSTOMER_ID).map((b) => b.id)).toContain(board.id);

    expect(addToBoard(board.id, { kind: "product", refId: product.id, variantId: variant.id })).toBe(true);
    expect(addToBoard(board.id, { kind: "product", refId: product.id, variantId: variant.id })).toBe(false);
    expect(addToBoard(board.id, { kind: "fabric", refId: fabric.id, variantId: fabric.variants[0]!.id })).toBe(true);
    expect(addToBoard(board.id, { kind: "color", hex: "#B5654A", label: "Terracota" })).toBe(true);
    expect(addToBoard(board.id, { kind: "note", text: "Medir la mesa" })).toBe(true);

    let b = boardById(getDb(), board.id)!;
    expect(b.items.map((i) => i.kind)).toEqual(["product", "fabric", "color", "note"]);

    // Reordenar con los botones accesibles (antes / después).
    moveBoardItem(board.id, b.items[3]!.id, -1);
    b = boardById(getDb(), board.id)!;
    expect(b.items.map((i) => i.kind)).toEqual(["product", "fabric", "note", "color"]);
    moveBoardItem(board.id, b.items[0]!.id, -1); // fuera de rango: sin cambios
    expect(boardById(getDb(), board.id)!.items.map((i) => i.kind)).toEqual(["product", "fabric", "note", "color"]);

    // Subtotal: producto a su precio + tela por 1 metro; colores y notas no suman.
    const sub = boardSubtotal(getDb(), boardById(getDb(), board.id)!);
    expect(sub.priced).toBe(2);
    expect(sub.total).toBe(variant.price + fabric.pricePerMeter);

    removeFromBoard(board.id, b.items.find((i) => i.kind === "note")!.id);
    expect(boardById(getDb(), board.id)!.items).toHaveLength(3);
  });

  it("pasa al carro solo los productos de precio fijo", () => {
    const { product, variant } = fixedProduct();
    const fabric = getDb().fabrics.find((f) => f.active)!;
    const board = createBoard({ name: "Living" });
    addToBoard(board.id, { kind: "product", refId: product.id, variantId: variant.id });
    addToBoard(board.id, { kind: "fabric", refId: fabric.id, variantId: fabric.variants[0]!.id });
    addToBoard(board.id, { kind: "color", hex: "#5C6343" });
    const items = boardById(getDb(), board.id)!.items;
    expect(boardCartCandidates(getDb(), items)).toHaveLength(1);
    const r = addBoardProductsToCart(getDb(), items);
    expect(r.added).toEqual([product.name]);
    expect(getSession().cart).toHaveLength(1);
    expect(getSession().cart[0]).toMatchObject({ kind: "product", productId: product.id, variantId: variant.id });
  });
});

describe("«Guardar en tablero»", () => {
  it("agrega a un tablero existente y crea uno nuevo desde el botón", async () => {
    signInDemo();
    const user = userEvent.setup();
    render(<AddToBoardButton item={{ kind: "color", hex: "#B5654A", label: "Terracota prueba" }} />);
    await user.click(screen.getByRole("button", { name: "Guardar Terracota prueba en un tablero" }));
    const list = await screen.findByRole("list", { name: "Tableros" });
    await user.click(within(list).getByRole("button", { name: /Mi dormitorio/ }));
    expect(boardById(getDb(), "brd_dormitorio")!.items.some((i) => i.kind === "color" && i.hex === "#B5654A")).toBe(true);

    await user.click(screen.getByRole("button", { name: /Terracota prueba: guardado en tablero/ }));
    await user.type(await screen.findByLabelText("O crea un tablero nuevo"), "Paleta terraza");
    await user.click(screen.getByRole("button", { name: "Crear" }));
    const created = boardsOf(getDb(), DEMO_CUSTOMER_ID).find((b) => b.name === "Paleta terraza");
    expect(created?.items).toHaveLength(1);
    expect(created?.items[0]).toMatchObject({ kind: "color", hex: "#B5654A", label: "Terracota prueba" });
  });

  it("sin sesión crea tableros de invitado", async () => {
    const user = userEvent.setup();
    render(<AddToBoardButton item={{ kind: "note", text: "Idea de invitado" }} label="nota" />);
    await user.click(screen.getByRole("button", { name: "Guardar nota en un tablero" }));
    expect(await screen.findByText(/Sin sesión: se guarda como invitado/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Crea tu primer tablero"), "Ideas");
    await user.click(screen.getByRole("button", { name: "Crear" }));
    const guest = boardsOf(getDb(), undefined);
    expect(guest).toHaveLength(1);
    expect(guest[0]!.items[0]).toMatchObject({ kind: "note", text: "Idea de invitado" });
  });
});
