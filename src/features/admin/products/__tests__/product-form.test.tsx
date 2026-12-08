/**
 * Formulario de producto (UI): crear un producto completo desde el editor y
 * verificar que queda guardado y visible en el catálogo de la tienda.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { emptyProductInput } from "@/services/admin/catalog";
import { productBySlug, productsInCategory } from "@/services/catalog";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { useSessionStore } from "@/store/session-store";
import { ProductForm } from "../product-editor";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace, prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/admin/productos/nuevo",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
  replace.mockClear();
});

describe("<ProductForm> (nuevo)", () => {
  it("valida, crea el producto y lo publica en la tienda", async () => {
    const user = userEvent.setup();
    render(<ProductForm initial={emptyProductInput(getDb())} />);

    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Plaid de prueba UI");
    expect(screen.getByRole("textbox", { name: /Slug/ })).toHaveValue("plaid-de-prueba-ui");
    await user.type(screen.getByRole("textbox", { name: /Bajada/ }), "Plaid liviano creado desde la prueba del formulario.");
    const price = screen.getByRole("spinbutton", { name: /Precio base/ });
    await user.clear(price);
    await user.type(price, "29990");

    // Sin variantes no se puede crear un producto de compra directa.
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(await screen.findByText(/al menos una variante/)).toBeInTheDocument();
    expect(getDb().products.some((p) => p.name === "Plaid de prueba UI")).toBe(false);

    await user.click(screen.getByRole("button", { name: "Agregar variante" }));
    await user.type(screen.getByRole("textbox", { name: "SKU" }), "UI-PLAID-01");
    const stock = screen.getByRole("spinbutton", { name: "Stock" });
    await user.clear(stock);
    await user.type(stock, "6");
    await user.click(screen.getByRole("switch", { name: /Publicado en la tienda/ }));
    await user.click(screen.getByRole("button", { name: "Crear producto" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith(expect.stringMatching(/^\/admin\/productos\/prd/)), { timeout: 3000 });
    const created = productBySlug(getDb(), "plaid-de-prueba-ui")!;
    expect(created).toMatchObject({ name: "Plaid de prueba UI", basePrice: 29990, active: true });
    expect(created.variants[0]).toMatchObject({ sku: "UI-PLAID-01", stock: 6, price: 29990 });
    expect(created.attributes).toEqual({});
    expect(productsInCategory(getDb(), created.categoryId).some((p) => p.id === created.id)).toBe(true);
  });
});
