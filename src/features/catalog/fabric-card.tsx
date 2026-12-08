"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Fabric } from "@/domain";
import { FabricSwatchArt } from "@/components/art/product-art";
import { MediaImage } from "@/components/art/media-image";
import { Badge } from "@/components/ui/feedback";
import { Swatch } from "@/components/ui/misc";
import { AVAILABILITY } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { fabricAvailability } from "@/services/inventory";
import { FavoriteButton } from "./favorite-button";

/** Tarjeta de tela del catálogo maestro. */
export function FabricCard({ fabric, className, action }: { fabric: Fabric; className?: string; action?: ReactNode }) {
  const db = useDb();
  const [idx, setIdx] = useState(0);
  const v = fabric.variants[idx] ?? fabric.variants[0]!;
  const availability = fabricAvailability(db, fabric);
  const href = `/telas/${fabric.slug}${idx > 0 ? `?color=${v.id}` : ""}`;
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative aspect-square overflow-hidden rounded-sm bg-linen">
        {fabric.photos[0] ? (
          <MediaImage mediaRef={fabric.photos[0]} alt={fabric.name} className="h-full w-full" />
        ) : (
          <FabricSwatchArt hex={v.hex} accentHex={v.accentHex} pattern={fabric.pattern} texture={fabric.texture} title={`${fabric.name}, color ${v.name}`} className="transition-transform duration-700 group-hover:scale-[1.03]" />
        )}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          {fabric.stainResistant && <Badge className="bg-surface/90">Antimanchas</Badge>}
          {fabric.petFriendly && <Badge className="bg-surface/90">Apta mascotas</Badge>}
        </div>
        <FavoriteButton kind="fabrics" id={fabric.id} name={fabric.name} className="absolute top-2.5 right-2.5 z-10" />
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <div className="mb-2 flex flex-wrap gap-0.5" role="group" aria-label={`Colores de ${fabric.name}`}>
          {fabric.variants.slice(0, 7).map((x, i) => (
            <Swatch key={x.id} size="sm" hex={x.hex} accentHex={x.accentHex} label={x.name} selected={i === idx} onClick={() => setIdx(i)} />
          ))}
          {fabric.variants.length > 7 && <span className="ml-1 self-center text-xs text-ink-soft">+{fabric.variants.length - 7}</span>}
        </div>
        <p className="text-[11px] tracking-wider text-ink-soft uppercase">{fabric.code}</p>
        <h3 className="text-[15px] leading-snug">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] hover:text-olive-deep">
            {fabric.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-ink-soft">{fabric.composition}</p>
        <p className="mt-1 text-sm">
          <span className="font-medium tabular-nums">{formatCLP(fabric.pricePerMeter)}</span> <span className="text-ink-soft">/ metro</span>
        </p>
        {availability !== "in_stock" && <p className="mt-0.5 text-xs text-ink-soft">{AVAILABILITY[availability].label}</p>}
        {action && <div className="relative z-10 mt-3">{action}</div>}
      </div>
    </article>
  );
}
