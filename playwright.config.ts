import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas de extremo a extremo de los 7 flujos principales.
 * - `npm run e2e`: requiere `npm run build`; levanta `next start` en el puerto 3200.
 * - `npm run e2e:pages`: requiere `npm run build:pages` (con `PAGES_BASE_PATH`) y
 *   sirve `out/` como GitHub Pages en el puerto 3300.
 * En ambos casos reutiliza el servidor si ya está arriba.
 */
const STATIC = process.env.E2E_STATIC === "true";
const PORT = Number(process.env.E2E_PORT ?? (STATIC ? 3300 : 3200));
const BASE_PATH = STATIC ? (process.env.PAGES_BASE_PATH ?? "").replace(/\/$/, "") : "";

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 2,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}${BASE_PATH}`,
    locale: "es-CL",
    timezoneId: "America/Santiago",
    trace: "off",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } }, grepInvert: /@mobile/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
  ],
  webServer: {
    command: STATIC ? `node scripts/serve-static.mjs out` : `npx next start -p ${PORT}`,
    env: { PORT: String(PORT), PAGES_BASE_PATH: BASE_PATH },
    url: `http://localhost:${PORT}${BASE_PATH}/`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
