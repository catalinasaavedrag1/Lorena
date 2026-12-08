"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { cn } from "@/lib/cn";
import { WEEKDAYS_SHORT, dayNumber, monthGrid, monthLabel, sameMonth, shiftDay, shiftMonth, shortDayLabel, weekDays } from "./dates";

export type CalendarView = "week" | "month";

/** Rango visible (inclusive) para una vista y un día ancla. */
export function calendarRange(view: CalendarView, anchor: string): { from: string; to: string; days: string[] } {
  const days = view === "week" ? weekDays(anchor) : monthGrid(anchor);
  return { from: days[0]!, to: days[days.length - 1]!, days };
}

/** Barra de navegación del calendario (anterior/siguiente/hoy y vista). */
export function CalendarToolbar({ view, onView, anchor, onAnchor, today, children }: { view: CalendarView; onView: (v: CalendarView) => void; anchor: string; onAnchor: (d: string) => void; today: string; children?: ReactNode }) {
  const days = weekDays(anchor);
  const title = view === "week" ? `${shortDayLabel(days[0]!)} – ${shortDayLabel(days[6]!)}` : monthLabel(anchor);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1">
        <IconButton label={view === "week" ? "Semana anterior" : "Mes anterior"} tone="outline" size="sm" onClick={() => onAnchor(view === "week" ? shiftDay(anchor, -7) : shiftMonth(anchor, -1))}>
          <ChevronLeft />
        </IconButton>
        <IconButton label={view === "week" ? "Semana siguiente" : "Mes siguiente"} tone="outline" size="sm" onClick={() => onAnchor(view === "week" ? shiftDay(anchor, 7) : shiftMonth(anchor, 1))}>
          <ChevronRight />
        </IconButton>
        <Button variant="ghost" size="sm" onClick={() => onAnchor(today)}>
          Hoy
        </Button>
      </div>
      <h2 className="min-w-44 font-sans text-[15px] font-semibold first-letter:uppercase" aria-live="polite">
        {title}
      </h2>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {children}
        <Segmented
          label="Vista del calendario"
          value={view}
          onChange={(v) => onView(v as CalendarView)}
          options={[
            { value: "week", label: "Semana" },
            { value: "month", label: "Mes" },
          ]}
        />
      </div>
    </div>
  );
}

/**
 * Cuadrícula semanal o mensual. `renderDay` devuelve los elementos del día;
 * en la vista mensual se muestran como lista compacta (y en móvil, como
 * agenda de días con actividad).
 */
export function CalendarGrid({
  view,
  anchor,
  today,
  renderDay,
  dayNote,
  canAct,
  onDayAction,
  dayActionLabel,
  label,
}: {
  view: CalendarView;
  anchor: string;
  today: string;
  renderDay: (day: string, compact: boolean) => ReactNode[];
  /** Texto bajo el número de día (p. ej. "Cerrado"). */
  dayNote?: (day: string) => string | undefined;
  /** Si devuelve false se oculta la acción del día (p. ej. domingo cerrado). */
  canAct?: (day: string) => boolean;
  onDayAction?: (day: string) => void;
  dayActionLabel?: (day: string) => string;
  label: string;
}) {
  const { days } = calendarRange(view, anchor);

  if (view === "week") {
    return (
      <ol aria-label={label} className="grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-7">
        {days.map((day, i) => {
          const items = renderDay(day, false);
          const note = dayNote?.(day);
          return (
            <li key={day} aria-label={shortDayLabel(day)} className={cn("min-h-28 bg-surface p-2 md:min-h-64", day === today && "bg-white")}>
              <div className="mb-1.5 flex items-center justify-between gap-1">
                <p className={cn("text-[12px] text-ink-soft", day === today && "font-semibold text-terracotta-deep")}>
                  {WEEKDAYS_SHORT[i]} {dayNumber(day)}
                  {day === today && <span className="sr-only"> (hoy)</span>}
                </p>
                {onDayAction && (canAct?.(day) ?? true) && (
                  <button type="button" onClick={() => onDayAction(day)} className="cursor-pointer rounded-xs px-1 text-[12px] text-olive-deep hover:bg-linen" aria-label={dayActionLabel?.(day) ?? `Agregar el ${shortDayLabel(day)}`}>
                    +
                  </button>
                )}
              </div>
              {note && <p className="mb-1 text-[11.5px] text-ink-faint">{note}</p>}
              <ul className="space-y-1.5">{items.map((it, k) => <li key={k}>{it}</li>)}</ul>
              {!items.length && !note && <p className="text-[11.5px] text-ink-faint md:hidden">Sin actividad</p>}
            </li>
          );
        })}
      </ol>
    );
  }

  const withItems = days.filter((d) => sameMonth(d, anchor)).map((d) => ({ day: d, items: renderDay(d, true) }));
  return (
    <>
      <table aria-label={label} className="hidden w-full table-fixed border-collapse overflow-hidden rounded-md border border-line md:table">
        <thead>
          <tr>
            {WEEKDAYS_SHORT.map((w) => (
              <th scope="col" key={w} className="border border-line bg-linen/60 px-2 py-1 text-left text-[12px] font-normal text-ink-soft">
                {w}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: days.length / 7 }, (_, row) => (
            <tr key={row}>
              {days.slice(row * 7, row * 7 + 7).map((day) => {
                const inMonth = sameMonth(day, anchor);
                const items = inMonth ? renderDay(day, true) : [];
                const note = inMonth ? dayNote?.(day) : undefined;
                return (
                  <td key={day} className={cn("h-28 border border-line bg-surface p-1.5 align-top", !inMonth && "bg-canvas", day === today && "bg-white")}>
                    <div className="flex items-center justify-between">
                      <span className={cn("text-[12px]", inMonth ? "text-ink-soft" : "text-ink-faint", day === today && "font-semibold text-terracotta-deep")}>
                        {dayNumber(day)}
                        {day === today && <span className="sr-only"> (hoy)</span>}
                      </span>
                      {onDayAction && inMonth && (canAct?.(day) ?? true) && (
                        <button type="button" onClick={() => onDayAction(day)} className="cursor-pointer rounded-xs px-1 text-[12px] text-olive-deep hover:bg-linen" aria-label={dayActionLabel?.(day) ?? `Agregar el ${shortDayLabel(day)}`}>
                          +
                        </button>
                      )}
                    </div>
                    {note && <p className="text-[11px] text-ink-faint">{note}</p>}
                    <ul className="mt-1 space-y-1">
                      {items.slice(0, 3).map((it, k) => (
                        <li key={k}>{it}</li>
                      ))}
                      {items.length > 3 && <li className="text-[11px] text-ink-soft">+{items.length - 3} más</li>}
                    </ul>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ol className="space-y-3 md:hidden" aria-label={label}>
        {withItems.filter((d) => d.items.length).map(({ day, items }) => (
          <li key={day} className="rounded-md border border-line bg-surface p-3">
            <p className={cn("mb-1.5 text-[12.5px] font-medium first-letter:uppercase", day === today && "text-terracotta-deep")}>{shortDayLabel(day)}</p>
            <ul className="space-y-1.5">{items.map((it, k) => <li key={k}>{it}</li>)}</ul>
          </li>
        ))}
        {!withItems.some((d) => d.items.length) && <li className="py-8 text-center text-sm text-ink-soft">Sin actividad este mes.</li>}
      </ol>
    </>
  );
}
