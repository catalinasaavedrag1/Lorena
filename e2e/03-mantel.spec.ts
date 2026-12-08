import { expect, ready, test } from "./fixtures";
import { advanceToSummary } from "./helpers-configurator";

test.describe("Flujo 3 · mantel personalizado", () => {
  test("forma → medidas → caída → medida terminada → tela → terminaciones → precio → carro", async ({ page }) => {
    await page.goto("/a-medida/manteles");
    await ready(page);
    await advanceToSummary(page, async (p) => {
      if (await p.locator("#cfg-drop").isVisible().catch(() => false)) {
        await p.locator("#cfg-length").fill("180");
        await p.locator("#cfg-width").fill("90");
        await p.locator("#cfg-drop").fill("25");
        // Medida terminada = mesa + 2 × caída.
        await expect(p.getByText(/230\s*(cm)?\s*×\s*140/).first()).toBeVisible();
      }
    });
    await expect(page.getByText(/230\s*(cm)?\s*×\s*140/).first()).toBeVisible();
    await expect(page.getByText(/Medida de corte/).first()).toBeVisible();
    await page.getByRole("button", { name: "Agregar al carro" }).click();
    await page.goto("/carrito");
    await expect(page.getByText("Hecho a medida")).toBeVisible();
    await page.getByRole("button", { name: /Ver especificaciones/ }).click();
    await expect(page.getByText(/230/).first()).toBeVisible();
  });
});
