"use client";

import Link from "next/link";
import { Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import type { Room } from "@/domain";
import { ItemThumb } from "@/components/art/item-thumb";
import { RoomScene } from "@/components/art/room-scene";
import { Button, buttonClass } from "@/components/ui/button";
import { Price } from "@/components/ui/misc";
import { Popover } from "@/components/ui/overlay";
import { toast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { addProductToCart } from "@/services/cart";
import { productVisual } from "@/services/catalog";
import { roomLooks, roomSpots, type RoomSpot } from "@/services/rooms";
import { spotAction, type SpotAction } from "./lib";

/** Agrega el producto de un hotspot al carro con aviso. */
export function addSpotToCart(action: Extract<SpotAction, { kind: "cart" }>) {
  const r = addProductToCart(action.product.id, action.variant.id);
  if (r.ok) toast({ title: "Agregado al carro", description: `${action.product.name}${r.item?.subtitle ? ` · ${r.item.subtitle}` : ""}`, action: { label: "Ver carro", href: "/carrito" } });
  else toast({ title: "No pudimos agregarlo", description: r.error, tone: "error" });
  return r.ok;
}

/** Acción principal de un producto del ambiente (carro, configurar, cotizar o ver). */
export function SpotActionButton({ action, size = "sm", block }: { action: SpotAction; size?: "sm" | "md"; block?: boolean }) {
  if (action.kind === "cart")
    return (
      <Button size={size} block={block} onClick={() => addSpotToCart(action)}>
        <ShoppingBag aria-hidden /> Agregar al carro<span className="sr-only">: {action.product.name}</span>
      </Button>
    );
  return (
    <Link href={action.href} className={buttonClass(action.kind === "view" ? "secondary" : "accent", size, block ? "w-full" : undefined)}>
      {action.label}
    </Link>
  );
}

function SpotCard({ spot, action }: { spot: RoomSpot; action: SpotAction }) {
  const visual = useQuery((db) => (spot.product ? { ...productVisual(db, spot.product, spot.variant), ...spot.look } : { render: "swatch", ...spot.look }), [spot]);
  const name = spot.product?.name ?? spot.fabric?.name ?? spot.label;
  return (
    <div className="flex gap-3">
      <span className="size-20 shrink-0 overflow-hidden rounded-sm bg-linen">
        <ItemThumb visual={visual} title={`${name} (ilustración)`} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="eyebrow !text-[10px]">{spot.label}</p>
        <p className="mt-0.5 text-sm leading-snug font-medium">{name}</p>
        <div className="mt-1">
          {action.kind === "cart" ? <span className="text-sm font-medium tabular-nums">{formatCLP(action.price)}</span> : spot.price ? <Price size="sm" amount={spot.price.amount} prefix={spot.price.prefix} note={spot.price.note} /> : null}
        </div>
        {action.kind === "view" && action.reason && <p className="mt-1 text-[12px] text-ink-soft">{action.reason}</p>}
      </div>
    </div>
  );
}

function Hotspot({ spot, action, index }: { spot: RoomSpot; action: SpotAction; index: number }) {
  const [open, setOpen] = useState(false);
  const name = spot.product?.name ?? spot.fabric?.name ?? spot.label;
  return (
    <div className="absolute" style={{ left: `${spot.hotspot.x}%`, top: `${spot.hotspot.y}%` }}>
      <Popover
        open={open}
        onOpenChange={setOpen}
        align="center"
        label={`${spot.label}: ${name}`}
        className="w-[min(20rem,calc(100vw-2rem))]"
        trigger={
          <button
            type="button"
            aria-label={`${index + 1}. ${spot.label}: ${name}. Ver detalles`}
            className={cn(
              "group relative flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-surface/95 text-ink shadow-lift ring-1 ring-ink/10 transition-transform hover:scale-110 focus-visible:scale-110 sm:size-9",
              open && "scale-110 bg-ink text-white",
            )}
          >
            <span aria-hidden className={cn("absolute inset-0 rounded-full bg-surface/70 motion-safe:animate-ping", open && "hidden")} style={{ animationDuration: "2.4s" }} />
            <Plus className={cn("relative size-4 transition-transform", open && "rotate-45")} aria-hidden />
          </button>
        }
      >
        <SpotCard spot={spot} action={action} />
        <div className="mt-3 flex gap-2">
          <Link href={spot.href} className={buttonClass("secondary", "sm", "flex-1")} onClick={() => setOpen(false)}>
            {spot.product ? "Ver producto" : "Ver tela"}
          </Link>
          {action.kind !== "view" && (
            <div className="flex-1 [&>*]:w-full">
              <SpotActionButton action={action} />
            </div>
          )}
        </div>
      </Popover>
    </div>
  );
}

/** Escena grande con hotspots accesibles (botones posicionados por x/y %). */
export function RoomHotspotScene({ room, className }: { room: Room; className?: string }) {
  const data = useQuery((db) => ({ looks: roomLooks(db, room), spots: roomSpots(db, room).map((spot) => ({ spot, action: spotAction(db, spot) })) }), [room]);
  return (
    <div className={cn("relative aspect-[25/16] overflow-hidden rounded-sm bg-linen", className)}>
      <RoomScene room={room} looks={data.looks} title={`Ilustración del ambiente ${room.name}`} />
      <ul aria-label={`Piezas del ambiente ${room.name}`}>
        {data.spots.map(({ spot, action }, i) => (
          <li key={spot.hotspot.id}>
            <Hotspot spot={spot} action={action} index={i} />
          </li>
        ))}
      </ul>
    </div>
  );
}
