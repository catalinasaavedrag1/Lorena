"use client";

import type { Product, ProductVariant } from "@/domain";
import { MediaImage } from "@/components/art/media-image";
import { ProductArt } from "@/components/art/product-art";
import { useQuery } from "@/hooks/use-store";
import { productVisual } from "@/services/catalog";

/** Imagen principal de un producto: foto subida en administración o ilustración generada desde su tela. */
export function ProductMedia({ product, variant, className, ratio = "portrait", photoIndex = 0 }: { product: Product; variant?: ProductVariant; className?: string; ratio?: "portrait" | "square" | "landscape"; photoIndex?: number }) {
  const visual = useQuery((db) => productVisual(db, product, variant), [product, variant]);
  const photo = product.photos[photoIndex];
  if (photo) return <MediaImage mediaRef={photo} alt={product.name} className={className} />;
  return <ProductArt {...visual} ratio={ratio} className={className} title={`${product.name}${variant ? ` (ilustración)` : ""}`} />;
}
