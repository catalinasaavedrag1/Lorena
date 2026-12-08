"use client";

import { useSyncExternalStore } from "react";

/**
 * Fecha local de hoy (YYYY-MM-DD) leída sólo en el cliente. En el servidor y
 * durante la hidratación devuelve null, así los cálculos relativos a "hoy"
 * nunca se hacen en el prerender.
 */
let cached: string | null = null;
const subscribe = () => () => {};
const pad = (n: number) => String(n).padStart(2, "0");
const clientSnapshot = () => {
  if (!cached) {
    const d = new Date();
    cached = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  return cached;
};
const serverSnapshot = () => null;

export function useToday(): string | null {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
}
