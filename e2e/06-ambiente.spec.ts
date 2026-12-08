import { expect, fillCheckout, ready, test } from "./fixtures";

test.describe("Flujo 6 · compra por ambiente", () => {
  test("ambiente → piezas interactivas → personalización → carro → checkout", async ({ page }) => {
    await page.goto("/ambientes");
    await ready(page);
    // Elige un ambiente que tenga piezas para comprar y piezas para personalizar.
    const hrefs = [...new Set(await page.locator('main a[href*="/ambientes/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")!)))];
    let found = false;
    for (const href of hrefs) {
      await page.goto(href);
      await ready(page);
      if ((await page.getByRole("link", { name: "Configurar", exact: true }).count()) && (await page.getByRole("button", { name: /^Agregar al carro\s*: .+/ }).count())) {
        found = true;
        break;
      }
    }
    expect(found, "un ambiente con piezas a medida y de compra directa").toBe(true);

    // Punto interactivo: abre el detalle y agrega la pieza al carro.
    const spot = page.getByRole("button", { name: /Ver detalles$/ }).first();
    await spot.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const addInSpot = dialog.getByRole("button", { name: /al carro$/ });
    if (await addInSpot.count()) await addInSpot.first().click();
    else await page.keyboard.press("Escape");

    // Compra del look completo disponible.
    await page.getByRole("button", { name: /Agregar todo lo disponible al carro/ }).click();
    await expect(page.getByRole("link", { name: /Carro de compras, \d+ productos/ })).toBeVisible();

    // Personalización: la pieza a medida del ambiente abre su configurador.
    await page.getByRole("link", { name: "Configurar", exact: true }).first().click();
    await expect(page).toHaveURL(/\/a-medida\/[a-z]+/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/carrito");
    await expect(page.getByRole("heading", { level: 1, name: "Tu carro" })).toBeVisible();
    await page.getByRole("button", { name: /Continuar al pago/ }).click();
    await fillCheckout(page, { email: "flujo6.demo@example.com", name: "Flujo Seis" });
    await page.getByRole("button", { name: /Pagar/ }).click();
    await expect(page).toHaveURL(/\/checkout\/confirmacion\/?\?pedido=/, { timeout: 20_000 });
  });
});
