"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, GitCompareArrows } from "lucide-react";
import type { Product } from "@/domain";
import { Badge } from "@/components/ui/feedback";
import { Price, Swatch } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { AVAILABILITY } from "@/data/vocabulary";
import { useQuery, useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { attributeValue, displayPrice, productAvailability, productVisual } from "@/services/catalog";
import { toggleCompare } from "@/services/preferences";
import { FavoriteButton } from "./favorite-button";
import { ProductMedia } from "./product-media";

const BADGE_LABEL: Record<Product["badges"][number], string> = { nuevo: "Nuevo", "mas-vendido": "Más vendido", destacado: "Destacado", temporada: "Temporada", oferta: "Oferta" };

/**
 * Tarjeta de producto del catálogo. Con `preview` (editor del admin) no enlaza a
 * la ficha, porque el producto aún puede no existir en la tienda.
 */
export function ProductCard({
  product,
  onQuickView,
  showCompare,
  className,
  sizes = "md",
  preview,
}: {
  product: Product;
  onQuickView?: (p: Product) => void;
  showCompare?: boolean;
  className?: string;
  sizes?: "sm" | "md";
  preview?: boolean;
}) {
  const colors = useQuery(
    (db) =>
      [...new Map(product.variants.filter((v) => v.colorId).map((v) => [v.colorId!, v])).values()].map((v) => ({
        id: v.colorId!,
        variant: v,
        label: attributeValue(db, v.colorId)?.label ?? v.sku,
        visual: productVisual(db, product, v),
      })),
    [product],
  );
  const [colorIdx, setColorIdx] = useState(0);
  const active = colors[colorIdx];
  const price = displayPrice(product);
  const availability = productAvailability(product);
  const comparing = useSession((s) => s.compare.products.includes(product.id));
  const href = `/producto/${product.slug}${active && colorIdx > 0 ? `?variante=${active.variant.id}` : ""}`;
  const mode = product.commerceMode === "made_to_measure" ? "A medida" : product.commerceMode === "service" || product.priceMode === "quote" ? "Cotización" : null;

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-linen">
        {preview ? (
          <ProductMedia product={product} variant={active?.variant} className="h-full w-full" />
        ) : (
          <Link href={href} tabIndex={-1} aria-hidden className="block h-full">
            <ProductMedia product={product} variant={active?.variant} className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.025]" />
          </Link>
        )}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          {product.badges.slice(0, 2).map((b) => (
            <Badge key={b} tone={b === "oferta" ? "accent" : "neutral"} className="bg-surface/90 backdrop-blur">
              {BADGE_LABEL[b]}
            </Badge>
          ))}
          {mode && <Badge tone="olive" className="bg-olive-soft/95">{mode}</Badge>}
        </div>
        <FavoriteButton kind="products" id={product.id} name={product.name} className="absolute top-2.5 right-2.5" />
        {(onQuickView || showCompare) && (
          <div className="absolute inset-x-2.5 bottom-2.5 flex gap-2 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
            {onQuickView && (
              <button type="button" onClick={() => onQuickView(product)} className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm bg-surface/95 text-[13px] font-medium shadow-soft backdrop-blur hover:bg-white">
                <Eye className="size-4" aria-hidden /> Vista rápida
              </button>
            )}
            {showCompare && (
              <button
                type="button"
                aria-pressed={comparing}
                onClick={() => {
                  const r = toggleCompare("products", product.id);
                  if (!r.ok) toast({ title: "Puedes comparar hasta 4 productos", description: "Quita uno para agregar otro.", tone: "error", action: { label: "Ver comparación", href: "/comparar" } });
                }}
                className={cn("inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 text-[13px] font-medium shadow-soft backdrop-blur", comparing ? "bg-ink text-white" : "bg-surface/95 hover:bg-white")}
                aria-label={comparing ? `Quitar ${product.name} de la comparación` : `Comparar ${product.name}`}
              >
                <GitCompareArrows className="size-4" aria-hidden />
                <span className="sr-only md:not-sr-only">{comparing ? "Comparando" : "Comparar"}</span>
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-3">
        {colors.length > 1 && (
          <div className="mb-2 flex flex-wrap items-center gap-0.5" role="group" aria-label={`Colores de ${product.name}`}>
            {colors.slice(0, 6).map((c, i) => (
              <Swatch key={c.id} size="sm" hex={c.visual.hex} accentHex={c.visual.accentHex} label={c.label} selected={i === colorIdx} onClick={() => setColorIdx(i)} />
            ))}
            {colors.length > 6 && <span className="ml-1 text-xs text-ink-soft">+{colors.length - 6}</span>}
          </div>
        )}
        <h3 className={cn("leading-snug", sizes === "sm" ? "text-sm" : "text-[15px]")}>
          {preview ? (
            product.name
          ) : (
            <Link href={href} className="after:absolute after:inset-0 after:content-[''] hover:text-olive-deep focus-visible:outline-none [&:focus-visible]:after:outline-2 [&:focus-visible]:after:outline-olive">
              {product.name}
            </Link>
          )}
        </h3>
        <Price className="mt-1" size="sm" amount={price.amount} prefix={price.prefix} compareAt={price.compareAt} note={price.amount ? undefined : price.note} />
        {availability !== "in_stock" && <p className="mt-1 text-xs text-ink-soft">{AVAILABILITY[availability].label}</p>}
      </div>
    </article>
  );
}
