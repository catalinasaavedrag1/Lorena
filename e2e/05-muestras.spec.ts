import { expect, fillCheckout, ready, test } from "./fixtures";

test.describe("Flujo 5 · solicitud de muestras", () => {
  test("catálogo de telas → comparación → muestras → solicitud → confirmación → cuenta", async ({ page }) => {
    await page.goto("/telas");
    await ready(page);

    // Comparación de dos telas.
    const compare = page.getByRole("button", { name: /^Comparar / });
    await compare.nth(0).click();
    await compare.nth(1).click();
    await page.getByRole("region", { name: "Comparador de telas" }).getByRole("link", { name: /Comparar \(2\)/ }).click();
    await expect(page).toHaveURL(/\/telas\/comparar/);
    await expect(page.getByRole("table")).toBeVisible();

    // Selección de muestras desde la página de muestras.
    await page.goto("/telas/muestras");
    await ready(page);
    const add = page.getByRole("button", { name: /^Agregar muestra de / });
    await add.nth(0).click();
    await add.nth(1).click();
    const tray = page.getByRole("heading", { name: "Tus muestras" }).locator("xpath=../..");
    await expect(tray.getByText("Sin costo").first()).toBeVisible();
    await tray.getByRole("link", { name: "Solicitar muestras" }).click();

    await expect(page).toHaveURL(/\/checkout\/?$/);
    await fillCheckout(page, { email: "flujo5.demo@example.com", name: "Flujo Cinco" });
    await page.getByRole("button", { name: /Pagar|Solicitar|Confirmar/ }).click();
    await expect(page).toHaveURL(/\/checkout\/confirmacion\/?\?pedido=/, { timeout: 20_000 });
    const number = (await page.getByText(/PED-\d+/).first().textContent())!.match(/PED-\d+/)![0];

    await page.goto("/mi-cuenta/muestras");
    await expect(page.getByText(number).first()).toBeVisible();
  });
});
