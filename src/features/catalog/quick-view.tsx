"use client";

import Link from "next/link";
import type { Product } from "@/domain";
import { Dialog } from "@/components/ui/dialog";
import { PurchasePanel, useVariantSelection } from "@/features/product/purchase-panel";
import { ProductMedia } from "./product-media";

/** Vista rápida de un producto sin salir del listado. */
export function QuickView({ product, onClose }: { product: Product | null; onClose: () => void }) {
  return (
    <Dialog open={!!product} onOpenChange={(o) => !o && onClose()} title={product?.name ?? "Producto"} description="Vista rápida" size="lg">
      {product && <QuickViewBody key={product.id} product={product} onClose={onClose} />}
    </Dialog>
  );
}

function QuickViewBody({ product, onClose }: { product: Product; onClose: () => void }) {
  const state = useVariantSelection(product);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="aspect-[4/5] overflow-hidden rounded-sm bg-linen">
        <ProductMedia product={product} variant={state.variant} className="h-full w-full" />
      </div>
      <div>
        <p className="text-sm leading-relaxed text-ink-soft">{product.shortDescription}</p>
        <div className="mt-5">
          <PurchasePanel product={product} state={state} compact onDone={onClose} />
        </div>
        <Link href={`/producto/${product.slug}${state.variant ? `?variante=${state.variant.id}` : ""}`} onClick={onClose} className="mt-5 inline-block text-sm font-medium underline underline-offset-4">
          Ver ficha completa
        </Link>
      </div>
    </div>
  );
}
