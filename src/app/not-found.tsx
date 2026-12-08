import { RouteFallback } from "@/features/routing/route-fallback";

/**
 * Direcciones sin página. En la exportación estática (GitHub Pages) también
 * resuelve las rutas de lo creado en el navegador; ver `RouteFallback`. El
 * título de la pestaña lo define `RouteFallback` según la ruta reconocida.
 */
export default function NotFound() {
  return <RouteFallback />;
}
