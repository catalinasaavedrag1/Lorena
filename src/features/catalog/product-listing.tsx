"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Product } from "@/domain";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/feedback";
import { Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/misc";
import { APP } from "@/config/app";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, plural } from "@/lib/format";
import {
  SORT_OPTIONS,
  computeFacets,
  filterProducts,
  filtersFromParams,
  paginate,
  paramsFromFilters,
  priceBounds,
  sortProducts,
  type FacetKey,
  type ProductFilters,
  type SortKey,
} from "@/services/catalog";
import { CompareBar } from "./compare-bar";
import { FiltersPanel } from "./filters-panel";
import { ProductCard } from "./product-card";
import { QuickView } from "./quick-view";

/**
 * Listado de productos con facetas dinámicas, orden, paginación, vista rápida
 * y comparador. El estado vive en la URL (compartible y navegable).
 */
export function ProductListing({
  products,
  basePath,
  preserve = {},
  relevance,
  empty,
  toolbarStart,
}: {
  products: Product[];
  basePath: string;
  /** Parámetros que se conservan al filtrar (p. ej. q en la búsqueda). */
  preserve?: Record<string, string>;
  /** Orden por relevancia (búsqueda). */
  relevance?: Map<string, number>;
  empty?: ReactNode;
  toolbarStart?: ReactNode;
}) {
  const db = useDb();
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [quick, setQuick] = useState<Product | null>(null);
  const [sheet, setSheet] = useState(false);

  const parsed = filtersFromParams(params);
  const filters: ProductFilters = { values: parsed.values, priceMin: parsed.priceMin, priceMax: parsed.priceMax };
  const filterKey = params.toString();

  const { facets, bounds, sorted } = useMemo(() => {
    const filtered = filterProducts(db, products, filters);
    const ordered =
      parsed.sort === "relevancia" && relevance ? [...filtered].sort((a, b) => (relevance.get(b.id) ?? 0) - (relevance.get(a.id) ?? 0)) : sortProducts(filtered, parsed.sort);
    return { facets: computeFacets(db, products, filters), bounds: priceBounds(products), sorted: ordered };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, products, filterKey, relevance]);
  const page = paginate(sorted, parsed.page, APP.pageSize);

  const buildHref = (next: ProductFilters & { sort?: SortKey; page?: number }) => {
    const p = paramsFromFilters(next);
    for (const [k, v] of Object.entries(preserve)) if (v) p.set(k, v);
    const qs = p.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const go = (next: ProductFilters & { sort?: SortKey; page?: number }) => startTransition(() => router.replace(buildHref(next), { scroll: false }));

  const toggle = (key: FacetKey, value: string) => {
    const current = filters.values[key] ?? [];
    const values = { ...filters.values, [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] };
    go({ ...filters, values, sort: parsed.sort, page: 1 });
  };
  const setPrice = (range: [number, number] | null) => go({ ...filters, priceMin: range?.[0], priceMax: range?.[1], sort: parsed.sort, page: 1 });
  const clear = () => go({ values: {}, sort: parsed.sort, page: 1 });

  const chips: Array<{ key: string; label: string; remove: () => void }> = [];
  for (const facet of facets) {
    for (const value of filters.values[facet.key] ?? []) {
      const opt = facet.options.find((o) => o.value === value);
      chips.push({ key: `${facet.key}-${value}`, label: facet.kind === "toggle" ? facet.label : `${opt?.label ?? value}`, remove: () => toggle(facet.key, value) });
    }
  }
  if (filters.priceMin != null || filters.priceMax != null)
    chips.push({ key: "precio", label: `${formatCLP(filters.priceMin ?? bounds.min)} – ${formatCLP(filters.priceMax ?? bounds.max)}`, remove: () => setPrice(null) });

  const panel = <FiltersPanel facets={facets} filters={filters} bounds={bounds} onToggle={toggle} onPrice={setPrice} />;

  return (
    <div className="grid gap-8 lg:grid-cols-[15.5rem_1fr] xl:gap-12">
      <aside aria-label="Filtros" className="hidden lg:block">
        <div className="sticky top-40 max-h-[calc(100dvh-11rem)] overflow-y-auto pr-2">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="font-sans text-sm font-semibold tracking-wide uppercase">Filtrar</h2>
            {chips.length > 0 && (
              <button type="button" onClick={clear} className="cursor-pointer text-xs text-ink-soft underline underline-offset-2 hover:text-ink">
                Limpiar todo
              </button>
            )}
          </div>
          {panel}
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          {toolbarStart}
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setSheet(true)}>
            <SlidersHorizontal className="size-4" aria-hidden /> Filtros{chips.length ? ` (${chips.length})` : ""}
          </Button>
          <p className="text-sm text-ink-soft" aria-live="polite">
            {plural(sorted.length, "producto")}
          </p>
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="hidden text-ink-soft sm:inline">Ordenar por</span>
            <Select value={parsed.sort} onChange={(e) => go({ ...filters, sort: e.target.value as SortKey, page: 1 })} className="h-9 w-auto min-w-44 text-sm" aria-label="Ordenar por">
              {(relevance ? [{ value: "relevancia" as SortKey, label: "Más relevantes" }, ...SORT_OPTIONS.filter((o) => o.value !== "relevancia")] : SORT_OPTIONS).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>
        </div>

        {chips.length > 0 && (
          <ul className="mb-6 flex flex-wrap gap-2" aria-label="Filtros activos">
            {chips.map((c) => (
              <li key={c.key}>
                <button type="button" onClick={c.remove} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-surface py-1 pr-2 pl-3 text-[13px] hover:border-ink" aria-label={`Quitar filtro ${c.label}`}>
                  {c.label} <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={clear} className="cursor-pointer px-2 py-1 text-[13px] text-ink-soft underline underline-offset-2 hover:text-ink">
                Limpiar
              </button>
            </li>
          </ul>
        )}

        {page.items.length === 0 ? (
          (empty ?? (
            <EmptyState
              title="No hay productos con estos filtros"
              description="Prueba quitando algún filtro o amplía el rango de precio."
              action={
                chips.length > 0 ? (
                  <Button variant="secondary" onClick={clear}>
                    Limpiar filtros
                  </Button>
                ) : undefined
              }
            />
          ))
        ) : (
          <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity md:grid-cols-3 md:gap-x-6", pending && "opacity-60")} aria-busy={pending}>
            {page.items.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} onQuickView={setQuick} showCompare />
              </li>
            ))}
          </ul>
        )}

        {page.pages > 1 && <Pagination className="mt-12" page={page.page} pages={page.pages} hrefFor={(n) => buildHref({ ...filters, sort: parsed.sort, page: n })} />}
      </div>

      <Sheet
        open={sheet}
        onOpenChange={setSheet}
        side="left"
        title="Filtros"
        footer={
          <div className="flex gap-2">
            {chips.length > 0 && (
              <Button variant="secondary" onClick={clear}>
                Limpiar
              </Button>
            )}
            <Button block onClick={() => setSheet(false)}>
              Ver {plural(sorted.length, "producto")}
            </Button>
          </div>
        }
      >
        <div className="px-5">{panel}</div>
      </Sheet>
      <QuickView product={quick} onClose={() => setQuick(null)} />
      <CompareBar />
    </div>
  );
}
