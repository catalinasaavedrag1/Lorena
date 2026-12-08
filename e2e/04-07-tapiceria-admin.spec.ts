import path from "node:path";
import { expect, fillCheckout, ready, test } from "./fixtures";
import { sendQuoteWithAlternatives, staffSignIn } from "./admin-helpers";

const photo = path.join(__dirname, "assets", "mueble.png");

test.describe("Flujos 4 y 7 · retapizado de sofá con gestión administrativa", () => {
  test("solicitud → admin → alternativas → envío → aprobación → abono → orden de trabajo → seguimiento", async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/tapiceria");
    await ready(page);
    await page.getByRole("link", { name: /Cotizar tapicería/ }).first().click();
    await expect(page).toHaveURL(/\/tapiceria\/cotizar/);
    await ready(page);

    const panel = page.locator("section#uph-panel");
    const primary = async () => {
      const editor = panel.locator('li button:has-text("Siguiente:"), li button:has-text("Guardar mueble")');
      if (await editor.count()) await editor.first().click();
      else await panel.locator('button:has-text("Continuar:"), button:has-text("Enviar solicitud")').last().click();
    };

    // Mueble: sofá (tipo por defecto) → medidas → fotos → estado → trabajo → tela.
    await primary();
    await primary();
    await panel.locator("input[type=file]").first().setInputFiles(photo);
    await expect(panel.getByRole("img").first()).toBeVisible();
    await primary();
    await primary();
    await primary();
    await page.getByRole("button", { name: /^Elegir / }).first().click();
    await primary();

    // Logística y datos de contacto.
    await primary();
    await page.selectOption("#uph-contact-comuna", "Providencia");
    await page.fill("#uph-contact-address", "Av. Ejemplo 456, depto 21");
    await primary();
    await page.fill("#uph-contact-name", "Paula Flujo");
    await page.fill("#uph-contact-email", "flujo4.demo@example.com");
    await page.fill("#uph-contact-phone", "+56 9 1234 5678");
    await primary();
    await expect(panel.getByText(/referencia/i).first()).toBeVisible();
    await primary();

    await expect(page.locator("#uph-confirm-title")).toBeVisible({ timeout: 20_000 });
    const number = (await page.getByText(/COT-\d{4}-\d+/).first().textContent())!.match(/COT-\d{4}-\d+/)![0];
    await page.getByRole("link", { name: "Ver mi solicitud" }).click();
    await expect(page).toHaveURL(/\/mi-cuenta\/cotizaciones\//);
    const quoteUrl = page.url();
    await expect(page.getByText(number).first()).toBeVisible();

    // Flujo 7 · administración: bandeja → revisión → alternativas → envío.
    await staffSignIn(page);
    await page.goto("/admin/cotizaciones");
    await page.getByRole("link", { name: new RegExp(number) }).first().click();
    await expect(page).toHaveURL(/\/admin\/cotizaciones\//);
    await expect(page.getByText("Sofá", { exact: false }).first()).toBeVisible();
    await sendQuoteWithAlternatives(page);

    // Cliente: ve las alternativas, aprueba B y paga el abono (simulado).
    await page.goto(quoteUrl);
    await ready(page);
    // Sin aprobación, el abono no se puede pagar.
    await expect(page.getByRole("button", { name: /Pagar abono/ })).toBeDisabled();
    await page.getByRole("button", { name: "Aprobar alternativa B" }).click();
    await page.getByRole("dialog").getByRole("checkbox", { name: /Acepto el presupuesto/ }).click();
    await page.getByRole("button", { name: "Confirmar aprobación" }).click();
    await page.getByRole("button", { name: /Pagar abono/ }).click();
    await expect(page).toHaveURL(/\/checkout\/?$/);
    await fillCheckout(page, { email: "flujo4.demo@example.com", name: "Paula Flujo", pickup: true });
    await page.getByRole("button", { name: /Pagar/ }).click();
    await expect(page).toHaveURL(/\/checkout\/confirmacion\/?\?pedido=/, { timeout: 20_000 });

    // La orden de trabajo aparece en producción y se avanza una etapa.
    await page.goto(quoteUrl);
    const ot = (await page.getByText(/\bOT-\d{4}\b/).first().textContent())!.match(/\bOT-\d{4}\b/)![0];
    await page.goto("/admin/produccion");
    await page.getByRole("link", { name: new RegExp(ot) }).first().click();
    const advance = page.getByRole("button", { name: /^Avanzar a «/ });
    const nextStage = (await advance.textContent())!.match(/«(.+)»/)![1];
    await advance.click();

    // Seguimiento visible para el cliente.
    await page.goto(quoteUrl);
    await ready(page);
    await expect(page.getByText(nextStage).first()).toBeVisible();
  });
});
