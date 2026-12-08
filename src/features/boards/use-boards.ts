"use client";

import { useDb, useHydrated, useSession } from "@/hooks/use-store";
import { useMemo } from "react";
import { boardsOf } from "@/services/boards";

/**
 * Tableros del visitante actual: los del cliente con sesión (simulada) o, sin
 * sesión, los creados como invitado en este navegador.
 */
export function useMyBoards() {
  const db = useDb();
  const hydrated = useHydrated();
  const customerId = useSession((s) => s.customerId);
  const boards = useMemo(() => (hydrated ? boardsOf(db, customerId) : []), [db, customerId, hydrated]);
  const guestBoards = useMemo(() => (hydrated && customerId ? boardsOf(db, undefined) : []), [db, customerId, hydrated]);
  return { boards, guestBoards, customerId, hydrated };
}
