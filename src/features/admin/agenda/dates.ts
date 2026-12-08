"use client";

import { useSyncExternalStore } from "react";
import { addDays, isoDay, startOfMonth, startOfWeek } from "@/lib/dates";
import { formatDate } from "@/lib/format";

/**
 * "Hoy" del navegador, leído después de la hidratación.
 * En el servidor (y en el primer render de hidratación) devuelve null, de modo
 * que ningún cálculo relativo a la fecha actual se haga durante el prerender.
 */
let cachedNow: string | null = null;
const subscribe = () => () => {};
const clientSnapshot = () => (cachedNow ??= new Date().toISOString());
const serverSnapshot = () => null;

export function useNowIso(): string | null {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
}

/** Fecha de hoy (YYYY-MM-DD) o null mientras no hay cliente. */
export function useTodayIso(): string | null {
  const now = useNowIso();
  return now ? now.slice(0, 10) : null;
}

export const WEEKDAYS_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Días (YYYY-MM-DD) de la semana lunes–domingo que contiene `day`. */
export function weekDays(day: string): string[] {
  const start = startOfWeek(new Date(`${day}T12:00:00Z`));
  return Array.from({ length: 7 }, (_, i) => isoDay(addDays(start, i)));
}

/** Celdas del mes (semanas completas, lunes a domingo) que contiene `day`. */
export function monthGrid(day: string): string[] {
  const first = startOfMonth(new Date(`${day}T12:00:00Z`));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
  const start = startOfWeek(first);
  const end = addDays(startOfWeek(last), 6);
  const cells: string[] = [];
  for (let cursor = start; cursor <= end; cursor = addDays(cursor, 1)) cells.push(isoDay(cursor));
  return cells;
}

export const shiftDay = (day: string, days: number) => isoDay(addDays(`${day}T12:00:00Z`, days));

export function shiftMonth(day: string, months: number) {
  const d = new Date(`${day}T12:00:00Z`);
  return isoDay(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1, 12)));
}

export const monthLabel = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export const dayNumber = (day: string) => Number(day.slice(8, 10));
export const sameMonth = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7);
/** Día de la semana: 0 = domingo … 6 = sábado. */
export const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();

/** Etiqueta corta "lun 8 dic". */
export function shortDayLabel(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  const wd = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"][d.getUTCDay()];
  return `${wd} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]!.slice(0, 3)}`;
}

/** Diferencia en días entre dos fechas YYYY-MM-DD (b − a). */
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

/** Formatea una fecha `YYYY-MM-DD` sin desplazarla por la zona horaria (a mediodía UTC). */
export const formatDay = (day: string | undefined | null) => formatDate(day ? `${day.slice(0, 10)}T12:00:00Z` : day);
