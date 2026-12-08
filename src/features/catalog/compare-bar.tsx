"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { useQuery, useSession } from "@/hooks/use-store";
import { productById } from "@/services/catalog";
import { clearCompare, toggleCompare } from "@/services/preferences";
import { ProductMedia } from "./product-media";

/** Barra flotante con los productos elegidos para comparar. */
export function CompareBar() {
  const ids = useSession((s) => s.compare.products);
  const products = useQuery((db) => ids.map((id) => productById(db, id)).filter((p) => !!p), [ids]);
  if (!products.length) return null;
  return (
    <div role="region" aria-label="Comparador de productos" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 shadow-lift backdrop-blur animate-rise">
      <div className="container-page flex items-center gap-3 py-3">
        <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
          {products.map((p) => (
            <li key={p.id} className="relative size-12 shrink-0 overflow-hidden rounded-sm bg-linen">
              <ProductMedia product={p} ratio="square" className="h-full w-full" />
              <button type="button" onClick={() => toggleCompare("products", p.id)} className="absolute top-0.5 right-0.5 grid size-5 cursor-pointer place-items-center rounded-full bg-surface/90 text-ink" aria-label={`Quitar ${p.name} de la comparación`}>
                <X className="size-3" />
              </button>
            </li>
          ))}
          <li className="hidden self-center pl-2 text-sm text-ink-soft sm:block">{products.length} de 4 para comparar</li>
        </ul>
        <button type="button" onClick={() => clearCompare("products")} className="cursor-pointer text-sm text-ink-soft underline underline-offset-2 hover:text-ink">
          Limpiar
        </button>
        <Link href="/comparar" className={buttonClass("primary", "md")} aria-disabled={products.length < 2}>
          Comparar{products.length < 2 ? " (elige 2)" : ""}
        </Link>
      </div>
    </div>
  );
}
