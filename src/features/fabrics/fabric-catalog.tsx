"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Scissors, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/misc";
import { FabricCard } from "@/features/catalog/fabric-card";
import { APP } from "@/config/app";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, plural } from "@/lib/format";
import { childrenOf, categoryHref, paginate } from "@/services/catalog";
import { computeFabricFacets, FABRIC_FACET_ORDER, FABRIC_SORTS, fabricFiltersFromParams, fabricParams, filterFabrics, sortFabrics, type FabricFacetKey, type FabricSort } from "@/services/fabrics";
import { FabricCompareBar } from "./compare-bar";
import { ActiveFilterChips, FabricFacetPanel, type ActiveChip } from "./fabric-filters";
import { FabricQuickActions } from "./fabric-quick-actions";
import { fabricCatalogBase, priceRange } from "./lib";

type Parsed = ReturnType<typeof fabricFiltersFromParams>;
type Chip = ActiveChip & { remove: { kind: "categoria" | "precio" | "q" } | { kind: "facet"; key: FabricFacetKey; value: string } };

/** Catálogo maestro de telas con facetas sincronizadas con la URL. */
export function FabricCatalog() {
  const db = useDb();
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const state = useMemo(() => fabricFiltersFromParams(new URLSearchParams(query)), [query]);
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [draftQ, setDraftQ] = useState(state.q ?? "");
  const qTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (latest.current === query) latest.current = null;
  }, [query]);

  const { category, fabrics: base } = useMemo(() => fabricCatalogBase(db, state.categoria), [db, state.categoria]);
  const filtered = useMemo(() => filterFabrics(db, base, state), [db, base, state]);
  const facets = useMemo(() => computeFabricFacets(db, base, state), [db, base, state]);
  const sorted = useMemo(() => sortFabrics(filtered, state.sort), [filtered, state.sort]);
  const page = paginate(sorted, state.page, APP.pageSize);
  const bounds = useMemo(() => priceRange(base), [base]);
  const telas = db.categories.find((c) => c.kind === "fabrics" && !c.parentId);
  const subcategories = telas ? childrenOf(db, telas.id) : [];

  /** Aplica un cambio sobre el estado más reciente de la URL (sin desplazar la página). */
  const navigate = (mutate: (f: Parsed) => Parsed) => {
    const current = fabricFiltersFromParams(new URLSearchParams(latest.current ?? query));
    const qs = fabricParams(mutate(current)).toString();
    latest.current = qs;
    startTransition(() => router.replace(qs ? `/telas?${qs}` : "/telas", { scroll: false }));
  };

  const toggle = (key: FabricFacetKey, value: string) =>
    navigate((f) => {
      const cur = f.values[key] ?? [];
      return { ...f, page: 1, values: { ...f.values, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] } };
    });
  const setPrice = (min?: number, max?: number) => navigate((f) => ({ ...f, page: 1, priceMin: min, priceMax: max }));
  const clearAll = () => {
    clearTimeout(qTimer.current);
    setDraftQ("");
    setResetKey((k) => k + 1);
    navigate((f) => ({ values: {}, sort: f.sort, page: 1, categoria: undefined }));
  };

  const chips: Chip[] = [];
  if (category) chips.push({ id: "categoria", label: `Categoría: ${category.name}`, remove: { kind: "categoria" } });
  for (const key of FABRIC_FACET_ORDER) {
    const facet = facets.find((x) => x.key === key);
    for (const value of state.values[key] ?? []) {
      const opt = facet?.options.find((o) => o.value === value);
      const label = facet?.kind === "toggle" ? (facet?.label ?? key) : `${facet?.label ?? key}: ${opt?.label ?? value}`;
      chips.push({ id: `${key}-${value}`, label, remove: { kind: "facet", key, value } });
    }
  }
  if (state.priceMin != null || state.priceMax != null)
    chips.push({ id: "precio", label: `Precio: ${formatCLP(state.priceMin ?? bounds.min)} – ${formatCLP(state.priceMax ?? bounds.max)}`, remove: { kind: "precio" } });
  if (state.q) chips.push({ id: "q", label: `Búsqueda: «${state.q}»`, remove: { kind: "q" } });

  const removeChip = (id: string) => {
    const chip = chips.find((c) => c.id === id);
    if (!chip) return;
    const r = chip.remove;
    if (r.kind === "facet") toggle(r.key, r.value);
    else if (r.kind === "categoria") navigate((f) => ({ ...f, page: 1, categoria: undefined }));
    else if (r.kind === "precio") {
      setResetKey((k) => k + 1);
      setPrice(undefined, undefined);
    } else {
      clearTimeout(qTimer.current);
      setDraftQ("");
      navigate((f) => ({ ...f, page: 1, q: undefined }));
    }
  };
  const activeCount = chips.length;

  const panel = (inSheet: boolean) => (
    <FabricFacetPanel facets={facets} filters={state} bounds={bounds} onToggle={toggle} onPrice={setPrice} resetKey={resetKey} className={inSheet ? "border-t-0 px-5" : undefined} />
  );

  const title = category?.name ?? "Telas";
  return (
    <div className="container-page pb-16">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Telas", href: "/telas" }, ...(category ? [{ label: category.name }] : [])]}
        eyebrow="Catálogo maestro"
        title={title}
        description={category?.description ?? "Linos, algodones, terciopelos y telas técnicas para confección, tapicería y compra por metro. Filtra por uso, color o resistencia y pide muestras antes de decidir."}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/telas/muestras">
                <Scissors aria-hidden /> Pedir muestras
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/telas/comparar">Comparar telas</Link>
            </Button>
          </>
        }
      />

      {subcategories.length > 0 && (
        <nav aria-label="Subcategorías de telas" className="scrollbar-none -mx-4 mb-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex gap-2">
            <li>
              <Link href="/telas" aria-current={!category ? "page" : undefined} className={cn("inline-flex h-9 items-center rounded-full border px-4 text-[13px] whitespace-nowrap transition-colors", !category ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink")}>
                Todas
              </Link>
            </li>
            {subcategories.map((c) => {
              const on = category?.id === c.id;
              return (
                <li key={c.id}>
                  <Link href={categoryHref(db, c)} aria-current={on ? "page" : undefined} className={cn("inline-flex h-9 items-center rounded-full border px-4 text-[13px] whitespace-nowrap transition-colors", on ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink")}>
                    {c.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <div className="lg:grid lg:grid-cols-[17rem_1fr] lg:gap-10">
        <aside aria-label="Filtros de telas" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-2 pb-6">
            <p className="eyebrow mb-3">Filtrar</p>
            {panel(false)}
          </div>
        </aside>

        <div ref={resultsRef} className="min-w-0 scroll-mt-28">
          <div className="flex flex-wrap items-center gap-3 border-b border-line pb-4">
            <Button variant="secondary" className="lg:hidden" onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
              <SlidersHorizontal aria-hidden /> Filtros{activeCount ? ` (${activeCount})` : ""}
            </Button>
            <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
              <label htmlFor="fabric-q" className="sr-only">
                Buscar en telas
              </label>
              <Input
                id="fabric-q"
                type="search"
                placeholder="Buscar por nombre, código o color"
                prefixNode={<Search className="size-4" aria-hidden />}
                value={draftQ}
                onChange={(e) => {
                  const v = e.target.value;
                  setDraftQ(v);
                  clearTimeout(qTimer.current);
                  qTimer.current = setTimeout(() => navigate((f) => ({ ...f, page: 1, q: v.trim() || undefined })), 350);
                }}
              />
            </div>
            <p className="text-sm text-ink-soft sm:ml-auto" aria-live="polite" aria-atomic="true">
              {plural(filtered.length, "tela")}
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="fabric-sort" className="text-[13px] whitespace-nowrap text-ink-soft">
                Ordenar por
              </label>
              <Select id="fabric-sort" value={state.sort} onChange={(e) => navigate((f) => ({ ...f, page: 1, sort: e.target.value as FabricSort }))} className="h-9 w-auto text-sm">
                {FABRIC_SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <ActiveFilterChips chips={chips} onRemove={removeChip} onClear={clearAll} className="pt-4" />

          <div aria-busy={pending} className={cn("pt-6 transition-opacity", pending && "opacity-60")}>
            {page.items.length === 0 ? (
              <EmptyState
                icon={<Search />}
                title="No encontramos telas con estos filtros"
                description="Prueba quitando algún filtro o busca con otras palabras. También puedes pedirnos muestras para ver colores en persona."
                action={
                  <>
                    <Button onClick={clearAll}>Limpiar filtros</Button>
                    <Button asChild variant="secondary">
                      <Link href="/telas/muestras">Ver muestras</Link>
                    </Button>
                  </>
                }
              />
            ) : (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
                {page.items.map((f) => (
                  <li key={f.id} className="flex">
                    <FabricCard fabric={f} className="w-full" action={<FabricQuickActions fabric={f} />} />
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              className="mt-12"
              page={page.page}
              pages={page.pages}
              onPage={(p) => {
                navigate((f) => ({ ...f, page: p }));
                resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            />
          </div>
        </div>
      </div>

      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        side="left"
        title="Filtrar telas"
        footer={
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={clearAll} disabled={!activeCount}>
              Limpiar
            </Button>
            <Button className="min-w-0 flex-1" onClick={() => setSheetOpen(false)}>
              Ver {plural(filtered.length, "tela")}
            </Button>
          </div>
        }
      >
        {panel(true)}
      </Sheet>

      <FabricCompareBar />
    </div>
  );
}
