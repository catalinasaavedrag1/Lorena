/** Preferencias del visitante en esta sesión: favoritos, comparador, búsquedas y vistos. */
import type { ID } from "@/domain";
import { getSession, updateSession } from "@/store/session-store";

export type ListKind = "products" | "fabrics";
export const COMPARE_MAX = 4;
const RECENT_MAX = 8;

export function isFavorite(kind: ListKind, id: ID) {
  return getSession().favorites[kind].includes(id);
}

/** Alterna un favorito y devuelve el nuevo estado. */
export function toggleFavorite(kind: ListKind, id: ID) {
  const on = !isFavorite(kind, id);
  updateSession((s) => ({ favorites: { ...s.favorites, [kind]: on ? [id, ...s.favorites[kind]] : s.favorites[kind].filter((x) => x !== id) } }));
  return on;
}

/** Alterna un ítem en el comparador. Devuelve false si se alcanzó el máximo. */
export function toggleCompare(kind: ListKind, id: ID): { ok: boolean; on: boolean } {
  const list = getSession().compare[kind];
  if (list.includes(id)) {
    updateSession((s) => ({ compare: { ...s.compare, [kind]: s.compare[kind].filter((x) => x !== id) } }));
    return { ok: true, on: false };
  }
  if (list.length >= COMPARE_MAX) return { ok: false, on: false };
  updateSession((s) => ({ compare: { ...s.compare, [kind]: [...s.compare[kind], id] } }));
  return { ok: true, on: true };
}

export function clearCompare(kind: ListKind) {
  updateSession((s) => ({ compare: { ...s.compare, [kind]: [] } }));
}

export function rememberSearch(query: string) {
  const q = query.trim();
  if (q.length < 2) return;
  updateSession((s) => ({ recentSearches: [q, ...s.recentSearches.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, RECENT_MAX) }));
}

export function forgetSearch(query: string) {
  updateSession((s) => ({ recentSearches: s.recentSearches.filter((x) => x !== query) }));
}

export function clearSearches() {
  updateSession(() => ({ recentSearches: [] }));
}

export function rememberViewed(productId: ID) {
  updateSession((s) => ({ recentlyViewed: [productId, ...s.recentlyViewed.filter((x) => x !== productId)].slice(0, 12) }));
}
