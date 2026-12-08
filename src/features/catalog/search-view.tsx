"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { ArrowRight, SearchX } from "lucide-react";
import { ItemThumb } from "@/components/art/item-thumb";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { useDb } from "@/hooks/use-store";
import { activeProducts, productById } from "@/services/catalog";
import { rememberSearch } from "@/services/preferences";
import { POPULAR_SEARCHES, SEARCH_GROUP_LABELS, search } from "@/services/search";
import { SearchBox } from "@/components/layout/search-box";
import type { Product } from "@/domain";
import { ProductListing } from "./product-listing";

/** Resultados de búsqueda: productos con filtros + telas, servicios, categorías e inspiración. */
export function SearchView() {
  const db = useDb();
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const results = useMemo(() => (q ? search(db, q, 8) : null), [db, q]);
  useEffect(() => {
    if (q) rememberSearch(q);
  }, [q]);

  const { products, relevance } = useMemo(() => {
    if (!results) return { products: activeProducts(db), relevance: undefined };
    const hits = results.all.filter((h) => h.group === "productos" || (h.group === "servicios" && h.href.startsWith("/producto/")));
    const list = hits.map((h) => productById(db, h.id)).filter((p): p is Product => !!p);
    return { products: list, relevance: new Map(hits.map((h) => [h.id, h.score])) };
  }, [db, results]);

  const others = results?.groups.filter((g) => g.group !== "productos") ?? [];
  const nothing = results && results.total === 0;

  return (
    <div className="container-page pb-10">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: q ? "Búsqueda" : "Catálogo" }]}
        title={q ? <>Resultados para “{q}”</> : "Todos los productos"}
        description={q ? (nothing ? undefined : `${results!.total} coincidencias en productos, telas, servicios e inspiración.`) : "Explora el catálogo completo con filtros y orden."}
      >
        <SearchBox className="mt-6 max-w-xl" size="lg" />
      </PageHeader>

      {nothing ? (
        <EmptyState
          icon={<SearchX />}
          title={`No encontramos resultados para “${q}”`}
          description="Revisa la ortografía, usa menos palabras o prueba con un término más general."
          action={
            <div className="flex flex-col items-center gap-5">
              <ul className="flex flex-wrap justify-center gap-2">
                {POPULAR_SEARCHES.map((t) => (
                  <li key={t}>
                    <Link href={`/buscar?q=${encodeURIComponent(t)}`} className="inline-flex rounded-full border border-line-strong px-3 py-1 text-sm hover:border-ink">
                      {t}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/a-medida" className={buttonClass("secondary")}>
                  Confección a medida
                </Link>
                <Link href="/tapiceria/cotizar" className={buttonClass("secondary")}>
                  Cotizar tapicería
                </Link>
                <Link href="/ayuda/contacto" className={buttonClass("secondary")}>
                  Escríbenos
                </Link>
              </div>
            </div>
          }
        />
      ) : (
        <>
          {others.length > 0 && (
            <div className="mb-12 grid gap-8 border-y border-line py-8 md:grid-cols-2 xl:grid-cols-4">
              {others.map((g) => (
                <section key={g.group} aria-label={SEARCH_GROUP_LABELS[g.group]}>
                  <h2 className="eyebrow mb-3">{SEARCH_GROUP_LABELS[g.group]}</h2>
                  <ul className="space-y-2.5">
                    {g.hits.slice(0, 5).map((h) => (
                      <li key={h.id}>
                        <Link href={h.href} className="group flex items-center gap-3">
                          {h.visual ? (
                            <ItemThumb visual={h.group === "telas" ? { ...h.visual, render: "swatch" } : h.visual} className="size-11 shrink-0 overflow-hidden rounded-sm" />
                          ) : (
                            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-sm bg-linen text-ink-soft">
                              <ArrowRight className="size-4" />
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate text-sm group-hover:text-olive-deep">{h.title}</span>
                            <span className="block truncate text-xs text-ink-soft">{h.price ?? h.subtitle}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {g.group === "telas" && (
                    <Link href="/telas" className="mt-3 inline-block text-xs font-medium underline underline-offset-2">
                      Ver catálogo de telas
                    </Link>
                  )}
                </section>
              ))}
            </div>
          )}
          {products.length > 0 ? (
            <ProductListing key={q} products={products} basePath="/buscar" preserve={{ q }} relevance={relevance} />
          ) : (
            <p className="text-sm text-ink-soft">No hay productos que coincidan; revisa los demás resultados de arriba.</p>
          )}
        </>
      )}
    </div>
  );
}
