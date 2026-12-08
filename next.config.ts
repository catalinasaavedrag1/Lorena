import type { NextConfig } from "next";
import { SECTION_REDIRECTS } from "./src/config/redirects";

/**
 * Dos modos de compilación:
 * - Normal (`next build` / `next start`): Cache Components y prerenderizado parcial.
 * - Exportación estática (`STATIC_EXPORT=true`, usado por GitHub Pages): HTML/JS
 *   estático en `out/`, servido bajo `PAGES_BASE_PATH` (p. ej. `/Lorena`). Next no
 *   admite Cache Components ni redirecciones en este modo, así que se omiten.
 */
const staticExport = process.env.STATIC_EXPORT === "true";
const basePath = staticExport ? (process.env.PAGES_BASE_PATH ?? "").replace(/\/$/, "") : "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(staticExport
    ? {
        output: "export",
        basePath,
        trailingSlash: true,
      }
    : {
        cacheComponents: true,
        partialPrefetching: true,
        async redirects() {
          return SECTION_REDIRECTS.map((r) => ({ ...r, permanent: false }));
        },
      }),
};

export default nextConfig;
