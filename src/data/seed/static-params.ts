import type { Db } from "@/domain";
import { buildSeedDb } from "./index";

/**
 * Parámetros de las rutas dinámicas que se prerenderizan a partir del catálogo
 * inicial. En el servidor de Next las demás rutas se resuelven a pedido; en la
 * exportación estática (GitHub Pages) lo que se cree en el navegador (pedidos,
 * cotizaciones, tableros, productos nuevos) lo resuelve `RouteFallback`.
 */
let cached: Db | undefined;
const seed = () => (cached ??= buildSeedDb());

/**
 * Next exige al menos un parámetro por ruta; si el catálogo inicial no trae
 * entidades (p. ej. tableros), se prerenderiza un marcador que muestra el estado
 * "no encontrado" y nunca se enlaza.
 */
const unique = <K extends string>(key: K, values: string[]) => {
  const list = [...new Set(values.filter(Boolean))];
  return (list.length ? list : ["_"]).map((v) => ({ [key]: v }) as Record<K, string>);
};

export const staticParams = {
  products: () => unique("slug", seed().products.filter((p) => p.active).map((p) => p.slug)),
  categories: () => unique("slug", seed().categories.filter((c) => c.active && c.kind !== "fabrics" && !c.configuratorId).map((c) => c.slug)),
  fabrics: () => unique("slug", seed().fabrics.map((f) => f.slug)),
  rooms: () => unique("slug", seed().rooms.map((r) => r.slug)),
  collections: () => unique("slug", seed().collections.map((c) => c.slug)),
  guides: () => unique("slug", seed().content.articles.filter((a) => a.kind === "guia").map((a) => a.slug)),
  articles: () => unique("slug", seed().content.articles.filter((a) => a.kind !== "guia").map((a) => a.slug)),
  helpPages: () => unique("slug", seed().content.helpPages.map((p) => p.slug)),
  configurators: () => unique("id", seed().configurators.flatMap((c) => [c.id, c.slug])),
  boards: () => unique("id", seed().boards.map((b) => b.id)),
  orders: () => unique("id", seed().orders.map((o) => o.id)),
  quotes: () => unique("id", seed().quotes.map((q) => q.id)),
  customers: () => unique("id", seed().customers.map((c) => c.id)),
  companies: () => unique("id", seed().companies.map((c) => c.id)),
  workOrders: () => unique("id", seed().workOrders.map((w) => w.id)),
  adminProducts: () => unique("id", ["nuevo", ...seed().products.map((p) => p.id)]),
  adminFabrics: () => unique("id", ["nueva", ...seed().fabrics.map((f) => f.id)]),
  adminConfigurators: () => unique("id", seed().configurators.map((c) => c.id)),
};
