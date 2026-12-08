import { expect, test as base, type Page } from "@playwright/test";

/**
 * Cada prueba parte de datos demostrativos limpios (localStorage vacío) y
 * falla si aparecen errores de consola o de hidratación.
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await use(errors);
      expect(errors, "errores de consola").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Espera a que la tienda cargue los datos persistidos (fin del esqueleto). */
export async function ready(page: Page) {
  await page.waitForLoadState("networkidle");
}

export async function fillCheckout(page: Page, opts: { email: string; name?: string; pickup?: boolean }) {
  await page.getByLabel("Nombre y apellido").fill(opts.name ?? "Cliente Demo");
  await page.getByLabel("Correo electrónico").fill(opts.email);
  await page.getByLabel("Teléfono").fill("+56 9 1234 5678");
  if (opts.pickup) {
    // Un abono de cotización no requiere entrega: la opción puede no existir.
    const pickup = page.getByText("Retiro en taller");
    if (await pickup.isVisible().catch(() => false)) await pickup.click();
  } else {
    const street = page.getByLabel("Calle");
    if (await street.isVisible()) {
      await street.fill("Los Aromos");
      await page.getByLabel("Número").fill("123");
      await page.getByLabel("Región").selectOption("Región Metropolitana");
      await page.getByLabel("Comuna").selectOption("Ñuñoa");
    }
  }
  await page.getByRole("checkbox", { name: /Acepto/ }).click();
}
