"use client";

import { BarChart3, Table2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import type { CategoryRow, PeriodBucket } from "@/services/admin/reports";

/**
 * Color de la serie única (oliva de marca con más croma). Validado con el
 * validador de paletas de dataviz sobre la superficie #FBF8F2: banda de
 * luminosidad, croma ≥ 0,10 y contraste ≥ 3:1. Una sola serie: sin leyenda.
 */
export const SERIES_COLOR = "#728C45";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];
const shortDay = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** Montos compactos para ejes: $850 mil, $1,2 M. */
export function compactCLP(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toLocaleString("es-CL", { maximumFractionDigits: 1 })} M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000).toLocaleString("es-CL")} mil`;
  return formatCLP(n);
}

/** Máximo "redondo" del eje y sus marcas (3–5 divisiones). */
export function niceTicks(max: number): number[] {
  if (max <= 0) return [0];
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

function ViewToggle({ table, onChange, label }: { table: boolean; onChange: (t: boolean) => void; label: string }) {
  return (
    <div className="inline-flex rounded-sm border border-line bg-white p-0.5" role="group" aria-label={`Vista de ${label}`}>
      {[
        { t: false, icon: BarChart3, text: "Gráfico" },
        { t: true, icon: Table2, text: "Tabla" },
      ].map(({ t, icon: Icon, text }) => (
        <button
          key={text}
          type="button"
          aria-pressed={table === t}
          onClick={() => onChange(t)}
          className={cn("inline-flex h-7 cursor-pointer items-center gap-1 rounded-xs px-2 text-[12px] text-ink-soft hover:text-ink", table === t && "bg-linen text-ink")}
        >
          <Icon className="size-3.5" aria-hidden /> {text}
        </button>
      ))}
    </div>
  );
}

/**
 * Ventas por semana: barras verticales (≤ 24 px, extremo redondeado de 4 px),
 * cuadrícula tenue, tooltip por barra al pasar el cursor o enfocar, y vista de
 * tabla como alternativa accesible.
 */
export function WeeklySalesChart({ weeks, today }: { weeks: PeriodBucket[]; today: string }) {
  const [table, setTable] = useState(false);
  const ticks = niceTicks(Math.max(0, ...weeks.map((w) => w.total)));
  const top = ticks[ticks.length - 1] || 1;
  const total = weeks.reduce((s, w) => s + w.total, 0);
  const best = weeks.reduce<PeriodBucket | undefined>((b, w) => (!b || w.total > b.total ? w : b), undefined);

  return (
    <figure className="m-0">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <figcaption className="text-[12.5px] text-ink-soft">
          Total de las últimas {weeks.length} semanas: <strong className="font-semibold text-ink">{formatCLP(total)}</strong>
          {best && best.total > 0 && (
            <>
              {" "}
              · mejor semana: {shortDay(best.start)} ({compactCLP(best.total)})
            </>
          )}
          . Montos con IVA, sin pedidos cancelados.
        </figcaption>
        <ViewToggle table={table} onChange={setTable} label="ventas por semana" />
      </div>
      {table ? (
        <table className="w-full text-[13px]">
          <caption className="sr-only">Ventas por semana</caption>
          <thead className="border-b border-line text-left text-[12px] text-ink-soft">
            <tr>
              <th scope="col" className="py-1.5 font-medium">Semana</th>
              <th scope="col" className="py-1.5 text-right font-medium">Pedidos</th>
              <th scope="col" className="py-1.5 text-right font-medium">Ventas</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.key} className="border-b border-line last:border-0">
                <th scope="row" className="py-1.5 text-left font-normal">
                  {shortDay(w.start)} – {shortDay(w.end)}
                  {w.end >= today && <span className="text-ink-faint"> (en curso)</span>}
                </th>
                <td className="py-1.5 text-right tabular-nums">{w.orders}</td>
                <td className="py-1.5 text-right tabular-nums">{formatCLP(w.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="grid grid-cols-[3.75rem_minmax(0,1fr)]" aria-hidden={false}>
          {/* Eje Y */}
          <div className="relative h-48" aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="absolute right-2 translate-y-1/2 text-[11px] text-ink-faint tabular-nums" style={{ bottom: `${(t / top) * 100}%` }}>
                {compactCLP(t)}
              </span>
            ))}
          </div>
          <div className="relative h-48">
            {ticks.map((t) => (
              <span key={t} aria-hidden className={cn("absolute inset-x-0 border-t", t === 0 ? "border-line-strong" : "border-line/70")} style={{ bottom: `${(t / top) * 100}%` }} />
            ))}
            <ol className="absolute inset-0 flex items-end" aria-label="Ventas por semana">
              {weeks.map((w) => {
                const pct = (w.total / top) * 100;
                const current = w.end >= today;
                return (
                  <li
                    key={w.key}
                    tabIndex={0}
                    aria-label={`Semana del ${shortDay(w.start)} al ${shortDay(w.end)}${current ? " (en curso)" : ""}: ${formatCLP(w.total)}, ${w.orders} pedidos`}
                    className="group relative flex h-full flex-1 cursor-default items-end justify-center rounded-xs outline-none hover:bg-linen/50 focus-visible:bg-linen/60 focus-visible:ring-2 focus-visible:ring-olive/50"
                  >
                    <span className="block w-[45%] max-w-6 min-w-2 rounded-t-[4px]" style={{ height: `${pct}%`, background: SERIES_COLOR }} />
                    <span
                      role="presentation"
                      className="pointer-events-none absolute left-1/2 z-10 hidden w-max -translate-x-1/2 rounded-sm border border-line bg-white px-2.5 py-1.5 text-[12px] shadow-soft group-hover:block group-focus-visible:block"
                      style={{ bottom: `calc(${Math.min(pct, 88)}% + 8px)` }}
                    >
                      <span className="block text-ink-soft">
                        {shortDay(w.start)} – {shortDay(w.end)}
                        {current && " · en curso"}
                      </span>
                      <span className="block font-semibold text-ink tabular-nums">{formatCLP(w.total)}</span>
                      <span className="block text-ink-soft">
                        {w.orders} {w.orders === 1 ? "pedido" : "pedidos"}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <span />
          <div className="mt-1.5 flex" aria-hidden>
            {weeks.map((w) => (
              <span key={w.key} className="flex-1 text-center text-[11px] text-ink-faint">
                {shortDay(w.start)}
                {w.end >= today && <span className="block">en curso</span>}
              </span>
            ))}
          </div>
        </div>
      )}
    </figure>
  );
}

/**
 * Ventas del mes por categoría: barras horizontales con el valor como texto
 * (una sola serie, mismo color; la longitud codifica el monto).
 */
export function CategorySalesBars({ rows, limit = 6 }: { rows: CategoryRow[]; limit?: number }) {
  const [table, setTable] = useState(false);
  const head = rows.slice(0, limit);
  const rest = rows.slice(limit);
  const shown = rest.length ? [...head, { category: `Otras (${rest.length})`, total: rest.reduce((s, r) => s + r.total, 0), lines: rest.reduce((s, r) => s + r.lines, 0), share: rest.reduce((s, r) => s + r.share, 0) }] : head;
  const max = Math.max(1, ...shown.map((r) => r.total));
  if (rows.length === 0) return <p className="py-6 text-center text-[13px] text-ink-soft">Sin ventas en el período.</p>;
  return (
    <figure className="m-0">
      <div className="mb-3 flex justify-end">
        <ViewToggle table={table} onChange={setTable} label="ventas por categoría" />
      </div>
      {table ? (
        <table className="w-full text-[13px]">
          <caption className="sr-only">Ventas del mes por categoría</caption>
          <thead className="border-b border-line text-left text-[12px] text-ink-soft">
            <tr>
              <th scope="col" className="py-1.5 font-medium">Categoría</th>
              <th scope="col" className="py-1.5 text-right font-medium">Líneas</th>
              <th scope="col" className="py-1.5 text-right font-medium">Ventas</th>
              <th scope="col" className="py-1.5 text-right font-medium">Participación</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.category} className="border-b border-line last:border-0">
                <th scope="row" className="py-1.5 text-left font-normal">{r.category}</th>
                <td className="py-1.5 text-right tabular-nums">{r.lines}</td>
                <td className="py-1.5 text-right tabular-nums">{formatCLP(r.total)}</td>
                <td className="py-1.5 text-right tabular-nums">{Math.round(r.share * 100)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul className="space-y-2.5" aria-label="Ventas del mes por categoría">
          {shown.map((r) => (
            <li key={r.category} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-center gap-x-3 text-[12.5px] sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto]">
              <span className="truncate text-ink" title={r.category}>
                {r.category}
              </span>
              <span className="h-3 rounded-r-[4px]" style={{ width: `${Math.max(1.5, (r.total / max) * 100)}%`, background: SERIES_COLOR }} aria-hidden />
              <span className="text-right whitespace-nowrap text-ink tabular-nums">
                {compactCLP(r.total)} <span className="text-ink-faint">· {Math.round(r.share * 100)} %</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
