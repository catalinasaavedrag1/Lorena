const DAY = 86_400_000;

export function addDays(base: Date | string, days: number): Date {
  const d = typeof base === "string" ? new Date(base) : new Date(base.getTime());
  return new Date(d.getTime() + days * DAY);
}

/** Suma días hábiles (lunes a viernes). */
export function addBusinessDays(base: Date | string, days: number): Date {
  let d = typeof base === "string" ? new Date(base) : new Date(base.getTime());
  let added = 0;
  while (added < days) {
    d = new Date(d.getTime() + DAY);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) added++;
  }
  return d;
}

export function isoDay(d: Date | string): string {
  return (typeof d === "string" ? new Date(d) : d).toISOString().slice(0, 10);
}

export function daysBetween(a: Date | string, b: Date | string): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / DAY);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function startOfWeek(d: Date): Date {
  const copy = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const wd = (copy.getUTCDay() + 6) % 7; // lunes = 0
  return addDays(copy, -wd);
}

export function startOfMonth(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
