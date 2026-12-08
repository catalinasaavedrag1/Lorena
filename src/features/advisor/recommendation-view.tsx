"use client";

import Link from "next/link";
import { ArrowRight, Lightbulb } from "lucide-react";
import type { ReactNode } from "react";
import type { AdvisorRecommendation, Fabric, Product } from "@/domain";
import { FabricCard } from "@/features/catalog/fabric-card";
import { ProductCard } from "@/features/catalog/product-card";
import { AddToBoardButton } from "@/features/boards/add-to-board-button";
import { useDb } from "@/hooks/use-store";
import { configuratorPath } from "@/services/catalog";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h4 className="eyebrow">{title}</h4>
      {children}
    </section>
  );
}

/** Sugerencias del asesor: productos, telas, paletas, confecciones a medida y consejos. */
export function RecommendationView({ rec, extraTips = [] }: { rec: AdvisorRecommendation; extraTips?: string[] }) {
  const db = useDb();
  const products = rec.productIds.map((id) => db.products.find((p) => p.id === id)).filter((p): p is Product => !!p && p.active);
  const fabrics = rec.fabrics
    .map((c) => ({ fabric: db.fabrics.find((f) => f.id === c.fabricId), variantId: c.variantId }))
    .filter((x): x is { fabric: Fabric; variantId: string } => !!x.fabric && x.fabric.active);
  const configurators = rec.configuratorIds.map((id) => ({
    id,
    href: configuratorPath(db, id),
    label: id === "tapiceria" ? "Cotizar tapicería" : `Diseñar ${db.configurators.find((c) => c.id === id)?.name.toLowerCase() ?? id} a medida`,
    tagline: id === "tapiceria" ? "Envía fotos y medidas de tu mueble para recibir una cotización." : db.configurators.find((c) => c.id === id)?.tagline,
  }));
  const tips = [...rec.tips, ...extraTips];

  return (
    <div className="space-y-8 border-l-2 border-sand pl-4 sm:pl-6">
      <h3 className="font-serif text-xl text-ink">{rec.title}</h3>

      {products.length > 0 && (
        <Block title="Productos del catálogo">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4">
            {products.map((p) => (
              <li key={p.id} className="relative">
                <ProductCard product={p} sizes="sm" />
                <AddToBoardButton item={{ kind: "product", refId: p.id, label: p.name }} className="absolute top-14 right-2.5 z-10" />
              </li>
            ))}
          </ul>
        </Block>
      )}

      {fabrics.length > 0 && (
        <Block title="Telas sugeridas">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3">
            {fabrics.map(({ fabric, variantId }) => (
              <li key={fabric.id} className="relative">
                <FabricCard fabric={fabric} />
                <AddToBoardButton item={{ kind: "fabric", refId: fabric.id, variantId, label: fabric.name }} className="absolute top-14 right-2.5 z-10" />
              </li>
            ))}
          </ul>
        </Block>
      )}

      {rec.palettes.map((palette) => {
        const collection = db.collections.find((c) => `Colección ${c.name}` === palette.name);
        return (
          <Block key={palette.name} title="Paleta sugerida">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm text-ink">{palette.name}</p>
              {collection && (
                <Link href={`/colecciones/${collection.slug}`} className="text-[13px] text-olive-deep underline underline-offset-4">
                  Ver colección
                </Link>
              )}
            </div>
            <ul className="flex flex-wrap gap-3">
              {palette.colors.map((hex) => (
                <li key={hex} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-1 pl-1">
                  <span className="size-8 rounded-full ring-1 ring-black/10" style={{ background: hex }} aria-hidden />
                  <span className="text-[12.5px] text-ink-soft tabular-nums">{hex.toUpperCase()}</span>
                  <AddToBoardButton item={{ kind: "color", hex, label: `${palette.name} ${hex.toUpperCase()}` }} label={`el color ${hex.toUpperCase()}`} />
                </li>
              ))}
            </ul>
          </Block>
        );
      })}

      {configurators.length > 0 && (
        <Block title="Hecho a tu medida">
          <ul className="divide-y divide-line border-y border-line">
            {configurators.map((c) => (
              <li key={c.id}>
                <Link href={c.href} className="group flex items-center justify-between gap-4 py-3">
                  <span>
                    <span className="block text-sm font-medium text-ink group-hover:text-olive-deep">{c.label}</span>
                    {c.tagline && <span className="block text-[13px] text-ink-soft">{c.tagline}</span>}
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-ink-soft group-hover:text-olive-deep" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {tips.length > 0 && (
        <Block title="Consejos">
          <ul className="space-y-2">
            {tips.map((t) => (
              <li key={t} className="flex gap-2.5 text-sm leading-relaxed text-ink">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-terracotta" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  );
}
