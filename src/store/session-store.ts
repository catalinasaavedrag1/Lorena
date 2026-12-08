/**
 * Estado de la sesión del navegador: cliente identificado (simulado), carrito,
 * favoritos, comparador, búsquedas recientes y rol de administración simulado.
 * No contiene contraseñas ni datos de pago.
 */
import { create } from "zustand";
import type { CartItem, ID, StaffRole } from "@/domain";
import { APP } from "@/config/app";
import { debounce, flushOnPageHide, readPersisted, removePersisted, writePersisted } from "./persistence";

export interface SessionData {
  customerId?: ID;
  /** Rol simulado del panel de administración. No es un mecanismo de seguridad. */
  staffId?: ID;
  staffRole?: StaffRole;
  cart: CartItem[];
  savedForLater: CartItem[];
  couponCode?: string;
  favorites: { products: ID[]; fabrics: ID[] };
  compare: { products: ID[]; fabrics: ID[] };
  recentSearches: string[];
  recentlyViewed: ID[];
  /** Último pedido confirmado (para la página de confirmación). */
  lastOrderId?: ID;
}

export const emptySession = (): SessionData => ({
  cart: [],
  savedForLater: [],
  favorites: { products: [], fabrics: [] },
  compare: { products: [], fabrics: [] },
  recentSearches: [],
  recentlyViewed: [],
});

interface SessionState extends SessionData {
  hydrated: boolean;
}

const SESSION_VERSION = 2;

export const useSessionStore = create<SessionState>(() => ({ ...emptySession(), hydrated: false }));

const persist = debounce((data: SessionData) => writePersisted(APP.storageKeys.session, SESSION_VERSION, data), 150);

function snapshot(): SessionData {
  const { hydrated: _h, ...data } = useSessionStore.getState();
  void _h;
  return data;
}

export const getSession = () => useSessionStore.getState();

export function updateSession(recipe: (s: SessionData) => Partial<SessionData>) {
  useSessionStore.setState((s) => recipe(s));
  persist(snapshot());
}

let listening = false;
export function hydrateSession() {
  if (useSessionStore.getState().hydrated) return;
  const stored = readPersisted<SessionData>(APP.storageKeys.session, SESSION_VERSION);
  useSessionStore.setState({ ...emptySession(), ...(stored ?? {}), hydrated: true });
  if (!listening && typeof window !== "undefined") {
    listening = true;
    flushOnPageHide(persist.flushPending);
    window.addEventListener("storage", (event) => {
      if (event.key !== APP.storageKeys.session) return;
      const fresh = readPersisted<SessionData>(APP.storageKeys.session, SESSION_VERSION);
      useSessionStore.setState({ ...emptySession(), ...(fresh ?? {}) });
    });
  }
}

export function resetSession({ keepStaff = false } = {}) {
  const { staffId, staffRole } = useSessionStore.getState();
  removePersisted(APP.storageKeys.session);
  // setState mezcla: las claves opcionales ausentes en emptySession() deben limpiarse explícitamente.
  useSessionStore.setState({ ...emptySession(), customerId: undefined, couponCode: undefined, lastOrderId: undefined, staffId: keepStaff ? staffId : undefined, staffRole: keepStaff ? staffRole : undefined, hydrated: true });
  persist.flush(snapshot());
}
