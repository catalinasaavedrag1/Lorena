"use client";

import type { FabricLook } from "./fabric-fill";
import { FabricSwatchArt, ProductArt } from "./product-art";
import { RoomScene } from "./room-scene";
import { useQuery } from "@/hooks/use-store";
import { roomById, roomLooks } from "@/services/rooms";
import { cn } from "@/lib/cn";

export type ThumbVisual = FabricLook & { render: string; roomId?: string };

/** Miniatura genérica: producto, tela (swatch) o ambiente. */
export function ItemThumb({ visual, className, title, ratio = "square" }: { visual: ThumbVisual | undefined; className?: string; title?: string; ratio?: "portrait" | "square" | "landscape" }) {
  if (!visual) return <span aria-hidden className={cn("block bg-linen", className)} />;
  if (visual.render === "room") return <RoomThumb roomId={visual.roomId} className={className} title={title} />;
  if (visual.render === "swatch") return <FabricSwatchArt {...visual} className={className} title={title} />;
  return <ProductArt {...visual} render={visual.render} ratio={ratio} className={className} title={title} />;
}

function RoomThumb({ roomId, className, title }: { roomId?: string; className?: string; title?: string }) {
  const data = useQuery((db) => {
    const room = roomById(db, roomId);
    return room ? { room, looks: roomLooks(db, room) } : undefined;
  }, [roomId]);
  if (!data) return <span aria-hidden className={cn("block bg-linen", className)} />;
  return <RoomScene room={data.room} looks={data.looks} className={className} title={title} />;
}
