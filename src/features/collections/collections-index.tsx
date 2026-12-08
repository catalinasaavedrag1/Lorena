"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RoomScene } from "@/components/art/room-scene";
import { PageHeader } from "@/components/layout/page-header";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/format";
import { roomById, roomLooks } from "@/services/rooms";
import { activeCollections, collectionProducts } from "./lib";

/** Listado editorial de colecciones (vienen de db.collections). */
export function CollectionsIndex() {
  const items = useQuery(
    (db) =>
      activeCollections(db).map((c) => {
        const room = roomById(db, c.roomId);
        return { collection: c, room: room?.active ? room : undefined, looks: room ? roomLooks(db, room) : {}, count: collectionProducts(db, c.id).length };
      }),
    [],
  );
  return (
    <div className="container-page pb-20">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Colecciones" }]}
        eyebrow="Colecciones"
        title="Estilos para cada casa"
        description="Paletas, telas y piezas que conversan entre sí. Elige un punto de partida y combínalo a tu manera."
      />
      <ul className="space-y-16 md:space-y-24">
        {items.map(({ collection: c, room, looks, count }, i) => (
          <li key={c.id} className="group relative grid items-center gap-6 md:grid-cols-2 md:gap-12">
            <div className={cn("aspect-[25/16] overflow-hidden rounded-sm bg-linen", i % 2 === 1 && "md:order-2")}>
              {room ? <RoomScene room={room} looks={looks} title={`Ambiente ilustrativo de la colección ${c.name}`} className="transition-transform duration-700 group-hover:scale-[1.02]" /> : <div className="flex h-full">{c.palette.map((hex) => <span key={hex} className="flex-1" style={{ background: hex }} />)}</div>}
            </div>
            <div className="max-w-md">
              <p className="eyebrow">
                {c.season ? `${c.season} · ` : ""}
                {plural(count, "producto")}
              </p>
              <h2 className="text-title mt-2">
                <Link href={`/colecciones/${c.slug}`} className="after:absolute after:inset-0 hover:text-olive-deep">
                  {c.name}
                </Link>
              </h2>
              <p className="mt-1 font-serif text-lg text-ink-soft italic">{c.tagline}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{c.description}</p>
              <ul className="mt-5 flex gap-1.5" aria-label={`Paleta ${c.name}`}>
                {c.palette.map((hex) => (
                  <li key={hex} className="h-7 w-10 rounded-xs border border-ink/10" style={{ background: hex }} title={hex} />
                ))}
              </ul>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-olive-deep" aria-hidden>
                Ver colección <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
