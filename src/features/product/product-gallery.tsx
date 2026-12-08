"use client";

import { useState, type MouseEvent } from "react";
import { Expand } from "lucide-react";
import type { Product, ProductVariant } from "@/domain";
import { MediaImage } from "@/components/art/media-image";
import { FabricSwatchArt, ProductArt } from "@/components/art/product-art";
import { Dialog } from "@/components/ui/dialog";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { productVisual } from "@/services/catalog";

type View = { id: string; label: string; kind: "photo" | "art" | "detail"; ref?: string; ratio?: "portrait" | "square" | "landscape" };

/** Galería con miniaturas y ampliación con lupa (fotos subidas o ilustraciones de la tela elegida). */
export function ProductGallery({ product, variant }: { product: Product; variant?: ProductVariant }) {
  const visual = useQuery((db) => productVisual(db, product, variant), [product, variant]);
  const views: View[] = [
    ...product.photos.map((ref, i) => ({ id: `p${i}`, label: `Fotografía ${i + 1}`, kind: "photo" as const, ref })),
    { id: "main", label: "Vista principal (ilustración)", kind: "art", ratio: "portrait" },
    { id: "square", label: "Vista cercana (ilustración)", kind: "art", ratio: "square" },
    { id: "detail", label: "Detalle de la tela", kind: "detail" },
  ];
  const [active, setActive] = useState(views[0]!.id);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const current = views.find((v) => v.id === active) ?? views[0]!;

  const render = (v: View, className?: string) =>
    v.kind === "photo" ? (
      <MediaImage mediaRef={v.ref} alt={`${product.name} · ${v.label}`} className={cn("h-full w-full", className)} />
    ) : v.kind === "detail" ? (
      <FabricSwatchArt {...visual} folded={false} className={className} title={`Detalle de la tela de ${product.name}`} />
    ) : (
      <ProductArt {...visual} ratio={v.ratio} className={className} title={`${product.name} (ilustración)`} />
    );

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - box.left) / box.width) * 100}% ${((e.clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <ul className="scrollbar-none flex gap-2 overflow-x-auto md:w-20 md:flex-col" aria-label="Vistas del producto">
        {views.map((v) => (
          <li key={v.id} className="w-16 shrink-0 md:w-full">
            <button type="button" onClick={() => setActive(v.id)} aria-pressed={active === v.id} aria-label={v.label} className={cn("block aspect-square w-full cursor-pointer overflow-hidden rounded-sm border-2 transition-colors", active === v.id ? "border-ink" : "border-transparent hover:border-line-strong")}>
              {render({ ...v, ratio: v.kind === "art" ? "square" : v.ratio }, "h-full w-full")}
            </button>
          </li>
        ))}
      </ul>
      <div className="relative flex-1">
        <div className="group relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-sm bg-linen" onMouseMove={onMove} onClick={() => setZoom(true)}>
          <div className="h-full w-full transition-transform duration-300 ease-out md:group-hover:scale-[1.6]" style={{ transformOrigin: origin }}>
            {render(current, "h-full w-full")}
          </div>
        </div>
        <button type="button" onClick={() => setZoom(true)} className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-medium shadow-soft backdrop-blur hover:bg-white">
          <Expand className="size-3.5" aria-hidden /> Ampliar
        </button>
        {current.kind !== "photo" && <span className="pointer-events-none absolute bottom-3 left-3 rounded-xs bg-white/85 px-1.5 py-0.5 text-[10px] text-ink-soft">Ilustración demo</span>}
      </div>
      <Dialog open={zoom} onOpenChange={setZoom} title={product.name} description={current.label} size="xl">
        <div className="grid gap-4 md:grid-cols-[1fr_14rem]">
          <div className="aspect-[4/5] overflow-hidden rounded-sm bg-linen md:aspect-auto md:h-[70dvh]">{render(current, "h-full w-full")}</div>
          <ul className="grid grid-cols-4 gap-2 md:grid-cols-2 md:content-start">
            {views.map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => setActive(v.id)} aria-pressed={active === v.id} aria-label={v.label} className={cn("block aspect-square w-full cursor-pointer overflow-hidden rounded-sm border-2", active === v.id ? "border-ink" : "border-transparent")}>
                  {render({ ...v, ratio: v.kind === "art" ? "square" : v.ratio }, "h-full w-full")}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Dialog>
    </div>
  );
}
