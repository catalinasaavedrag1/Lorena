import { expect, type Page } from "@playwright/test";

/** Ingreso simulado del equipo (sin contraseñas): elige a la persona administradora demo. */
export async function staffSignIn(page: Page, name = "Carolina Muñoz") {
  await page.goto("/admin");
  await page.waitForLoadState("networkidle");
  const person = page.getByRole("button", { name });
  if (await person.isVisible().catch(() => false)) await person.click();
  await expect(page.getByText(/Administración \(simulado\)|Resumen/).first()).toBeVisible();
}

/** Prepara y envía un presupuesto con dos alternativas desde el editor de versiones. */
export async function sendQuoteWithAlternatives(page: Page) {
  await page.getByRole("tab", { name: "Presupuesto" }).click();
  await page.getByRole("button", { name: /^Crear versión \d+/ }).click();
  const fill = async (n: number, desc: string, qty: string, price: string) => {
    await page.getByLabel(`Descripción (línea ${n})`).fill(desc);
    await page.getByLabel(`Cantidad (línea ${n})`).fill(qty);
    await page.getByLabel(`Precio unitario neto (línea ${n})`).fill(price);
  };
  await page.getByLabel("Tela de la línea 1").selectOption({ index: 1 });
  await fill(1, "Tela de tapicería", "6", "15000");
  await fill(2, "Retapizado completo con cambio de espuma", "1", "180000");
  await page.getByRole("button", { name: /^Duplicar A/ }).click();
  await fill(2, "Retapizado completo con espuma de alta densidad", "1", "220000");
  await page.getByRole("button", { name: "Guardar" }).click();
  await page.getByRole("button", { name: "Enviar al cliente" }).click();
  await expect(page.getByText(/Última versión enviada: v\d+/)).toBeVisible({ timeout: 15_000 });
}
