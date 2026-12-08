"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import type { Db } from "@/domain";
import { useDbStore } from "@/store/db-store";
import { type SessionData, useSessionStore } from "@/store/session-store";

/** Base de datos simulada (reactiva). */
export const useDb = (): Db => useDbStore((s) => s.db);

/** true cuando los datos persistidos ya se cargaron en el navegador. */
export function useHydrated() {
  const db = useDbStore((s) => s.hydrated);
  const session = useSessionStore((s) => s.hydrated);
  return db && session;
}

/** Consulta derivada memorizada sobre la base. */
export function useQuery<T>(fn: (db: Db) => T, deps: unknown[] = []): T {
  const db = useDb();
  // Las dependencias son dinámicas a propósito (lista de quien llama).
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  return useMemo(() => fn(db), [db, ...deps]);
}

export function useSession<T>(selector: (s: SessionData) => T): T {
  return useSessionStore(useShallow((s) => selector(s)));
}

export function useCurrentCustomer() {
  const id = useSessionStore((s) => s.customerId);
  const db = useDb();
  return useMemo(() => db.customers.find((c) => c.id === id), [db, id]);
}

export function useCartCount() {
  return useSessionStore((s) => s.cart.reduce((n, i) => n + (i.kind === "fabric_meter" ? 1 : i.quantity), 0));
}
