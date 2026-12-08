"use client";

import { useSyncExternalStore } from "react";

let current = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer)
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((l) => l());
    }, 60_000);
  return () => {
    listeners.delete(cb);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

function getSnapshot() {
  if (!current) current = Date.now();
  return current;
}

/**
 * Fecha actual segura para la hidratación: `null` en el servidor y en el primer
 * render del cliente; luego la hora del navegador (se refresca cada minuto).
 */
export function useNow(): Date | null {
  const t = useSyncExternalStore(subscribe, getSnapshot, () => 0);
  return t ? new Date(t) : null;
}
