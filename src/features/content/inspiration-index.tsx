"use client";

import Link from "next/link";
import { ArrowRight, LayoutGrid, Ruler, WandSparkles } from "lucide-react";
import { useState } from "react";
import { RoomScene } from "@/components/art/room-scene";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { EmptyState } from "@/components/ui/feedback";
import { ROOM_TYPE_LABELS } from "@/data/vocabulary";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/format";
import { activeRooms, roomLooks } from "@/services/rooms";
import { activeCollections } from "@/features/collections/lib";
import { ArticleCard } from "./article-card";
import { articlesOf, articleTags } from "./lib";

type KindFilter = "todo" | "articulo" | "paleta";

/** Inspiración: artículos y paletas con filtros, ambientes y colecciones destacadas. */
export function InspirationIndex() {
  const data = useQuery(
    (db) => ({
      articles: articlesOf(db, ["articulo", "paleta"]),
      rooms: activeRooms(db)
        .filter((r) => r.featured)
        .slice(0, 3)
        .map((r) => ({ room: r, looks: roomLooks(db, r) })),
      collections: activeCollections(db).filter((c) => c.featured),
    }),
    [],
  );
  const [kind, setKind] = useState<KindFilter>("todo");
  const [tag, setTag] = useState<string | null>(null);
  const byKind = kind === "todo" ? data.articles : data.articles.filter((a) => a.kind === kind);
  const tags = articleTags(byKind);
  const list = tag ? byKind.filter((a) => a.tags.includes(tag)) : byKind;

  return (
    <div className="container-page pb-20">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Inspiración" }]}
        eyebrow="Inspiración"
        title="Ideas para vestir la casa"
        description="Paletas de color, guías de telas y ambientes completos para pasar de la idea a la confección."
      />

      <section aria-labelledby="art-h">
        <h2 id="art-h" className="sr-only">
          Artículos y paletas
        </h2>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line pb-4">
          <Segmented
            label="Tipo de contenido"
            value={kind}
            onChange={(v) => {
              setKind(v as KindFilter);
              setTag(null);
            }}
            options={[
              { value: "todo", label: "Todo" },
              { value: "articulo", label: "Artículos" },
              { value: "paleta", label: "Paletas" },
            ]}
          />
          <ul className="flex flex-wrap gap-1.5" aria-label="Filtrar por etiqueta">
            {tags.map(({ tag: t, count }) => (
              <li key={t}>
                <button
                  type="button"
                  aria-pressed={tag === t}
                  onClick={() => setTag(tag === t ? null : t)}
                  className={cn("h-8 cursor-pointer rounded-full border px-3 text-[13px] transition-colors", tag === t ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink")}
                >
                  #{t} <span className={cn("tabular-nums", tag === t ? "text-white/70" : "text-ink-faint")}>{count}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink-soft sm:ml-auto" aria-live="polite">
            {plural(list.length, "publicación", "publicaciones")}
          </p>
        </div>
        {list.length === 0 ? (
          <EmptyState title="Sin publicaciones con este filtro" description="Prueba con otra etiqueta." />
        ) : (
          <ul className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="amb-h" className="mt-20">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Compra por ambiente</p>
            <h2 id="amb-h" className="text-title">
              Ambientes destacados
            </h2>
          </div>
          <Link href="/ambientes" className="text-sm font-medium text-olive-deep underline-offset-4 hover:underline">
            Ver todos
          </Link>
        </div>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {data.rooms.map(({ room, looks }) => (
            <li key={room.id} className="group relative">
              <div className="aspect-[25/16] overflow-hidden rounded-sm bg-linen">
                <RoomScene room={room} looks={looks} className="transition-transform duration-700 group-hover:scale-[1.02]" />
              </div>
              <p className="mt-3 text-[11px] tracking-wider text-ink-soft uppercase">{ROOM_TYPE_LABELS[room.type]}</p>
              <h3 className="font-serif text-lg">
                <Link href={`/ambientes/${room.slug}`} className="after:absolute after:inset-0 hover:text-olive-deep">
                  {room.name}
                </Link>
              </h3>
              <p className="text-sm text-ink-soft">{room.title}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="col-h" className="mt-20">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 id="col-h" className="text-title">
            Colecciones
          </h2>
          <Link href="/colecciones" className="text-sm font-medium text-olive-deep underline-offset-4 hover:underline">
            Ver colecciones
          </Link>
        </div>
        <ul className="grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.collections.map((c) => (
            <li key={c.id} className="group relative flex items-center gap-4 border-t border-line pt-4">
              <span className="flex h-14 w-20 shrink-0 overflow-hidden rounded-sm" aria-hidden>
                {c.palette.map((hex) => (
                  <span key={hex} className="flex-1" style={{ background: hex }} />
                ))}
              </span>
              <span className="min-w-0">
                <Link href={`/colecciones/${c.slug}`} className="font-serif text-lg after:absolute after:inset-0 hover:text-olive-deep">
                  {c.name}
                </Link>
                <span className="block text-sm text-ink-soft">{c.tagline}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Herramientas" className="mt-20 grid gap-4 md:grid-cols-3">
        <div className="flex flex-col rounded-md bg-linen p-6">
          <LayoutGrid className="size-5 text-olive-deep" aria-hidden />
          <h2 className="mt-4 font-serif text-xl">Arma un tablero</h2>
          <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-soft">Guarda telas, productos, colores y ambientes en tableros de inspiración y compártelos.</p>
          <Link href="/tableros" className={buttonClass("secondary", "md", "mt-5 self-start")}>
            Ir a mis tableros
          </Link>
        </div>
        <div className="flex flex-col rounded-md bg-linen p-6">
          <WandSparkles className="size-5 text-olive-deep" aria-hidden />
          <h2 className="mt-4 font-serif text-xl">Asesor de decoración (demo)</h2>
          <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-soft">Responde unas preguntas y recibe sugerencias basadas en reglas simples. Es una demostración: no analiza fotografías.</p>
          <Link href="/asesor" className={buttonClass("secondary", "md", "mt-5 self-start")}>
            Probar el asesor
          </Link>
        </div>
        <div className="flex flex-col rounded-md bg-linen p-6">
          <Ruler className="size-5 text-olive-deep" aria-hidden />
          <h2 className="mt-4 font-serif text-xl">Guías para medir</h2>
          <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-soft">Ventanas, mesas, colchones y sofás: paso a paso con diagramas antes de configurar.</p>
          <Link href="/guias" className={cn(buttonClass("secondary", "md", "mt-5 self-start"))}>
            Ver guías <ArrowRight aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
