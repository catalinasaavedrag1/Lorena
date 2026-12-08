/**
 * Pruebas de componentes de la tienda: buscador predictivo, carro y ficha de
 * compra. Usan el mismo store simulado que la aplicación.
 */
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { SearchBox } from "@/components/layout/search-box";
import { CartView } from "@/features/cart/cart-view";
import { PurchasePanel, useVariantSelection } from "@/features/product/purchase-panel";
import { addProductToCart } from "@/services/cart";
import { productVariantAvailability } from "@/services/inventory";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { getSession, resetSession, useSessionStore } from "@/store/session-store";
import type { Product } from "@/domain";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  push.mockReset();
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
});

function stockedProduct(): { product: Product; variantId: string } {
  for (const product of getDb().products) {
    if (!product.active || product.commerceMode !== "direct") continue;
    const v = product.variants.find((x) => !x.madeToOrder && x.stock >= 3 && productVariantAvailability(product, x) !== "out_of_stock");
    if (v) return { product, variantId: v.id };
  }
  throw new Error("sin productos");
}

describe("buscador predictivo", () => {
  it("muestra resultados agrupados y navega a la página de resultados con Enter", async () => {
    const user = userEvent.setup();
    render(<SearchBox />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.type(input, "lino");
    const list = await screen.findByRole("listbox");
    expect(within(list).getAllByRole("option").length).toBeGreaterThan(1);
    expect(within(list).getByRole("option", { name: /Ver los \d+ resultados/ })).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(push).toHaveBeenCalledWith("/buscar?q=lino");
    expect(getSession().recentSearches[0]).toBe("lino");
  });
});

describe("carro", () => {
  it("muestra el estado vacío con salidas útiles", () => {
    render(<CartView />);
    expect(screen.getByText("Tu carro está vacío")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Diseñar a medida" })).toHaveAttribute("href", "/a-medida");
  });

  it("lista productos, actualiza cantidades y aplica cupones", async () => {
    const user = userEvent.setup();
    const { product, variantId } = stockedProduct();
    act(() => void addProductToCart(product.id, variantId, 1));
    render(<CartView />);
    expect(screen.getByRole("link", { name: product.name })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Aumentar/i }));
    expect(getSession().cart[0]!.quantity).toBe(2);

    await user.type(screen.getByLabelText("Código de cupón"), "NOEXISTE");
    await user.click(screen.getByRole("button", { name: "Aplicar" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(getSession().couponCode).toBeUndefined();

    const valid = getDb().settings.coupons.find((c) => c.active && (c.minSubtotal ?? 0) <= getSession().cart[0]!.unitPrice * 2);
    if (valid) {
      await user.clear(screen.getByLabelText("Código de cupón"));
      await user.type(screen.getByLabelText("Código de cupón"), valid.code.toLowerCase());
      await user.click(screen.getByRole("button", { name: "Aplicar" }));
      expect(getSession().couponCode).toBe(valid.code);
      expect(screen.getByText(new RegExp(`Descuento \\(${valid.code}\\)`))).toBeInTheDocument();
    }

    await user.click(screen.getByRole("button", { name: "Guardar para después" }));
    expect(getSession().cart).toHaveLength(0);
    expect(screen.getByText(/Guardados para después/)).toBeInTheDocument();
  });
});

function Panel({ product }: { product: Product }) {
  const state = useVariantSelection(product, undefined);
  return <PurchasePanel product={product} state={state} />;
}

describe("panel de compra según el tipo de producto", () => {
  it("compra directa agrega al carro", async () => {
    const user = userEvent.setup();
    const { product } = stockedProduct();
    render(<Panel product={product} />);
    await user.click(screen.getByRole("button", { name: /Agregar al carro/ }));
    expect(getSession().cart.length).toBe(1);
  });

  it("los productos a medida llevan al configurador y los de servicio a cotizar", () => {
    const custom = getDb().products.find((p) => p.active && p.commerceMode === "made_to_measure");
    if (custom) {
      const { unmount } = render(<Panel product={custom} />);
      expect(screen.getByRole("link", { name: /Configurar a medida/ }).getAttribute("href")).toContain(`producto=${custom.id}`);
      expect(screen.queryByRole("button", { name: /Agregar al carro/ })).not.toBeInTheDocument();
      unmount();
    }
    const service = getDb().products.find((p) => p.active && p.commerceMode === "service");
    if (service) {
      render(<Panel product={service} />);
      expect(screen.getByRole("link", { name: /cotizaci/i })).toBeInTheDocument();
    }
  });
});
