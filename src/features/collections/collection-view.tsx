"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { use, useState } from "react";
import type { Collection } from "@/domain";
import { RoomScene } from "@/components/art/room-scene";
import { EmptyState } from "@/components/ui/feedback";
import { Breadcrumbs } from "@/components/ui/misc";
import { FabricCard } from "@/features/catalog/fabric-card";
import { ProductCard } from "@/features/catalog/product-card";
import { MissingState } from "@/features/content/missing-state";
import { FabricCompareBar } from "@/features/fabrics/compare-bar";
import { FabricQuickActions } from "@/features/fabrics/fabric-quick-actions";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/format";
import { roomById, roomLooks } from "@/services/rooms";
import { activeCollections, collectionBySlug, collectionCategories, collectionFabrics, collectionProducts, paletteName, topCategoryId } from "./lib";

export function CollectionView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const collection = useQuery((db) => collectionBySlug(db, decodeURIComponent(slug)), [slug]);
  if (!collection)
    return (
      <MissingState
        title="No encontramos esta colección"
        description="Puede que el enlace esté incompleto o que la colección ya no esté publicada."
        links={[
          { href: "/colecciones", label: "Ver colecciones" },
          { href: "/ambientes", label: "Ver ambientes" },
          { href: "/telas", label: "Ver telas" },
        ]}
      />
    );
  return <CollectionDetail key={collection.id} collection={collection} />;
}

function CollectionDetail({ collection: c }: { collection: Collection }) {
  const [cat, setCat] = useState<string>("todas");
  const data = useQuery((db) => {
    const room = roomById(db, c.roomId);
    return {
      room: room?.active ? room : undefined,
      looks: room ? roomLooks(db, room) : {},
      products: collectionProducts(db, c.id).map((p) => ({ product: p, top: topCategoryId(db, p.categoryId) })),
      categories: collectionCategories(db, c.id),
      fabrics: collectionFabrics(db, c.id),
      palette: c.palette.map((hex) => ({ hex, name: paletteName(db, hex) })),
      others: activeCollections(db).filter((x) => x.id !== c.id),
    };
  }, [c]);
  const products = cat === "todas" ? data.products : data.products.filter((p) => p.top === cat);

  return (
    <div className="container-page pb-20">
      <Breadcrumbs className="pt-6" items={[{ label: "Inicio", href: "/" }, { label: "Colecciones", href: "/colecciones" }, { label: c.name }]} />

      <header className="mt-6 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-14">
        <div>
          <p className="eyebrow">Colección{c.season ? ` · ${c.season}` : ""}</p>
          <h1 className="text-display mt-2">{c.name}</h1>
          <p className="mt-2 font-serif text-xl text-ink-soft italic">{c.tagline}</p>
          <p className="mt-4 max-w-prose text-[15px] leading-relaxed text-ink-soft">{c.description}</p>
          <ul className="mt-6 flex flex-wrap gap-4" aria-label="Paleta de la colección">
            {data.palette.map((p) => (
              <li key={p.hex} className="text-center">
                <span className="block h-12 w-14 rounded-xs border border-ink/10" style={{ background: p.hex }} aria-hidden />
                <span className="mt-1.5 block text-[12px] text-ink-soft">{p.name ?? p.hex}</span>
              </li>
            ))}
          </ul>
        </div>
        {data.room ? (
          <figure>
            <div className="aspect-[25/16] overflow-hidden rounded-sm bg-linen">
              <RoomScene room={data.room} looks={data.looks} title={`Ambiente ilustrativo: ${data.room.name}`} />
            </div>
            <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-soft">
              <span>Ambiente: {data.room.name}</span>
              <Link href={`/ambientes/${data.room.slug}`} className="inline-flex items-center gap-1 font-medium text-olive-deep underline-offset-4 hover:underline">
                Compra este ambiente <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </figcaption>
          </figure>
        ) : (
          <div className="flex aspect-[25/16] overflow-hidden rounded-sm" aria-hidden>
            {c.palette.map((hex) => (
              <span key={hex} className="flex-1" style={{ background: hex }} />
            ))}
          </div>
        )}
      </header>

      <section aria-labelledby="prod-h" className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <h2 id="prod-h" className="text-title">
            Productos de la colección
          </h2>
          <p className="text-sm text-ink-soft" aria-live="polite">
            {plural(products.length, "producto")}
          </p>
        </div>
        {data.categories.length > 1 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Filtrar por categoría">
            {[{ id: "todas", name: "Todas", count: data.products.length }, ...data.categories].map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  aria-pressed={cat === x.id}
                  onClick={() => setCat(x.id)}
                  className={cn("inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition-colors", cat === x.id ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink")}
                >
                  {x.name} <span className={cn("tabular-nums", cat === x.id ? "text-white/70" : "text-ink-faint")}>{x.count}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {products.length === 0 ? (
          <EmptyState title="Sin productos en esta categoría" description="Prueba con otra categoría de la colección." />
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {products.map(({ product }) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {data.fabrics.length > 0 && (
        <section aria-labelledby="telas-h" className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
            <h2 id="telas-h" className="text-title">
              Telas de la colección
            </h2>
            <Link href={`/telas?coleccion=${c.slug}`} className="text-sm font-medium text-olive-deep underline-offset-4 hover:underline">
              Ver en el catálogo de telas
            </Link>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-5">
            {data.fabrics.map((f) => (
              <li key={f.id} className="flex">
                <FabricCard fabric={f} className="w-full" action={<FabricQuickActions fabric={f} />} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="otras-h" className="mt-20 border-t border-line pt-10">
        <h2 id="otras-h" className="text-heading">
          Otras colecciones
        </h2>
        <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-4">
          {data.others.map((o) => (
            <li key={o.id}>
              <Link href={`/colecciones/${o.slug}`} className="group flex items-center gap-3">
                <span className="flex h-8 w-14 overflow-hidden rounded-xs" aria-hidden>
                  {o.palette.map((hex) => (
                    <span key={hex} className="flex-1" style={{ background: hex }} />
                  ))}
                </span>
                <span className="text-[15px] group-hover:text-olive-deep group-hover:underline group-hover:underline-offset-4">{o.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <FabricCompareBar />
    </div>
  );
}
