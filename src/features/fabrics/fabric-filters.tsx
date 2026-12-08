"use client";

import { Check, X } from "lucide-react";
import { useRef, useState } from "react";
import { Accordion } from "@/components/ui/disclosure";
import { Checkbox, Switch } from "@/components/ui/choice";
import { RangeSlider } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import type { computeFabricFacets, FabricFacetKey, FabricFilters } from "@/services/fabrics";

export type FabricFacet = ReturnType<typeof computeFabricFacets>[number];

const VISIBLE_OPTIONS = 6;

function FacetOptions({ facet, selected, onToggle }: { facet: FabricFacet; selected: string[]; onToggle: (key: FabricFacetKey, value: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  if (facet.kind === "swatch")
    return (
      <ul className="grid grid-cols-2 gap-x-1 gap-y-0.5" aria-label={facet.label}>
        {facet.options.map((o) => {
          const on = selected.includes(o.value);
          return (
            <li key={o.value}>
              <button
                type="button"
                aria-pressed={on}
                disabled={!on && o.count === 0}
                onClick={() => onToggle(facet.key, o.value)}
                title={`${o.label} (${o.count})`}
                className={cn("flex w-full cursor-pointer items-center gap-1.5 rounded-sm px-1 py-1 text-left text-[13px] hover:bg-linen disabled:cursor-default disabled:opacity-40", on && "bg-linen font-medium")}
              >
                <span aria-hidden className={cn("relative flex size-5 shrink-0 items-center justify-center rounded-full border border-ink/15", on && "ring-[1.5px] ring-ink ring-offset-1")} style={{ background: o.hex ?? "#ccc" }}>
                  {on && <Check className="size-3 text-white mix-blend-difference" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                <span className="text-[12px] text-ink-faint tabular-nums">{o.count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  if (facet.kind === "toggle") {
    const o = facet.options.find((x) => x.value === "si") ?? facet.options[0];
    if (!o) return null;
    return (
      <Switch
        checked={selected.includes("si")}
        onCheckedChange={() => onToggle(facet.key, "si")}
        label={
          <span>
            Solo {facet.label.toLowerCase()} <span className="font-normal text-ink-faint tabular-nums">({o.count})</span>
          </span>
        }
      />
    );
  }
  const options = expanded ? facet.options : facet.options.slice(0, VISIBLE_OPTIONS);
  return (
    <div>
      <ul className="space-y-2">
        {options.map((o) => (
          <li key={o.value}>
            <Checkbox
              checked={selected.includes(o.value)}
              disabled={!selected.includes(o.value) && o.count === 0}
              onCheckedChange={() => onToggle(facet.key, o.value)}
              label={
                <span className="flex gap-1.5">
                  {o.label}
                  <span className="text-ink-faint tabular-nums">({o.count})</span>
                </span>
              }
            />
          </li>
        ))}
      </ul>
      {facet.options.length > VISIBLE_OPTIONS && (
        <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-2 cursor-pointer text-[13px] text-olive-deep underline underline-offset-4" aria-expanded={expanded}>
          {expanded ? "Ver menos" : `Ver ${facet.options.length - VISIBLE_OPTIONS} más`}
        </button>
      )}
    </div>
  );
}

/** Rango de precio por metro con confirmación diferida (no satura la URL). */
function PriceFilter({ bounds, value, onCommit }: { bounds: { min: number; max: number }; value: { min?: number; max?: number }; onCommit: (min?: number, max?: number) => void }) {
  const [draft, setDraft] = useState<[number, number]>([value.min ?? bounds.min, value.max ?? bounds.max]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  if (bounds.max <= bounds.min) return null;
  return (
    <RangeSlider
      label="Precio por metro"
      min={bounds.min}
      max={bounds.max}
      step={1000}
      value={draft}
      format={formatCLP}
      onChange={(v) => {
        setDraft(v);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => onCommit(v[0] > bounds.min ? v[0] : undefined, v[1] < bounds.max ? v[1] : undefined), 400);
      }}
    />
  );
}

/** Panel de facetas con contadores (se usa en el lateral de escritorio y en el Sheet móvil). */
export function FabricFacetPanel({
  facets,
  filters,
  bounds,
  onToggle,
  onPrice,
  resetKey,
  className,
}: {
  facets: FabricFacet[];
  filters: FabricFilters;
  bounds: { min: number; max: number };
  onToggle: (key: FabricFacetKey, value: string) => void;
  onPrice: (min?: number, max?: number) => void;
  resetKey: number;
  className?: string;
}) {
  const open = facets.filter((f, i) => i < 3 || (filters.values[f.key]?.length ?? 0) > 0).map((f) => f.key as string);
  const priceActive = filters.priceMin != null || filters.priceMax != null;
  const items = [
    ...facets.map((facet) => ({
      id: facet.key,
      title: (
        <span className="flex items-center gap-2">
          {facet.label}
          {(filters.values[facet.key]?.length ?? 0) > 0 && <span className="rounded-full bg-olive-deep px-1.5 text-[11px] leading-4 text-white tabular-nums">{filters.values[facet.key]!.length}</span>}
        </span>
      ),
      content: <FacetOptions facet={facet} selected={filters.values[facet.key] ?? []} onToggle={onToggle} />,
    })),
    {
      id: "precio",
      title: (
        <span className="flex items-center gap-2">
          Precio por metro {priceActive && (
            <>
              <span className="size-1.5 rounded-full bg-olive-deep" aria-hidden />
              <span className="sr-only">(activo)</span>
            </>
          )}
        </span>
      ),
      content: (
        <div className="px-1 pt-1">
          <PriceFilter key={resetKey} bounds={bounds} value={{ min: filters.priceMin, max: filters.priceMax }} onCommit={onPrice} />
        </div>
      ),
    },
  ];
  return <Accordion key={resetKey} items={items} defaultValue={priceActive ? [...open, "precio"] : open} className={cn("border-t border-line", className)} />;
}

export interface ActiveChip {
  id: string;
  label: string;
}

/** Chips de filtros activos con "Limpiar". */
export function ActiveFilterChips({ chips, onRemove, onClear, className }: { chips: ActiveChip[]; onRemove: (id: string) => void; onClear: () => void; className?: string }) {
  if (!chips.length) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="sr-only">Filtros activos:</span>
      {chips.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onRemove(c.id)}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-surface pr-2 pl-3 text-[13px] hover:border-ink"
          aria-label={`Quitar filtro ${c.label}`}
        >
          {c.label}
          <X className="size-3.5 text-ink-soft" aria-hidden />
        </button>
      ))}
      <button type="button" onClick={onClear} className="ml-1 cursor-pointer text-[13px] font-medium text-olive-deep underline underline-offset-4">
        Limpiar filtros
      </button>
    </div>
  );
}
