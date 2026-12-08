/**
 * Categorías que tienen su propia sección. En `next start` se aplican como
 * redirecciones del servidor; en la exportación estática las aplica
 * `RouteFallback` en el navegador.
 */
export const SECTION_REDIRECTS: ReadonlyArray<{ source: string; destination: string }> = [
  { source: "/categoria/telas", destination: "/telas" },
  { source: "/categoria/a-medida", destination: "/a-medida" },
  { source: "/categoria/tapiceria-servicios", destination: "/tapiceria" },
];
