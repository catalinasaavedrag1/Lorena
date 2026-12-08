import { expect, fillCheckout, ready, test } from "./fixtures";
import { advanceToSummary } from "./helpers-configurator";

test.describe("Flujo 2 · cortina personalizada", () => {
  test("tipo → medidas → tela → terminaciones → cálculo → carro → pedido en la cuenta", async ({ page }) => {
    await page.goto("/a-medida");
    await ready(page);
    await page.locator('main a[href$="/a-medida/cortinas"], main a[href$="/a-medida/cortinas/"]').first().click();
    await expect(page).toHaveURL(/\/a-medida\/cortinas/);
    await ready(page);

    await advanceToSummary(page, async (p) => {
      if (await p.locator("#cfg-railWidth").isVisible().catch(() => false)) {
        await p.locator("#cfg-windowWidth").fill("160");
        await p.locator("#cfg-railWidth").fill("190");
        await p.locator("#cfg-railToFloor").fill("245");
      }
    });

    // Cálculo: el resumen muestra medidas derivadas y el desglose del precio.
    await expect(page.getByRole("heading", { name: "Medidas y consumo calculados" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Desglose del precio estimado" })).toBeVisible();
    await page.getByRole("button", { name: "Agregar al carro" }).click();
    await expect(page.getByText("Cada configuración se agrega como un producto distinto.")).toBeVisible();

    await page.getByRole("link", { name: "Ver carro" }).first().click();
    await expect(page).toHaveURL(/\/carrito/);
    await expect(page.getByText("Hecho a medida")).toBeVisible();
    await expect(page.getByRole("link", { name: /Editar configuración/ })).toBeVisible();
    await page.getByRole("button", { name: /Continuar al pago/ }).click();
    await fillCheckout(page, { email: "flujo2.demo@example.com", name: "Flujo Dos" });
    await expect(page.getByText(/Pagas hoy/).first()).toBeVisible();
    await page.getByRole("button", { name: /Pagar/ }).click();
    await expect(page).toHaveURL(/\/checkout\/confirmacion\/?\?pedido=/, { timeout: 20_000 });

    await page.getByRole("link", { name: "Seguir mi pedido" }).click();
    await expect(page).toHaveURL(/\/mi-cuenta\/pedidos\//);
    await expect(page.getByText(/\bOT-\d+/).first()).toBeVisible();
  });

  test("una cortina fuera de rango pasa a cotización", async ({ page }) => {
    await page.goto("/a-medida/cortinas");
    await ready(page);
    await advanceToSummary(page, async (p) => {
      if (await p.locator("#cfg-railWidth").isVisible().catch(() => false)) {
        await p.locator("#cfg-windowWidth").fill("440");
        await p.locator("#cfg-railWidth").fill("480");
      }
    });
    await expect(page.getByText("Esta configuración requiere revisión técnica")).toBeVisible();
    await expect(page.getByRole("button", { name: "Agregar al carro" })).toHaveCount(0);
  });
});
