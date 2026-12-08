import { expect, fillCheckout, ready, test } from "./fixtures";

test.describe("Flujo 1 · compra tradicional", () => {
  test("home → categoría → producto → variante → carro → checkout → confirmación → historial", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await page.getByRole("region", { name: "Categorías" }).getByRole("link", { name: "Dormitorio" }).click();
    await expect(page).toHaveURL(/\/categoria\/dormitorio/);
    await expect(page.getByRole("heading", { level: 1, name: "Dormitorio" })).toBeVisible();

    // Filtra a compra directa abriendo un producto con variantes.
    await page.goto("/categoria/sabanas");
    await ready(page);
    await page.getByRole("article").filter({ hasNotText: /A medida|Cotización/ }).first().getByRole("link").first().click();
    await expect(page).toHaveURL(/\/producto\//);
    await ready(page);

    // Elige otra medida si existe y agrega al carro.
    const sizes = page.getByRole("group", { name: /Medida/ }).getByRole("button");
    if ((await sizes.count()) > 1) await sizes.nth(1).click();
    const name = (await page.getByRole("heading", { level: 1 }).textContent())!.trim();
    await page.getByRole("button", { name: "Agregar al carro" }).click();
    await expect(page.getByText("Agregado al carro")).toBeVisible();

    await page.getByRole("link", { name: /Carro de compras/ }).click();
    await expect(page).toHaveURL(/\/carrito/);
    await expect(page.getByRole("link", { name })).toBeVisible();
    await page.getByRole("button", { name: /Continuar al pago/ }).click();

    await expect(page).toHaveURL(/\/checkout\/?$/);
    await page.getByRole("button", { name: /Pagar/ }).click();
    await expect(page.getByText("Revisa los campos marcados en el formulario.")).toBeVisible();
    await fillCheckout(page, { email: "flujo1.demo@example.com", name: "Flujo Uno" });
    await page.getByRole("button", { name: /Pagar/ }).click();

    await expect(page).toHaveURL(/\/checkout\/confirmacion\/?\?pedido=/, { timeout: 20_000 });
    const number = (await page.getByText(/PED-\d+/).first().textContent())!.match(/PED-\d+/)![0];
    await expect(page.getByText(/No se realizó ningún cobro real/)).toBeVisible();

    await page.getByRole("link", { name: "Seguir mi pedido" }).click();
    await expect(page).toHaveURL(/\/mi-cuenta\/pedidos\//);
    await expect(page.getByText(number).first()).toBeVisible();
    await page.goto("/mi-cuenta/pedidos");
    await expect(page.getByText(number).first()).toBeVisible();
  });

  test("carro y menú móvil @mobile", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await page.getByRole("button", { name: /Abrir menú/ }).click();
    const drawer = page.getByRole("dialog");
    await drawer.getByRole("button", { name: "Cortinas" }).click();
    await drawer.getByRole("link", { name: /Ver todo/ }).first().click();
    await expect(page).toHaveURL(/\/categoria\/cortinas/);
  });
});
