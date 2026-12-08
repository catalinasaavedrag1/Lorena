"use client";

import { Check } from "lucide-react";
import { useRef, useState } from "react";
import type { Facet, FacetKey, ProductFilters } from "@/services/catalog";
import { RangeSlider } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";

const COLLAPSED_LIMIT = 6;

function FacetGroup({ facet, selected, onToggle, defaultOpen }: { facet: Facet; selected: string[]; onToggle: (value: string) => void; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen || selected.length > 0);
  const [all, setAll] = useState(false);
  const options = all ? facet.options : facet.options.slice(0, COLLAPSED_LIMIT);
  const id = `facet-${facet.key}`;
  return (
    <div className="border-b border-line py-4">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="flex w-full cursor-pointer items-center justify-between text-left font-sans text-sm font-medium text-ink">
          <span>
            {facet.label}
            {selected.length > 0 && <span className="ml-1.5 text-ink-soft">({selected.length})</span>}
          </span>
          <span aria-hidden className={cn("text-lg leading-none text-ink-soft transition-transform", open && "rotate-45")}>
            +
          </span>
        </button>
      </h3>
      {open && (
        <div id={id} className="pt-3">
          {facet.kind === "swatch" ? (
            <ul className="grid grid-cols-5 gap-2" role="group" aria-label={facet.label}>
              {facet.options.map((o) => {
                const on = selected.includes(o.value);
                return (
                  <li key={o.value}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`${o.label} (${o.count})`}
                      title={`${o.label} (${o.count})`}
                      disabled={!on && o.count === 0}
                      onClick={() => onToggle(o.value)}
                      className="group flex w-full cursor-pointer flex-col items-center gap-1 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <span className={cn("grid size-8 place-items-center rounded-full border border-ink/15 ring-offset-2 ring-offset-canvas", on && "ring-[1.5px] ring-ink")} style={{ background: o.hex ?? "#ddd" }}>
                        {on && <Check className={cn("size-4", o.hex && parseInt(o.hex.slice(1), 16) < 0x777777 ? "text-white" : "text-ink")} aria-hidden />}
                      </span>
                      <span className="w-full truncate text-center text-[11px] text-ink-soft">{o.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="space-y-1" role="group" aria-label={facet.label}>
              {options.map((o) => {
                const on = selected.includes(o.value);
                return (
                  <li key={o.value}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      disabled={!on && o.count === 0}
                      onClick={() => onToggle(o.value)}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm py-1 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center rounded-xs border", on ? "border-ink bg-ink text-white" : "border-line-strong bg-surface")}>
                        {on && <Check className="size-3" />}
                      </span>
                      <span className="flex-1">{facet.kind === "toggle" ? `Sí, ${facet.label.toLowerCase()}` : o.label}</span>
                      <span className="text-xs text-ink-faint tabular-nums">{o.count}</span>
                    </button>
                  </li>
                );
              })}
              {facet.options.length > COLLAPSED_LIMIT && (
                <li>
                  <button type="button" onClick={() => setAll((a) => !a)} className="mt-1 cursor-pointer text-xs font-medium text-olive-deep underline underline-offset-2">
                    {all ? "Ver menos" : `Ver ${facet.options.length - COLLAPSED_LIMIT} más`}
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function PriceRange({ lo, hi, step, value, onCommit }: { lo: number; hi: number; step: number; value: [number, number]; onCommit: (v: [number, number]) => void }) {
  const [local, setLocal] = useState(value);
  const timer = useRef<number | undefined>(undefined);
  const key = value.join("-");
  const [synced, setSynced] = useState(key);
  if (synced !== key) {
    setSynced(key);
    setLocal(value);
  }
  return (
    <RangeSlider
      min={lo}
      max={hi}
      step={step}
      value={local}
      label="Rango de precio"
      format={formatCLP}
      onChange={(v) => {
        setLocal(v);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => onCommit(v), 350);
      }}
    />
  );
}

/** Panel de filtros (facetas dinámicas por categoría + rango de precio). */
export function FiltersPanel({
  facets,
  filters,
  bounds,
  onToggle,
  onPrice,
  className,
}: {
  facets: Facet[];
  filters: ProductFilters;
  bounds: { min: number; max: number };
  onToggle: (key: FacetKey, value: string) => void;
  onPrice: (range: [number, number] | null) => void;
  className?: string;
}) {
  const step = bounds.max - bounds.min > 200000 ? 10000 : 1000;
  const lo = Math.floor(bounds.min / step) * step;
  const hi = Math.ceil(bounds.max / step) * step;
  const value: [number, number] = [filters.priceMin ?? lo, filters.priceMax ?? hi];
  return (
    <div className={className}>
      {facets.map((f, i) => (
        <FacetGroup key={f.key} facet={f} selected={filters.values[f.key] ?? []} onToggle={(v) => onToggle(f.key, v)} defaultOpen={i < 4} />
      ))}
      {hi > lo && (
        <div className="py-4">
          <h3 className="font-sans text-sm font-medium text-ink">Precio</h3>
          <div className="pt-4">
            <PriceRange lo={lo} hi={hi} step={step} value={value} onCommit={(v) => onPrice(v[0] <= lo && v[1] >= hi ? null : v)} />
          </div>
        </div>
      )}
    </div>
  );
}
