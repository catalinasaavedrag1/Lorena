import { expect, type Page } from "@playwright/test";

/** Avanza por los pasos del configurador (escritorio) eligiendo tela cuando haga falta. */
export async function advanceToSummary(page: Page, onStep?: (page: Page) => Promise<void>) {
  for (let i = 0; i < 12; i++) {
    if (onStep) await onStep(page);
    const pick = page.getByRole("button", { name: /^Elegir / });
    if ((await pick.count()) && !(await page.getByText(/^Elegida:/).count())) await pick.first().click();
    const add = page.getByRole("button", { name: /^(Agregar al carro|Solicitar cotización)$/ });
    if (await add.first().isVisible().catch(() => false)) return;
    const next = page.getByRole("button", { name: /^Continuar/ }).filter({ visible: true });
    await expect(next.first()).toBeVisible();
    await next.first().click();
  }
  throw new Error("No se llegó al resumen del configurador");
}
