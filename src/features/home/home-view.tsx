"use client";

import Link from "next/link";
import { ArrowRight, Ruler, Scissors, Sofa } from "lucide-react";
import type { ContentBlock } from "@/domain";
import { FabricSwatchArt, ProductArt } from "@/components/art/product-art";
import { ProjectBeforeAfter } from "@/components/art/project-before-after";
import { RoomScene } from "@/components/art/room-scene";
import { ItemThumb } from "@/components/art/item-thumb";
import { buttonClass } from "@/components/ui/button";
import { Carousel, SectionHeading } from "@/components/ui/misc";
import { ProductCard } from "@/features/catalog/product-card";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { activeProducts, categoryHref, configuratorPath, topCategories } from "@/services/catalog";
import { configuratorFromPrice, configuratorRender } from "@/services/configurator/summary";
import { activeFabrics } from "@/services/fabrics";
import { activeRooms, roomById, roomLooks } from "@/services/rooms";

const block = (blocks: ContentBlock[], key: string) => blocks.find((b) => b.key === key && b.active);

function Cta({ href, label, variant = "primary" }: { href?: string; label?: string; variant?: "primary" | "secondary" | "link" }) {
  if (!href || !label) return null;
  return (
    <Link href={href} className={buttonClass(variant, "lg")}>
      {label}
    </Link>
  );
}

function Hero() {
  const data = useQuery((db) => {
    const hero = block(db.content.blocks, "home.hero");
    const room = roomById(db, hero?.roomId) ?? activeRooms(db)[0];
    return { hero, room, looks: room ? roomLooks(db, room) : {} };
  });
  const { hero, room, looks } = data;
  if (!hero) return null;
  return (
    <section className="container-page grid items-center gap-8 pt-6 pb-14 md:pt-10 lg:grid-cols-12 lg:gap-12 lg:pb-20">
      <div className="lg:col-span-5">
        {hero.eyebrow && <p className="eyebrow mb-4">{hero.eyebrow}</p>}
        <h1 className="text-display text-balance">{hero.title}</h1>
        {hero.body && <p className="mt-5 max-w-md text-[1.05rem] leading-relaxed text-ink-soft">{hero.body}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Cta href={hero.ctaHref} label={hero.ctaLabel} />
          <Cta href={hero.cta2Href} label={hero.cta2Label} variant="secondary" />
        </div>
      </div>
      {room && (
        <figure className="lg:col-span-7">
          <Link href={`/ambientes/${room.slug}`} className="group block overflow-hidden rounded-md">
            <span className="block aspect-[25/16] transition-transform duration-700 group-hover:scale-[1.015]">
              <RoomScene room={room} looks={looks} title={`Ilustración del ambiente ${room.name}`} />
            </span>
          </Link>
          <figcaption className="mt-3 flex items-center justify-between gap-4 text-sm text-ink-soft">
            <span>
              {room.name} · <span className="italic">ilustración</span>
            </span>
            <Link href={`/ambientes/${room.slug}`} className="inline-flex items-center gap-1 font-medium text-ink hover:text-olive-deep">
              Compra este ambiente <ArrowRight className="size-4" aria-hidden />
            </Link>
          </figcaption>
        </figure>
      )}
    </section>
  );
}

function Categories() {
  const cats = useQuery((db) => topCategories(db).filter((c) => c.showInNav).map((c) => ({ id: c.id, name: c.name, href: categoryHref(db, c), art: c.art })));
  return (
    <section aria-labelledby="h-categorias" className="container-page pb-16">
      <h2 id="h-categorias" className="sr-only">
        Categorías
      </h2>
      <ul className="scrollbar-none -mx-4 flex gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 md:grid-cols-6">
        {cats.map((c) => (
          <li key={c.id} className="w-28 shrink-0 sm:w-auto">
            <Link href={c.href} className="group block text-center">
              <span className="block aspect-square overflow-hidden rounded-full bg-linen">
                <ItemThumb visual={c.art} className="transition-transform duration-500 group-hover:scale-105" />
              </span>
              <span className="mt-3 block text-sm group-hover:text-olive-deep">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductRail({ title, eyebrow, kind, href }: { title: string; eyebrow: string; kind: "best" | "new"; href: string }) {
  const products = useQuery(
    (db) => {
      const list = activeProducts(db).filter((p) => p.commerceMode === "direct");
      const sorted = kind === "best" ? [...list].sort((a, b) => b.salesCount - a.salesCount) : [...list].filter((p) => p.badges.includes("nuevo")).concat([...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      return [...new Map(sorted.map((p) => [p.id, p])).values()].slice(0, 10);
    },
    [kind],
  );
  return (
    <section className="container-page pb-20" aria-label={title}>
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        action={
          <Link href={href} className="mr-0 inline-flex items-center gap-1 text-sm font-medium hover:text-olive-deep sm:mr-24">
            Ver todo <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <Carousel label={title}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </Carousel>
    </section>
  );
}

function MadeToMeasure() {
  const data = useQuery((db) => ({
    block: block(db.content.blocks, "home.custom"),
    items: db.configurators
      .filter((c) => c.active && c.id !== "tapiceria")
      .map((c) => ({ id: c.id, name: c.name, tagline: c.tagline, href: configuratorPath(db, c.id), render: configuratorRender(c), from: configuratorFromPrice(db, c) })),
  }));
  const steps = [
    { icon: Ruler, title: "Mide", text: "Con nuestras guías paso a paso." },
    { icon: Scissors, title: "Configura", text: "Tela, terminaciones y precio al instante." },
    { icon: Sofa, title: "Recibe", text: "Confeccionado en taller, listo para usar." },
  ];
  if (!data.block) return null;
  const tones = ["#D4C1A9", "#7B8266", "#E9E1D3", "#B97860", "#C9B79C"];
  return (
    <section className="bg-linen py-16 md:py-24" aria-labelledby="h-medida">
      <div className="container-page grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow mb-3">{data.block.eyebrow}</p>
          <h2 id="h-medida" className="text-title">
            {data.block.title}
          </h2>
          <p className="mt-4 text-ink-soft">{data.block.body}</p>
          <ol className="mt-8 space-y-4">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-ink/20 font-serif text-sm">{i + 1}</span>
                <span>
                  <span className="block font-medium">{s.title}</span>
                  <span className="text-sm text-ink-soft">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <Cta href={data.block.ctaHref} label={data.block.ctaLabel} />
            <Link href="/guias" className={buttonClass("link", "lg")}>
              Cómo medir
            </Link>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:col-span-8">
          {data.items.map((c, i) => (
            <li key={c.id}>
              <Link href={c.href} className="group block">
                <span className="block aspect-[4/5] overflow-hidden rounded-sm bg-surface">
                  <ProductArt render={c.render} hex={tones[i % tones.length] ?? "#D4C1A9"} texture="lino" className="transition-transform duration-700 group-hover:scale-[1.03]" />
                </span>
                <span className="mt-3 block font-serif text-lg leading-tight group-hover:text-olive-deep">{c.name}</span>
                <span className="mt-1 block text-[13px] text-ink-soft">
                  {c.from.amount > 0 ? (
                    <>
                      Desde <span className="font-medium text-ink tabular-nums">{formatCLP(c.from.amount)}</span>
                      {c.from.isEstimate && " · referencial"}
                    </>
                  ) : (
                    c.tagline
                  )}
                </span>
              </Link>
            </li>
          ))}
          <li className="flex">
            <Link href="/a-medida" className="group flex w-full flex-col justify-end rounded-sm border border-dashed border-ink/25 p-5 hover:border-olive">
              <span className="font-serif text-lg leading-tight">¿Otra pieza a medida?</span>
              <span className="mt-1 text-[13px] text-ink-soft">Cuéntanos tu proyecto y te cotizamos.</span>
              <ArrowRight className="mt-4 size-5 text-olive-deep transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}

function Upholstery() {
  const data = useQuery((db) => ({ block: block(db.content.blocks, "home.upholstery"), project: db.content.gallery.find((g) => g.active) }));
  if (!data.block) return null;
  return (
    <section className="container-page grid items-center gap-10 py-16 md:py-24 lg:grid-cols-12" aria-labelledby="h-tapiceria">
      <div className="lg:order-2 lg:col-span-5 lg:col-start-8">
        <p className="eyebrow mb-3">{data.block.eyebrow}</p>
        <h2 id="h-tapiceria" className="text-title">
          {data.block.title}
        </h2>
        <p className="mt-4 text-ink-soft">{data.block.body}</p>
        {data.project && (
          <p className="mt-6 border-l-2 border-terracotta pl-4 text-sm text-ink-soft">
            <span className="font-medium text-ink">{data.project.title}.</span> {data.project.description} Plazo aproximado: {data.project.durationDays} días.
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Cta href={data.block.ctaHref} label={data.block.ctaLabel} />
          <Cta href={data.block.cta2Href} label={data.block.cta2Label} variant="secondary" />
        </div>
      </div>
      {data.project && (
        <div className="lg:order-1 lg:col-span-6">
          <ProjectBeforeAfter project={data.project} className="aspect-square w-full sm:aspect-[5/4]" />
          <p className="mt-2 text-xs text-ink-soft">Ilustración demostrativa. Desliza para comparar.</p>
        </div>
      )}
    </section>
  );
}

function ShopByRoom() {
  const rooms = useQuery((db) =>
    activeRooms(db)
      .filter((r, i, all) => all.findIndex((x) => x.type === r.type) === i)
      .slice(0, 3)
      .map((r) => ({ room: r, looks: roomLooks(db, r) })),
  );
  return (
    <section className="container-page pb-20" aria-labelledby="h-ambientes">
      <SectionHeading
        eyebrow="Compra por ambiente"
        title={<span id="h-ambientes">Espacios completos, pieza por pieza</span>}
        action={
          <Link href="/ambientes" className="inline-flex items-center gap-1 text-sm font-medium hover:text-olive-deep">
            Todos los ambientes <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <ul className="grid gap-x-6 gap-y-10 md:grid-cols-2">
        {rooms.map(({ room, looks }, i) => (
          <li key={room.id} className={cn(i === 0 && "md:row-span-2")}>
            <Link href={`/ambientes/${room.slug}`} className="group block">
              <span className={cn("block overflow-hidden rounded-sm", i === 0 ? "aspect-[25/16] md:aspect-[4/5]" : "aspect-[25/16]")}>
                <RoomScene room={room} looks={looks} className="transition-transform duration-700 group-hover:scale-[1.02]" title={`Ilustración: ${room.name}`} />
              </span>
              <span className="mt-3 flex items-baseline justify-between gap-4">
                <span className="font-serif text-xl group-hover:text-olive-deep">{room.name}</span>
                <span className="text-sm text-ink-soft">{room.hotspots.length} piezas</span>
              </span>
              <span className="mt-0.5 block text-sm text-ink-soft">{room.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FabricsGallery() {
  const data = useQuery((db) => ({
    fabrics: activeFabrics(db)
      .filter((f) => f.featured)
      .concat(activeFabrics(db))
      .filter((f, i, arr) => arr.findIndex((x) => x.id === f.id) === i)
      .slice(0, 8),
    banner: block(db.content.blocks, "home.banner"),
  }));
  return (
    <section className="bg-ink py-16 text-canvas md:py-24" aria-labelledby="h-telas">
      <div className="container-page">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <p className="eyebrow mb-3 !text-sand">Telas</p>
            <h2 id="h-telas" className="text-title text-canvas">
              Un catálogo de telas para elegir con calma
            </h2>
            <p className="mt-3 text-canvas/70">Compra por metro, úsalas en tus confecciones a medida o pide muestras para verlas en casa.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/telas" className={buttonClass("secondary", "lg", "border-canvas/40 bg-transparent text-canvas hover:border-canvas hover:bg-canvas/10")}>
              Ver todas las telas
            </Link>
            {data.banner && (
              <Link href={data.banner.ctaHref ?? "/telas/muestras"} className={buttonClass("accent", "lg")}>
                {data.banner.ctaLabel}
              </Link>
            )}
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {data.fabrics.map((f) => {
            const v = f.variants[0]!;
            return (
              <li key={f.id}>
                <Link href={`/telas/${f.slug}`} className="group block">
                  <span className="block aspect-square overflow-hidden rounded-sm">
                    <FabricSwatchArt hex={v.hex} accentHex={v.accentHex} pattern={f.pattern} texture={f.texture} className="transition-transform duration-700 group-hover:scale-105" />
                  </span>
                  <span className="mt-2.5 flex items-baseline justify-between gap-2">
                    <span className="text-[15px]">{f.name}</span>
                    <span className="text-xs text-canvas/60">{f.variants.length} colores</span>
                  </span>
                  <span className="block text-xs text-canvas/60">
                    {f.composition} · {formatCLP(f.pricePerMeter)}/m
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {data.banner && <p className="mt-8 text-sm text-canvas/70">{data.banner.body}</p>}
      </div>
    </section>
  );
}

function Collections() {
  const collections = useQuery((db) => db.collections.filter((c) => c.active).sort((a, b) => a.order - b.order));
  return (
    <section className="container-page py-16 md:py-24" aria-labelledby="h-colecciones">
      <SectionHeading eyebrow="Colecciones" title={<span id="h-colecciones">Siete maneras de vestir la casa</span>} description="Paletas y texturas pensadas para combinar entre sí." />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-7">
        {collections.map((c) => (
          <li key={c.id}>
            <Link href={`/colecciones/${c.slug}`} className="group block">
              <span className="flex h-40 overflow-hidden rounded-sm lg:h-56" aria-hidden>
                {c.palette.slice(0, 4).map((hex, i) => (
                  <span key={hex + i} className="flex-1 transition-[flex] duration-500 group-hover:first:flex-[1.8]" style={{ background: hex }} />
                ))}
              </span>
              <span className="mt-3 block font-serif text-lg group-hover:text-olive-deep">{c.name}</span>
              <span className="block text-xs leading-snug text-ink-soft">{c.tagline}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Inspiration() {
  const articles = useQuery((db) => db.content.articles.filter((a) => a.active && a.kind !== "guia").sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3));
  return (
    <section className="container-page pb-8" aria-labelledby="h-inspiracion">
      <SectionHeading
        eyebrow="Inspiración"
        title={<span id="h-inspiracion">Ideas, paletas y guías</span>}
        action={
          <Link href="/inspiracion" className="inline-flex items-center gap-1 text-sm font-medium hover:text-olive-deep">
            Ver inspiración <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <ul className="grid gap-x-6 gap-y-10 md:grid-cols-3">
        {articles.map((a) => (
          <li key={a.id}>
            <Link href={`/inspiracion/${a.slug}`} className="group block">
              <span className="block aspect-[4/3] overflow-hidden rounded-sm bg-linen">
                <ItemThumb visual={a.cover} ratio="landscape" className="transition-transform duration-700 group-hover:scale-[1.03]" />
              </span>
              <span className="eyebrow mt-4 block">{a.kind === "paleta" ? "Paleta" : "Artículo"} · {a.readingMinutes} min</span>
              <span className="mt-1.5 block font-serif text-xl leading-snug group-hover:text-olive-deep">{a.title}</span>
              <span className="mt-1 block text-sm text-ink-soft">{a.excerpt}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BusinessBanner() {
  const b = useQuery((db) => block(db.content.blocks, "home.b2b"));
  if (!b) return null;
  return (
    <section className="container-page pt-16">
      <div className="flex flex-col items-start justify-between gap-6 border-y border-line py-10 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <p className="eyebrow mb-2">{b.eyebrow}</p>
          <h2 className="text-heading">{b.title}</h2>
          <p className="mt-2 text-sm text-ink-soft">{b.body}</p>
        </div>
        <Cta href={b.ctaHref} label={b.ctaLabel} variant="secondary" />
      </div>
    </section>
  );
}

export function HomeView() {
  return (
    <>
      <Hero />
      <Categories />
      <ProductRail eyebrow="Lo más elegido" title="Favoritos de la casa" kind="best" href="/buscar?orden=mas-vendidos" />
      <MadeToMeasure />
      <Upholstery />
      <ShopByRoom />
      <ProductRail eyebrow="Recién llegados" title="Novedades" kind="new" href="/buscar?orden=nuevos" />
      <FabricsGallery />
      <Collections />
      <Inspiration />
      <BusinessBanner />
    </>
  );
}
