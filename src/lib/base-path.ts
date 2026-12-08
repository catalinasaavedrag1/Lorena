/** Prefijo de publicación (p. ej. `/Lorena` en GitHub Pages; vacío en `next start`). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Para `<a href>` nativos: `next/link` y el router ya agregan el prefijo solos. */
export const withBasePath = (href: string) => (href.startsWith("/") ? `${BASE_PATH}${href}` : href);

/** Ruta interna de la app a partir de `location.pathname` (sin prefijo ni barra final). */
export function appPathname(pathname: string) {
  const inner = BASE_PATH && pathname.startsWith(BASE_PATH) ? pathname.slice(BASE_PATH.length) : pathname;
  return inner.length > 1 ? inner.replace(/\/+$/, "") || "/" : "/";
}
