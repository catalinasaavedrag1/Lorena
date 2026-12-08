"use client";

import Link from "next/link";
import type { RoomType } from "@/domain";
import { RoomScene } from "@/components/art/room-scene";
import { PageHeader } from "@/components/layout/page-header";
import { ROOM_TYPE_LABELS } from "@/data/vocabulary";
import { useQuery } from "@/hooks/use-store";
import { plural } from "@/lib/format";
import { activeRooms, roomLooks, roomProducts } from "@/services/rooms";

const TYPE_ORDER = Object.keys(ROOM_TYPE_LABELS) as RoomType[];

/** Ambientes agrupados por tipo (dormitorio, living, comedor…). */
export function RoomsIndex() {
  const groups = useQuery((db) => {
    const rooms = activeRooms(db);
    return TYPE_ORDER.map((type) => ({
      type,
      rooms: rooms.filter((r) => r.type === type).map((r) => ({ room: r, looks: roomLooks(db, r), pieces: roomProducts(db, r).length })),
    })).filter((g) => g.rooms.length > 0);
  }, []);

  return (
    <div className="container-page pb-20">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Ambientes" }]}
        eyebrow="Compra por ambiente"
        title="Ambientes para inspirarte"
        description="Recorre cada espacio, toca sus piezas y lleva el look completo o solo lo que necesitas. Las escenas son ilustraciones dibujadas con las telas del catálogo."
      />
      <nav aria-label="Tipos de ambiente" className="scrollbar-none -mx-4 mb-10 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex gap-2">
          {groups.map((g) => (
            <li key={g.type}>
              <a href={`#${g.type}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13px] whitespace-nowrap hover:border-ink">
                {ROOM_TYPE_LABELS[g.type]} <span className="text-ink-faint tabular-nums">{g.rooms.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-16">
        {groups.map((g) => (
          <section key={g.type} id={g.type} aria-labelledby={`${g.type}-h`} className="scroll-mt-28">
            <h2 id={`${g.type}-h`} className="text-heading border-b border-line pb-3">
              {ROOM_TYPE_LABELS[g.type]}
            </h2>
            <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {g.rooms.map(({ room, looks, pieces }) => (
                <li key={room.id} className="group relative">
                  <div className="aspect-[25/16] overflow-hidden rounded-sm bg-linen">
                    <RoomScene room={room} looks={looks} title={`Ilustración: ${room.name}`} className="transition-transform duration-700 group-hover:scale-[1.02]" />
                  </div>
                  <h3 className="mt-3 font-serif text-lg leading-snug">
                    <Link href={`/ambientes/${room.slug}`} className="after:absolute after:inset-0 hover:text-olive-deep">
                      {room.name}
                    </Link>
                  </h3>
                  <p className="text-sm text-ink-soft">{room.title}</p>
                  <p className="mt-1 text-[12.5px] text-ink-faint">{plural(pieces, "pieza")} para comprar o configurar</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
