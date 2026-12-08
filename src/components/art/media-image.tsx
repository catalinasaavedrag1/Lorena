"use client";

import { ImageOff } from "lucide-react";
import { useMediaUrl } from "@/hooks/use-media";
import { cn } from "@/lib/cn";
import { ProductArt } from "./product-art";

/**
 * Muestra un medio local: `idb:<id>` (foto subida, IndexedDB) o
 * `art:<render>:<hex>` (ilustración demostrativa).
 */
export function MediaImage({ mediaRef, alt, className }: { mediaRef: string | undefined; alt: string; className?: string }) {
  const url = useMediaUrl(mediaRef);
  if (mediaRef?.startsWith("art:")) {
    const [, render, hex] = mediaRef.split(":");
    return (
      <div className={cn("relative overflow-hidden bg-linen", className)}>
        <ProductArt render={render ?? "armchair"} hex={hex ?? "#B3A893"} texture="lino" title={alt} />
        <span className="absolute bottom-1.5 left-1.5 rounded-xs bg-white/85 px-1.5 py-0.5 text-[10px] text-ink-soft">Ilustración demo</span>
      </div>
    );
  }
  if (mediaRef?.startsWith("idb:")) {
    if (!url) return <div className={cn("skeleton-shimmer", className)} aria-label={alt} role="img" />;
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={alt} className={cn("object-cover", className)} />;
  }
  return (
    <div className={cn("flex items-center justify-center bg-linen text-ink-faint", className)} role="img" aria-label={alt}>
      <ImageOff className="size-5" aria-hidden />
    </div>
  );
}
