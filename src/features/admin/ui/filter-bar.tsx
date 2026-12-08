"use client";

import { Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface FilterOption {
  value: string;
  label: string;
  /** Conteo opcional mostrado junto a la opción. */
  count?: number;
}

export interface FilterControl {
  id: string;
  label: string;
  /** chips: selección múltiple con botones; select: una opción en lista desplegable. */
  kind?: "chips" | "select";
  options: FilterOption[];
  value: string[];
  onChange: (value: string[]) => void;
}

/** Campo de búsqueda compacto con botón para limpiar. */
export function SearchField({ value, onChange, placeholder = "Buscar…", label = "Buscar", className }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-9 w-full rounded-sm border border-line-strong bg-white pr-8 pl-8 text-[13.5px] text-ink placeholder:text-ink-faint hover:border-ink-faint focus-visible:border-olive-deep focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-olive-deep/30 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} className="absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-sm text-ink-faint hover:bg-linen hover:text-ink" aria-label="Limpiar búsqueda">
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}

/** Grupo de chips de selección múltiple (botones con aria-pressed). */
export function ChipGroup({ label, options, value, onChange }: { label: string; options: FilterOption[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1">
      <span className="mr-0.5 text-[12px] text-ink-soft">{label}:</span>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[12.5px] transition-colors",
              on ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            {o.label}
            {o.count != null && <span className={cn("tabular-nums", on ? "text-white/70" : "text-ink-faint")}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Selector compacto de una opción ("Todas" = sin filtro). */
export function SelectFilter({ label, options, value, onChange, allLabel = "Todas" }: { label: string; options: FilterOption[]; value: string[]; onChange: (v: string[]) => void; allLabel?: string }) {
  return (
    <label className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft">
      <span>{label}:</span>
      <select
        value={value[0] ?? ""}
        onChange={(e) => onChange(e.target.value ? [e.target.value] : [])}
        className="h-8 max-w-[14rem] cursor-pointer rounded-sm border border-line-strong bg-white px-2 text-[13px] text-ink hover:border-ink-faint"
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
            {o.count != null ? ` (${o.count})` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Barra de filtros en una fila sobre la lista: búsqueda, filtros y acciones.
 * - `search`: valor y cambio del campo de búsqueda (opcional).
 * - `filters`: controles de tipo chips o select.
 * - `onClear`: muestra "Limpiar filtros" cuando hay algún filtro activo.
 * - `children`: acciones adicionales alineadas a la derecha.
 */
export function FilterBar({ search, filters = [], onClear, children, className }: { search?: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string }; filters?: FilterControl[]; onClear?: () => void; children?: ReactNode; className?: string }) {
  const active = !!search?.value || filters.some((f) => f.value.length > 0);
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      {search && <SearchField value={search.value} onChange={search.onChange} placeholder={search.placeholder} label={search.label} className="w-full sm:w-64" />}
      {filters.map((f) =>
        f.kind === "chips" ? (
          <ChipGroup key={f.id} label={f.label} options={f.options} value={f.value} onChange={f.onChange} />
        ) : (
          <SelectFilter key={f.id} label={f.label} options={f.options} value={f.value} onChange={f.onChange} />
        ),
      )}
      {onClear && active && (
        <button type="button" onClick={onClear} className="cursor-pointer text-[12.5px] text-olive-deep underline-offset-4 hover:underline">
          Limpiar filtros
        </button>
      )}
      {children && <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
