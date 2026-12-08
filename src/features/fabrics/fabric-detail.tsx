"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Scissors } from "lucide-react";
import { use, useState } from "react";
import type { Fabric, FabricVariant } from "@/domain";
import { FabricSwatchArt } from "@/components/art/product-art";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/feedback";
import { Breadcrumbs, Swatch } from "@/components/ui/misc";
import { AddToBoardButton } from "@/features/boards/add-to-board-button";
import { FavoriteButton } from "@/features/catalog/favorite-button";
import { ProductCard } from "@/features/catalog/product-card";
import { MissingState } from "@/features/content/missing-state";
import { USAGE_LABELS } from "@/data/vocabulary";
import { useHydrated, useQuery, useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { configuratorPath } from "@/services/catalog";
import { configuratorsForFabric, fabricBySlug, fabricCombinations, materialOf, productsWithFabric } from "@/services/fabrics";
import { toggleSample } from "./actions";
import { BuyByMeter } from "./buy-by-meter";
import { FabricCompareBar } from "./compare-bar";
import { FabricGallery } from "./fabric-gallery";
import { CompareToggle } from "./fabric-quick-actions";
import { fabricSpecRows, variantStatus } from "./lib";

/** Ficha de tela: galería, color, compra por metro, muestras, configuradores y ficha técnica. */
export function FabricDetailView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const fabric = useQuery((db) => {
    const f = fabricBySlug(db, decodeURIComponent(slug));
    return f?.active ? f : undefined;
  }, [slug]);
  if (!fabric)
    return (
      <MissingState
        title="No encontramos esta tela"
        description="Puede que el enlace esté incompleto o que la tela ya no esté disponible en el catálogo."
        links={[
          { href: "/telas", label: "Ver todas las telas" },
          { href: "/telas/muestras", label: "Pedir muestras" },
          { href: "/ayuda/contacto", label: "Contactarnos" },
        ]}
      />
    );
  return <FabricDetail key={fabric.id} fabric={fabric} />;
}

function FabricDetail({ fabric }: { fabric: Fabric }) {
  const searchParams = useSearchParams();
  const urlColor = searchParams.get("color");
  const [picked, setPicked] = useState<string | null>(null);
  const variant = fabric.variants.find((v) => v.id === (picked ?? urlColor)) ?? fabric.variants[0]!;

  const data = useQuery(
    (db) => ({
      material: materialOf(db, fabric),
      statuses: fabric.variants.map((v) => ({ variant: v, status: variantStatus(db, fabric, v) })),
      configurators: configuratorsForFabric(db, fabric).map((c) => ({ id: c.id, name: c.name, tagline: c.tagline, href: `${configuratorPath(db, c.id)}?tela=${fabric.id}&variante=${variant.id}` })),
      products: productsWithFabric(db, fabric.id).slice(0, 8),
      combos: fabricCombinations(db, fabric, 4),
      specs: fabricSpecRows(db, fabric),
      collection: db.collections.find((c) => c.id === fabric.collectionId && c.active),
    }),
    [fabric, variant.id],
  );
  const status = data.statuses.find((s) => s.variant.id === variant.id)!.status;

  const selectColor = (v: FabricVariant) => {
    setPicked(v.id);
    // Integración nativa con el router: actualiza useSearchParams sin recargar ni desplazar.
    window.history.replaceState(null, "", `/telas/${fabric.slug}?color=${v.id}`);
  };

  return (
    <div className="container-page pb-24">
      <Breadcrumbs className="pt-6" items={[{ label: "Inicio", href: "/" }, { label: "Telas", href: "/telas" }, { label: fabric.name }]} />

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <FabricGallery fabric={fabric} variant={variant} />
        </div>

        <div>
          <p className="eyebrow">
            {fabric.code}
            {data.material ? ` · ${data.material.name}` : ""}
          </p>
          <h1 className="text-title mt-2">{fabric.name}</h1>
          <p className="mt-1.5 text-[15px] text-ink-soft">{fabric.composition}</p>
          <p className="mt-4">
            <span className="font-serif text-2xl tabular-nums">{formatCLP(fabric.pricePerMeter)}</span> <span className="text-ink-soft">/ metro</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {fabric.stainResistant && <Badge tone="olive">Antimanchas</Badge>}
            {fabric.petFriendly && <Badge tone="olive">Apta mascotas</Badge>}
            {fabric.usage !== "interior" && <Badge tone="info">{USAGE_LABELS[fabric.usage]}</Badge>}
            {data.collection && (
              <Link href={`/colecciones/${data.collection.slug}`} className="rounded-xs bg-linen px-2 py-0.5 text-[12px] leading-5 font-medium text-ink-soft hover:text-ink">
                Colección {data.collection.name}
              </Link>
            )}
          </div>
          <p className="mt-5 max-w-prose text-[15px] leading-relaxed text-ink-soft">{fabric.description}</p>

          <section aria-labelledby="color-h" className="mt-8 border-t border-line pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="color-h" className="font-sans text-sm font-medium">
                Color: <span className="font-normal text-ink-soft">{variant.name}</span>
              </h2>
              <p className="text-[13px] text-ink-soft">{fabric.variants.length} colores</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label={`Colores de ${fabric.name}`}>
              {data.statuses.map(({ variant: v, status: s }) => (
                <Swatch key={v.id} size="lg" hex={v.hex} accentHex={v.accentHex} label={`${v.name} (${s.label.toLowerCase()})`} selected={v.id === variant.id} unavailable={!s.canBuy} onClick={() => selectColor(v)} />
              ))}
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px]" aria-live="polite">
              <Badge tone={status.tone} dot>
                {status.label}
              </Badge>
              <span className="text-ink-soft">{status.detail}</span>
            </p>
          </section>

          <section aria-labelledby="metro-h" className="mt-8 border-t border-line pt-6">
            <h2 id="metro-h" className="text-heading">
              Comprar por metro
            </h2>
            <div className="mt-4">
              <BuyByMeter key={variant.id} fabric={fabric} variant={variant} status={status} />
            </div>
          </section>

          <SampleBlock fabric={fabric} variant={variant} />

          {data.configurators.length > 0 && (
            <section aria-labelledby="cfg-h" className="mt-8 border-t border-line pt-6">
              <h2 id="cfg-h" className="text-heading">
                Usar en un configurador
              </h2>
              <p className="mt-1 text-sm text-ink-soft">Lleva esta tela ({variant.name}) a una confección a medida.</p>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {data.configurators.map((c) => (
                  <li key={c.id}>
                    <Link href={c.href} className="group flex items-center gap-4 py-3 hover:text-olive-deep">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium">{c.name}</span>
                        <span className="block text-[13px] text-ink-soft">{c.tagline}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <FavoriteButton kind="fabrics" id={fabric.id} name={fabric.name} variant="inline" />
            <CompareToggle fabric={fabric} withLabel className="h-11 px-4 text-sm" />
            <AddToBoardButton variant="inline" item={{ kind: "fabric", refId: fabric.id, variantId: variant.id, hex: variant.hex, label: `${fabric.name} · ${variant.name}` }} />
          </div>
        </div>
      </div>

      <section aria-labelledby="ficha-h" className="mt-20 grid gap-10 border-t border-line pt-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <h2 id="ficha-h" className="text-title">
            Ficha técnica
          </h2>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {data.specs.map((r) => (
              <div key={r.id} className="grid gap-1 py-3.5 sm:grid-cols-[12rem_1fr] sm:gap-6">
                <dt className="text-[13px] font-medium text-ink">{r.label}</dt>
                <dd>
                  <span className="text-[15px]">{r.value}</span>
                  {r.help && <span className="mt-0.5 block text-[13px] leading-snug text-ink-soft">{r.help}</span>}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[12px] text-ink-faint">Valores técnicos demostrativos. En un negocio real, valida siempre la ficha del proveedor.</p>
        </div>
        <div className="space-y-10">
          <div>
            <h3 className="text-heading">Cuidados</h3>
            <ul className="mt-4 space-y-2 text-sm text-ink-soft">
              {fabric.care.map((c) => (
                <li key={c} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-olive-deep" aria-hidden />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-heading">Disponibilidad por color</h3>
            <ul className="mt-4 divide-y divide-line text-sm">
              {data.statuses.map(({ variant: v, status: s }) => (
                <li key={v.id} className="flex items-center gap-3 py-2.5">
                  <span aria-hidden className="size-5 shrink-0 rounded-full border border-ink/15" style={{ background: v.accentHex ? `linear-gradient(135deg, ${v.hex} 55%, ${v.accentHex} 55%)` : v.hex }} />
                  <span className="min-w-0 flex-1">
                    {v.name}
                    <span className="block text-[12.5px] text-ink-soft">{s.detail}</span>
                  </span>
                  <Badge tone={s.tone}>{s.label}</Badge>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[12px] text-ink-faint">Inventario demostrativo, calculado con rollos y reservas.</p>
          </div>
        </div>
      </section>

      {data.products.length > 0 && (
        <section aria-labelledby="prod-h" className="mt-20">
          <h2 id="prod-h" className="text-title">
            Confeccionado con esta tela
          </h2>
          <p className="mt-2 text-[15px] text-ink-soft">Productos listos o a medida que usan o admiten {fabric.name}.</p>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {data.products.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} sizes="sm" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.combos.length > 0 && (
        <section aria-labelledby="combo-h" className="mt-20">
          <h2 id="combo-h" className="text-title">
            Combina bien con
          </h2>
          <p className="mt-2 text-[15px] text-ink-soft">Sugerencias por colección, paleta compartida y contraste de texturas.</p>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {data.combos.map(({ fabric: f, variant: v, reason }) => (
              <li key={f.id} className="group relative">
                <div className="flex aspect-[4/3] overflow-hidden rounded-sm">
                  <div className="w-1/2">
                    <FabricSwatchArt hex={variant.hex} accentHex={variant.accentHex} pattern={fabric.pattern} texture={fabric.texture} folded={false} />
                  </div>
                  <div className="w-1/2 transition-transform duration-500 group-hover:scale-[1.02]">
                    <FabricSwatchArt hex={v.hex} accentHex={v.accentHex} pattern={f.pattern} texture={f.texture} folded={false} title={`${f.name}, ${v.name}`} />
                  </div>
                </div>
                <h3 className="mt-3 font-sans text-[15px]">
                  <Link href={`/telas/${f.slug}?color=${v.id}`} className="after:absolute after:inset-0 hover:text-olive-deep">
                    {f.name} <span className="text-ink-soft">· {v.name}</span>
                  </Link>
                </h3>
                {reason && <p className="mt-0.5 text-[12.5px] text-ink-soft">{reason}</p>}
                <p className="mt-1 text-sm tabular-nums">{formatCLP(f.pricePerMeter)} / m</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <FabricCompareBar />
    </div>
  );
}

/** Bloque de muestra: las primeras N son sin costo. */
function SampleBlock({ fabric, variant }: { fabric: Fabric; variant: FabricVariant }) {
  const hydrated = useHydrated();
  const settings = useQuery((db) => db.settings.samples, []);
  const samples = useSession((s) => s.cart.filter((i) => i.kind === "sample"));
  const inCart = samples.some((i) => i.fabricVariantId === variant.id);
  const free = Math.max(0, settings.freeCount - samples.length);
  return (
    <section aria-labelledby="muestra-h" className="mt-8 rounded-md bg-linen/70 p-5">
      <div className="flex items-start gap-3">
        <Scissors className="mt-1 size-5 shrink-0 text-olive-deep" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 id="muestra-h" className="font-sans text-[15px] font-medium">
            Pide una muestra de {variant.name}
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
            Muestra de 15 × 15 cm. Las primeras {settings.freeCount} muestras son sin costo; las siguientes cuestan {formatCLP(settings.unitPrice)} c/u (máximo {settings.maxPerRequest} por solicitud).
          </p>
          <div className="mt-1 min-h-5 text-[13px]" aria-live="polite">
            {!hydrated ? (
              <Skeleton className="h-4 w-48" />
            ) : samples.length > 0 ? (
              <p>
                Llevas {samples.length} {samples.length === 1 ? "muestra" : "muestras"}. {free > 0 ? `Te quedan ${free} sin costo.` : "Las próximas tienen costo."}{" "}
                <Link href="/telas/muestras" className="text-olive-deep underline underline-offset-4">
                  Ver mis muestras
                </Link>
              </p>
            ) : null}
          </div>
          {fabric.sampleAvailable ? (
            <Button variant={inCart ? "subtle" : "secondary"} className={cn("mt-3", inCart && "border border-olive-deep")} aria-pressed={inCart} onClick={() => toggleSample(fabric, variant)}>
              {inCart ? <Check aria-hidden /> : <Scissors aria-hidden />}
              {inCart ? "Muestra en tu carro · quitar" : "Pedir muestra de este color"}
            </Button>
          ) : (
            <p className="mt-3 text-[13px] text-ink-soft">Esta tela no tiene muestras disponibles.</p>
          )}
        </div>
      </div>
    </section>
  );
}
