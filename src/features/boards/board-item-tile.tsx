"use client";

import { StickyNote } from "lucide-react";
import type { BoardItem, Db } from "@/domain";
import { ItemThumb } from "@/components/art/item-thumb";
import { MediaImage } from "@/components/art/media-image";
import { ProductArt } from "@/components/art/product-art";
import { cn } from "@/lib/cn";
import { configuratorPath } from "@/services/catalog";
import { boardItemVisual } from "@/services/boards";
import { readableOn } from "./color";

const CONFIG_RENDER: Record<string, string> = { cortinas: "curtain", manteles: "tablecloth", sabanas: "bed-set", fundas: "sofa-cover", cojines: "cushion", tapiceria: "armchair" };

/** Título, enlace y precio referencial (si aplica) de un ítem de tablero. */
export function describeBoardItem(db: Db, item: BoardItem) {
  if (item.kind === "configuration") {
    const c = db.configurations.find((x) => x.id === item.refId);
    return { title: c?.name ?? item.label ?? "Configuración", href: c ? `${configuratorPath(db, c.configuratorId)}?config=${c.id}` : undefined, kindLabel: "Configuración" };
  }
  if (item.kind === "photo") return { title: item.label ?? "Foto", href: undefined, kindLabel: "Foto" };
  if (item.kind === "color") return { title: item.label ?? item.hex ?? "Color", href: undefined, kindLabel: "Color" };
  if (item.kind === "note") return { title: "Nota", href: undefined, kindLabel: "Nota" };
  const v = boardItemVisual(db, item);
  const kindLabel = { product: "Producto", fabric: "Tela", room: "Ambiente" }[item.kind];
  return { title: v.title, href: v.href, kindLabel };
}

/** Miniatura de un ítem de tablero (producto, tela, ambiente, color, nota, configuración o foto). */
export function BoardItemTile({ db, item, className, compact }: { db: Db; item: BoardItem; className?: string; compact?: boolean }) {
  const base = cn("relative overflow-hidden bg-linen", className);
  if (item.kind === "color") {
    const hex = item.hex ?? "#D9CFC1";
    return (
      <div className={base} style={{ background: hex }} role="img" aria-label={`Color ${item.label ?? hex}`}>
        {!compact && (
          <span className="absolute bottom-2 left-2 text-[12px] font-medium" style={{ color: readableOn(hex) }}>
            {item.label ?? hex}
            <span className="block text-[11px] font-normal opacity-80">{hex.toUpperCase()}</span>
          </span>
        )}
      </div>
    );
  }
  if (item.kind === "note")
    return (
      <div className={cn(base, "bg-sand-soft/70 p-3")}>
        <StickyNote className="size-4 text-ink-soft" aria-hidden />
        {!compact && <p className="mt-2 line-clamp-6 text-[13px] leading-snug text-ink">{item.text}</p>}
      </div>
    );
  if (item.kind === "photo") return <MediaImage mediaRef={item.mediaId} alt={item.label ?? "Foto"} className={base} />;
  if (item.kind === "configuration") {
    const c = db.configurations.find((x) => x.id === item.refId);
    return (
      <div className={base}>
        <ProductArt render={CONFIG_RENDER[c?.configuratorId ?? "cortinas"] ?? "curtain"} hex={item.hex ?? "#D9CFC1"} ratio="square" title={c?.name} />
      </div>
    );
  }
  const v = boardItemVisual(db, item);
  if ("room" in v && v.room) return <ItemThumb visual={{ render: "room", roomId: v.room.id, hex: v.room.palette.wall }} className={base} title={v.title} />;
  if ("visual" in v && v.visual) return <ItemThumb visual={v.visual} ratio="square" className={base} title={v.title} />;
  return <div className={base} role="img" aria-label="Elemento no disponible" />;
}
