"use client";

import Link from "next/link";
import { use } from "react";
import { ArrowRight, Scissors } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader } from "@/components/layout/page-header";
import { useQuery } from "@/hooks/use-store";
import { breadcrumbs, categoryBySlug, categoryHref, childrenOf, configuratorPath, productsInCategory } from "@/services/catalog";
import { ProductListing } from "./product-listing";

export function CategoryView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const data = useQuery(
    (db) => {
      const category = categoryBySlug(db, slug);
      if (!category || !category.active) return null;
      const children = childrenOf(db, category.id);
      const parentChildren = category.parentId ? childrenOf(db, category.parentId) : [];
      const custom = [...children, ...parentChildren].find((c) => c.configuratorId);
      return {
        category,
        crumbs: [{ label: "Inicio", href: "/" }, ...breadcrumbs(db, category.id).slice(0, -1), { label: category.name }],
        siblings: (children.length ? children : parentChildren).map((c) => ({ id: c.id, name: c.name, href: categoryHref(db, c), current: c.id === category.id, custom: !!c.configuratorId })),
        parentHref: category.parentId ? categoryHref(db, db.categories.find((c) => c.id === category.parentId)!) : undefined,
        products: productsInCategory(db, category.id),
        custom: custom?.configuratorId ? { name: custom.name, href: configuratorPath(db, custom.configuratorId) } : undefined,
      };
    },
    [slug],
  );

  if (!data)
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Categoría no encontrada"
          description="Revisa el menú para explorar las categorías disponibles."
          action={
            <Link href="/" className={buttonClass("primary")}>
              Ir al inicio
            </Link>
          }
        />
      </div>
    );

  const { category } = data;
  return (
    <div className="container-page pb-10">
      <PageHeader breadcrumbs={data.crumbs} title={category.name} description={category.description}>
        {data.siblings.length > 0 && (
          <nav aria-label="Subcategorías" className="mt-6">
            <ul className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
              {data.parentHref && (
                <li className="shrink-0">
                  <Link href={data.parentHref} className="inline-flex h-9 items-center rounded-full border border-line-strong px-4 text-sm hover:border-ink">
                    Todo
                  </Link>
                </li>
              )}
              {data.siblings.map((s) => (
                <li key={s.id} className="shrink-0">
                  <Link
                    href={s.href}
                    aria-current={s.current ? "page" : undefined}
                    className={
                      s.current
                        ? "inline-flex h-9 items-center rounded-full bg-ink px-4 text-sm text-white"
                        : "inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-4 text-sm hover:border-ink"
                    }
                  >
                    {s.custom && <Scissors className="size-3.5" aria-hidden />}
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </PageHeader>
      <ProductListing
        products={data.products}
        basePath={`/categoria/${category.slug}`}
        toolbarStart={
          data.custom ? (
            <Link href={data.custom.href} className="order-last inline-flex w-full items-center justify-between gap-3 rounded-sm bg-olive-soft px-4 py-3 text-sm text-olive-deep sm:order-none sm:w-auto sm:py-2">
              <span>
                <Scissors className="mr-1.5 inline size-4 align-[-3px]" aria-hidden />
                ¿No encuentras tu medida? <span className="font-medium">{data.custom.name}</span>
              </span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          ) : undefined
        }
      />
    </div>
  );
}
