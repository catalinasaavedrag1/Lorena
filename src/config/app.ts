/** Constantes de aplicación (no comerciales). Los valores comerciales viven en Settings. */
export const APP = {
  locale: "es-CL",
  currency: "CLP",
  timeZone: "America/Santiago",
  /** Versión del esquema de datos locales. Cambiarla reinicia los datos de demostración. */
  dbVersion: 7,
  storageKeys: {
    db: "ct.db",
    session: "ct.session",
    drafts: "ct.drafts",
  },
  idb: { name: "ct-media", store: "media", version: 1 },
  /** Latencia simulada de servicios (ms). */
  latency: { fast: 180, normal: 420, slow: 900 },
  pageSize: 12,
  /** Fecha ancla usada para renderizar los datos de demostración en el servidor. */
  seedAnchor: "2026-12-01T12:00:00.000Z",
} as const;
