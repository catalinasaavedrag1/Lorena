"use client";

import Link from "next/link";
import { ArrowRight, Lightbulb, ShoppingBag } from "lucide-react";
import { use, useState } from "react";
import type { Room } from "@/domain";
import { ItemThumb } from "@/components/art/item-thumb";
import { RoomScene } from "@/components/art/room-scene";
import { Button } from "@/components/ui/button";
import { Breadcrumbs, Price } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { AddToBoardButton } from "@/features/boards/add-to-board-button";
import { MissingState } from "@/features/content/missing-state";
import { ROOM_TYPE_LABELS } from "@/data/vocabulary";
import { useQuery } from "@/hooks/use-store";
import { simulateLatency } from "@/lib/delay";
import { formatCLP, plural } from "@/lib/format";
import { addProductToCart } from "@/services/cart";
import { productVisual } from "@/services/catalog";
import { activeRooms, roomBySlug, roomLooks } from "@/services/rooms";
import { roomLook } from "./lib";
import { RoomHotspotScene, SpotActionButton } from "./room-hotspots";

export function RoomView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const room = useQuery((db) => roomBySlug(db, decodeURIComponent(slug)), [slug]);
  if (!room)
    return (
      <MissingState
        title="No encontramos este ambiente"
        description="Puede que el enlace esté incompleto o que el ambiente ya no esté publicado."
        links={[
          { href: "/ambientes", label: "Ver todos los ambientes" },
          { href: "/colecciones", label: "Ver colecciones" },
          { href: "/inspiracion", label: "Inspiración" },
        ]}
      />
    );
  return <RoomDetail room={room} />;
}

/** Compra por ambiente: escena con hotspots, "Compra el look", consejos y relacionados. */
export function RoomDetail({ room }: { room: Room }) {
  const data = useQuery(
    (db) => {
      const look = roomLook(db, room);
      return {
        look,
        visuals: Object.fromEntries(look.lines.map((l) => [l.spot.hotspot.id, l.spot.product ? { ...productVisual(db, l.spot.product, l.spot.variant), ...l.spot.look } : { render: "swatch", ...l.spot.look }])),
        collection: db.collections.find((c) => c.id === room.collectionId && c.active),
        others: activeRooms(db)
          .filter((r) => r.id !== room.id)
          .sort((a, b) => Number(b.type === room.type) - Number(a.type === room.type) || a.order - b.order)
          .slice(0, 3)
          .map((r) => ({ room: r, looks: roomLooks(db, r) })),
      };
    },
    [room],
  );
  const [adding, setAdding] = useState(false);
  const { lines, buyable, subtotal, others } = data.look;

  const addAll = async () => {
    setAdding(true);
    await simulateLatency("fast");
    const failed: string[] = [];
    let added = 0;
    for (const l of buyable) {
      if (l.action.kind !== "cart") continue;
      const r = addProductToCart(l.action.product.id, l.action.variant.id);
      if (r.ok) added++;
      else failed.push(`${l.action.product.name}: ${r.error}`);
    }
    setAdding(false);
    if (added) toast({ title: `Agregamos ${plural(added, "producto")} al carro`, description: failed.length ? `No se pudieron agregar: ${failed.join(" · ")}` : room.name, action: { label: "Ver carro", href: "/carrito" } });
    else toast({ title: "No pudimos agregar los productos", description: failed.join(" · "), tone: "error" });
  };

  return (
    <div className="container-page pb-20">
      <Breadcrumbs className="pt-6" items={[{ label: "Inicio", href: "/" }, { label: "Ambientes", href: "/ambientes" }, { label: room.name }]} />
      <header className="mt-5 mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-2xl">
          <p className="eyebrow mb-2">
            {ROOM_TYPE_LABELS[room.type]}
            {data.collection ? ` · Colección ${data.collection.name}` : ""}
          </p>
          <h1 className="text-title">{room.title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{room.description}</p>
        </div>
        <AddToBoardButton variant="inline" item={{ kind: "room", refId: room.id, label: room.name }} />
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-12">
        <figure>
          <RoomHotspotScene room={room} />
          <figcaption className="mt-3 text-[12.5px] text-ink-soft">Toca o navega con Tab por los puntos para ver cada pieza. Ilustración demostrativa dibujada con las telas del catálogo.</figcaption>
        </figure>

        <section aria-labelledby="look-h" className="lg:self-start">
          <h2 id="look-h" className="text-heading">
            Compra el look
          </h2>
          <p className="mt-1 text-sm text-ink-soft">{plural(lines.length, "pieza")} en este ambiente.</p>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {lines.map(({ spot, action }) => {
              const name = spot.product?.name ?? spot.label;
              return (
                <li key={spot.hotspot.id} className="flex items-center gap-3 py-3">
                  <Link href={spot.href} className="size-16 shrink-0 overflow-hidden rounded-sm bg-linen" tabIndex={-1} aria-hidden>
                    <ItemThumb visual={data.visuals[spot.hotspot.id]} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] tracking-wider text-ink-soft uppercase">{spot.label}</p>
                    <Link href={spot.href} className="block text-sm leading-snug hover:text-olive-deep">
                      {name}
                    </Link>
                    <div className="mt-0.5">{action.kind === "cart" ? <span className="text-[13px] font-medium tabular-nums">{formatCLP(action.price)}</span> : spot.price ? <Price size="sm" amount={spot.price.amount} prefix={spot.price.prefix} note={spot.price.note} /> : null}</div>
                  </div>
                  <div className="shrink-0">
                    <SpotActionButton action={action} />
                  </div>
                </li>
              );
            })}
          </ul>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex items-baseline justify-between">
              <dt className="text-ink-soft">Subtotal compra directa ({buyable.length})</dt>
              <dd className="font-serif text-xl tabular-nums">{formatCLP(subtotal)}</dd>
            </div>
          </dl>
          {others > 0 && <p className="mt-1 text-[12.5px] text-ink-soft">{plural(others, "pieza")} a medida o por cotización se configuran por separado (precio según medidas).</p>}
          <Button block size="lg" className="mt-4" disabled={!buyable.length} loading={adding} onClick={addAll}>
            <ShoppingBag aria-hidden /> Agregar todo lo disponible al carro
          </Button>
        </section>
      </div>

      <div className="mt-16 grid gap-10 border-t border-line pt-10 md:grid-cols-2 md:gap-16">
        {room.tips.length > 0 && (
          <section aria-labelledby="tips-h">
            <h2 id="tips-h" className="text-heading">
              Consejos para este ambiente
            </h2>
            <ul className="mt-4 space-y-3">
              {room.tips.map((t) => (
                <li key={t} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
                  <Lightbulb className="mt-1 size-4 shrink-0 text-terracotta-deep" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </section>
        )}
        {data.collection && (
          <section aria-labelledby="col-h">
            <p className="eyebrow">Colección relacionada</p>
            <h2 id="col-h" className="text-heading mt-2">
              {data.collection.name}: {data.collection.tagline.toLowerCase()}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{data.collection.description}</p>
            <ul className="mt-4 flex gap-1.5" aria-label="Paleta de la colección">
              {data.collection.palette.map((hex) => (
                <li key={hex} className="h-8 w-12 rounded-xs border border-ink/10" style={{ background: hex }} />
              ))}
            </ul>
            <Link href={`/colecciones/${data.collection.slug}`} className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-olive-deep underline-offset-4 hover:underline">
              Ver la colección <ArrowRight className="size-4" aria-hidden />
            </Link>
          </section>
        )}
      </div>

      {data.others.length > 0 && (
        <section aria-labelledby="otros-h" className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 id="otros-h" className="text-title">
              Otros ambientes
            </h2>
            <Link href="/ambientes" className="text-sm font-medium text-olive-deep underline-offset-4 hover:underline">
              Ver todos
            </Link>
          </div>
          <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {data.others.map(({ room: r, looks }) => (
              <li key={r.id} className="group relative">
                <div className="aspect-[25/16] overflow-hidden rounded-sm">
                  <RoomScene room={r} looks={looks} className="transition-transform duration-700 group-hover:scale-[1.02]" />
                </div>
                <p className="mt-3 text-[11px] tracking-wider text-ink-soft uppercase">{ROOM_TYPE_LABELS[r.type]}</p>
                <h3 className="font-serif text-lg">
                  <Link href={`/ambientes/${r.slug}`} className="after:absolute after:inset-0 hover:text-olive-deep">
                    {r.name}
                  </Link>
                </h3>
                <p className="text-sm text-ink-soft">{r.title}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
