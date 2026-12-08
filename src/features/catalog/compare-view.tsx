"use client";

import Link from "next/link";
import { GitCompareArrows, X } from "lucide-react";
import type { Product } from "@/domain";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { Price } from "@/components/ui/misc";
import { AVAILABILITY, COMMERCE_MODE_LABELS, PATTERN_LABELS, TEXTURE_LABELS, USAGE_LABELS } from "@/data/vocabulary";
import { useHydrated, useQuery, useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatDays } from "@/lib/format";
import { attributeValue, displayPrice, productAvailability, productById, productFacts } from "@/services/catalog";
import { clearCompare, toggleCompare } from "@/services/preferences";
import { ProductMedia } from "./product-media";

/** Comparación de hasta 4 productos lado a lado, resaltando diferencias. */
export function CompareView() {
  const hydrated = useHydrated();
  const ids = useSession((s) => s.compare.products);
  const rows = useQuery(
    (db) => {
      const products = ids.map((id) => productById(db, id)).filter((p): p is Product => !!p);
      const line = (label: string, fn: (p: Product) => string | undefined) => ({ label, values: products.map((p) => fn(p) ?? "—") });
      return {
        products,
        lines: [
          line("Tipo de compra", (p) => COMMERCE_MODE_LABELS[p.commerceMode]),
          line("Disponibilidad", (p) => AVAILABILITY[productAvailability(p)].label),
          line("Composición", (p) => productFacts(db, p).composition),
          line("Material", (p) => productFacts(db, p).materialName),
          line("Textura", (p) => {
            const t = productFacts(db, p).texture;
            return t ? TEXTURE_LABELS[t] : undefined;
          }),
          line("Diseño", (p) => {
            const t = productFacts(db, p).pattern;
            return t ? PATTERN_LABELS[t] : undefined;
          }),
          line("Uso", (p) => {
            const u = productFacts(db, p).usage;
            return u ? USAGE_LABELS[u] : undefined;
          }),
          line("Antimanchas", (p) => (productFacts(db, p).stainResistant ? "Sí" : "No")),
          line("Apto mascotas", (p) => (productFacts(db, p).petFriendly ? "Sí" : "No")),
          line("Colores", (p) => [...new Set(p.variants.map((v) => attributeValue(db, v.colorId)?.label).filter(Boolean))].join(", ")),
          line("Medidas", (p) => [...new Set(p.variants.map((v) => attributeValue(db, v.sizeId)?.label).filter(Boolean))].join(", ")),
          line("Plazo", (p) => formatDays(p.leadTime)),
        ],
      };
    },
    [ids],
  );

  if (!hydrated) return <PageSkeleton />;
  const { products, lines } = rows;
  return (
    <div className="container-page pb-10">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Comparar productos" }]}
        title="Comparar productos"
        description="Elige hasta 4 productos desde los listados con el botón Comparar."
        actions={
          products.length > 0 ? (
            <button type="button" onClick={() => clearCompare("products")} className="cursor-pointer text-sm underline underline-offset-2">
              Vaciar comparación
            </button>
          ) : undefined
        }
      />
      {products.length === 0 ? (
        <EmptyState
          icon={<GitCompareArrows />}
          title="Aún no hay productos para comparar"
          description="En cualquier listado, pasa el cursor sobre un producto y presiona Comparar."
          action={
            <Link href="/buscar" className={buttonClass("primary")}>
              Ver catálogo
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] table-fixed border-collapse text-sm">
            <caption className="sr-only">Comparación de productos</caption>
            <thead>
              <tr>
                <th scope="col" className="w-36 align-bottom" />
                {products.map((p) => {
                  const price = displayPrice(p);
                  return (
                    <th key={p.id} scope="col" className="px-3 pb-4 text-left align-top font-normal">
                      <div className="relative">
                        <div className="aspect-square overflow-hidden rounded-sm bg-linen">
                          <ProductMedia product={p} ratio="square" className="h-full w-full" />
                        </div>
                        <button type="button" onClick={() => toggleCompare("products", p.id)} className="absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-full bg-surface/90 shadow-soft" aria-label={`Quitar ${p.name}`}>
                          <X className="size-4" />
                        </button>
                      </div>
                      <Link href={`/producto/${p.slug}`} className="mt-3 block font-serif text-base leading-snug hover:text-olive-deep">
                        {p.name}
                      </Link>
                      <Price className="mt-1" size="sm" amount={price.amount} prefix={price.prefix} note={price.amount ? undefined : price.note} />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => {
                const differs = new Set(l.values).size > 1;
                return (
                  <tr key={l.label} className="border-t border-line">
                    <th scope="row" className="py-3 pr-3 text-left align-top font-normal text-ink-soft">
                      {l.label}
                    </th>
                    {l.values.map((v, i) => (
                      <td key={i} className={cn("px-3 py-3 align-top", differs && "font-medium text-ink")}>
                        {v}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-4 text-xs text-ink-soft">En negrita, los atributos en que los productos difieren.</p>
        </div>
      )}
    </div>
  );
}
