"use client";

import { Download, Table2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/**
 * Gráficos simples y accesibles para reportes (HTML + CSS, sin librerías).
 * Una sola serie por gráfico, en el tono de datos de la marca (terracota, que
 * cumple contraste 3:1 sobre la superficie); el texto usa siempre tonos de
 * tinta. Cada gráfico tiene una vista de tabla equivalente.
 */

/** CLP compacto para ejes y etiquetas: $850 mil, $1,2 M. */
export function compactCLP(n: number) {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(".", ",").replace(/,0$/, "")} M`;
  if (Math.abs(n) >= 1_000) return `$${Math.round(n / 1_000)} mil`;
  return `$${Math.round(n)}`;
}

/** Máximo "redondo" del eje y paso entre marcas (4 intervalos). */
export function niceScale(max: number, intervals = 4) {
  if (max <= 0) return { max: 1, step: 0.25, ticks: [0, 0.25, 0.5, 0.75, 1] };
  const raw = max / intervals;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow;
  const top = step * intervals;
  return { max: top, step, ticks: Array.from({ length: intervals + 1 }, (_, i) => i * step) };
}

/** Tarjeta de gráfico con alternancia gráfico/tabla y descarga CSV. */
export function ChartCard({ title, description, children, table, onCsv, className, id }: { title: string; description?: ReactNode; children: ReactNode; table: ReactNode; onCsv?: () => void; className?: string; id: string }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section aria-labelledby={`${id}-title`} className={cn("min-w-0 rounded-md border border-line bg-surface", className)}>
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="font-sans text-[14px] font-semibold">
            {title}
          </h2>
          {description && <p className="text-[12.5px] text-ink-soft">{description}</p>}
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>
            <Table2 aria-hidden /> {asTable ? "Ver gráfico" : "Ver tabla"}
          </Button>
          {onCsv && (
            <Button size="sm" variant="ghost" onClick={onCsv}>
              <Download aria-hidden /> CSV
            </Button>
          )}
        </div>
      </header>
      <div className="p-4">{asTable ? table : children}</div>
    </section>
  );
}

export interface ColumnDatum {
  key: string;
  label: string;
  value: number;
  /** Texto del tooltip y del nombre accesible (además de la etiqueta). */
  detail?: string;
}

/** Columnas verticales (una serie en el tiempo) con eje Y y tooltip al pasar o enfocar. */
export function ColumnChart({ data, label, format, height = 220 }: { data: ColumnDatum[]; label: string; format: (n: number) => string; height?: number }) {
  const [active, setActive] = useState<number | null>(null);
  const scale = niceScale(Math.max(0, ...data.map((d) => d.value)));
  const maxIndex = data.reduce((best, d, i) => (d.value > (data[best]?.value ?? -1) ? i : best), 0);
  const every = Math.max(1, Math.ceil(data.length / 7));
  const everyNarrow = Math.max(1, Math.ceil(data.length / 4));
  const current = active != null ? data[active] : undefined;

  if (!data.length) return <p className="text-sm text-ink-soft">Sin datos en el período.</p>;

  return (
    <figure className="relative">
      <div className="relative" style={{ height }}>
        {/* Rejilla y eje Y */}
        {scale.ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 flex translate-y-1/2 items-center gap-2" style={{ bottom: `${(t / scale.max) * 100}%` }} aria-hidden>
            <span className="w-14 shrink-0 pr-1 text-right text-[11px] text-ink-faint tabular-nums">{format(t)}</span>
            <span className={cn("h-px flex-1", t === 0 ? "bg-line-strong" : "bg-line")} />
          </div>
        ))}
        <ol aria-label={label} className="absolute inset-y-0 right-0 left-16 flex items-end" onPointerLeave={() => setActive(null)}>
          {data.map((d, i) => {
            const pct = scale.max ? (d.value / scale.max) * 100 : 0;
            return (
              <li
                key={d.key}
                tabIndex={0}
                aria-label={`${d.label}: ${format(d.value)}${d.detail ? `, ${d.detail}` : ""}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group relative flex h-full min-w-0 flex-1 cursor-default items-end justify-center px-px outline-none"
              >
                {i === maxIndex && d.value > 0 && (
                  <span className="absolute left-1/2 -translate-x-1/2 text-[11px] font-medium whitespace-nowrap text-ink tabular-nums" style={{ bottom: `calc(${pct}% + 4px)` }} aria-hidden>
                    {format(d.value)}
                  </span>
                )}
                <span
                  className={cn(
                    "block w-full max-w-6 rounded-t-[4px] transition-colors",
                    d.value > 0 ? "bg-terracotta" : "",
                    active === i && "bg-terracotta-deep",
                    "group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-olive-deep",
                  )}
                  style={{ height: `${pct}%` }}
                  aria-hidden
                />
              </li>
            );
          })}
        </ol>
        {current && active != null && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-sm border border-line bg-white px-2.5 py-1.5 text-[12px] shadow-sm"
            style={{ left: `calc(4rem + (100% - 4rem) * ${(active + 0.5) / data.length})`, top: 0 }}
          >
            <span className="block font-semibold text-ink tabular-nums">{format(current.value)}</span>
            <span className="block whitespace-nowrap text-ink-soft">
              {current.label}
              {current.detail ? ` · ${current.detail}` : ""}
            </span>
          </div>
        )}
      </div>
      <div className="ml-16 flex pt-1.5" aria-hidden>
        {data.map((d, i) => (
          <span key={d.key} className="relative h-4 min-w-0 flex-1">
            {i % every === 0 && (
              <span className={cn("absolute left-1/2 -translate-x-1/2 text-[11px] whitespace-nowrap text-ink-faint", i % everyNarrow !== 0 && "hidden sm:inline")}>{d.label.replace(/^Sem\. /, "")}</span>
            )}
          </span>
        ))}
      </div>
    </figure>
  );
}

export interface BarDatum {
  key: string;
  label: ReactNode;
  /** Texto plano para el nombre accesible. */
  name: string;
  value: number;
  /** Texto secundario bajo el nombre (no un segundo número en la barra). */
  sub?: string;
}

/**
 * Barras horizontales ordenadas (una por fila: nombre, barra y cifra).
 * Mantiene el orden recibido (ranking o etapas con orden natural).
 */
export function BarList({ data, label, format, max, stacked }: { data: BarDatum[]; label: string; format: (n: number) => string; max?: number; /** Nombre sobre la barra (columnas angostas). */ stacked?: boolean }) {
  const top = max ?? Math.max(0, ...data.map((d) => d.value));
  if (!data.length) return <p className="text-sm text-ink-soft">Sin datos en el período.</p>;
  return (
    <ol aria-label={label} className="space-y-2.5">
      {data.map((d) => {
        const pct = top ? (d.value / top) * 100 : 0;
        return (
          <li key={d.key} tabIndex={0} aria-label={`${d.name}: ${format(d.value)}${d.sub ? `, ${d.sub}` : ""}`} className={cn("group grid grid-cols-1 gap-x-3 gap-y-1 rounded-xs outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-deep", !stacked && "sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]")}>
            <span className="min-w-0 text-[13px] leading-tight" aria-hidden>
              <span className="block truncate">{d.label}</span>
              {d.sub && <span className="block truncate text-[11.5px] text-ink-soft">{d.sub}</span>}
            </span>
            <span className="flex min-w-0 items-center gap-2" aria-hidden>
              <span className="flex h-4 min-w-0 flex-1 items-center">
                <span className={cn("block h-full rounded-r-[4px] bg-terracotta transition-colors group-hover:bg-terracotta-deep group-focus-visible:bg-terracotta-deep", d.value <= 0 && "hidden")} style={{ width: `${Math.max(pct, 0.5)}%` }} />
              </span>
              <span className="w-20 shrink-0 text-right text-[12.5px] font-medium text-ink tabular-nums">{format(d.value)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Tabla simple para la vista alternativa de cada gráfico. */
export function DataTableView({ caption, header, rows, align }: { caption: string; header: string[]; rows: ReactNode[][]; align?: Array<"left" | "right"> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-[12px] text-ink-soft">
            {header.map((h, i) => (
              <th key={h} scope="col" className={cn("px-2 py-1.5 font-medium", align?.[i] === "right" && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-b border-line last:border-0">
              {r.map((c, ci) => (
                <td key={ci} className={cn("px-2 py-1.5", align?.[ci] === "right" && "text-right tabular-nums")}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Descarga un CSV generado en el navegador (Blob); no se envía a ningún servidor. */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
