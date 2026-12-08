"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useEffect, type ReactNode } from "react";
import { PackageSearch } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Accordion } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/feedback";
import { Breadcrumbs, Carousel, SectionHeading } from "@/components/ui/misc";
import { PATTERN_LABELS, TEXTURE_LABELS, TRANSPARENCY_LABELS, USAGE_LABELS } from "@/data/vocabulary";
import { FabricCard } from "@/features/catalog/fabric-card";
import { ProductCard } from "@/features/catalog/product-card";
import { useQuery, useSession } from "@/hooks/use-store";
import { formatNumber } from "@/lib/format";
import { breadcrumbs, productBySlug, productById, productFacts, productFabric, productType } from "@/services/catalog";
import { rememberViewed } from "@/services/preferences";
import { ProductGallery } from "./product-gallery";
import { PurchasePanel, useVariantSelection } from "./purchase-panel";
import { ProductBoardSlot } from "./product-board-slot";
import type { Product } from "@/domain";

export function ProductView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const product = useQuery((db) => productBySlug(db, slug), [slug]);
  if (!product || !product.active)
    return (
      <div className="container-page py-20">
        <EmptyState
          icon={<PackageSearch />}
          title="No encontramos este producto"
          description="Puede que ya no esté disponible o que el enlace haya cambiado."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/buscar" className={buttonClass("primary")}>
                Ver catálogo
              </Link>
              <Link href="/" className={buttonClass("secondary")}>
                Ir al inicio
              </Link>
            </div>
          }
        />
      </div>
    );
  return <ProductDetail key={product.id} product={product} />;
}

function ProductDetail({ product }: { product: Product }) {
  const searchParams = useSearchParams();
  const state = useVariantSelection(product, searchParams.get("variante"));
  const data = useQuery(
    (db) => {
      const fabric = productFabric(db, product);
      const facts = productFacts(db, product);
      const ids = (list: string[]) => list.map((id) => productById(db, id)).filter((p): p is Product => !!p && p.active);
      return {
        crumbs: [{ label: "Inicio", href: "/" }, ...breadcrumbs(db, product.categoryId), { label: product.name }],
        fabric,
        facts,
        type: productType(db, product),
        related: ids(product.relatedIds),
        complementary: ids(product.complementaryIds),
        compatible: product.compatibleFabricIds.map((id) => db.fabrics.find((f) => f.id === id && f.active)).filter((f) => !!f),
        materialName: facts.materialName,
      };
    },
    [product],
  );
  const recent = useSession((s) => s.recentlyViewed);
  const recentProducts = useQuery((db) => recent.filter((id) => id !== product.id).map((id) => productById(db, id)).filter((p): p is Product => !!p && p.active).slice(0, 8), [recent, product.id]);
  useEffect(() => rememberViewed(product.id), [product.id]);

  const { facts, fabric } = data;
  const tech: Array<[string, ReactNode]> = [
    ["Composición", facts.composition],
    ["Material", data.materialName],
    ["Textura", facts.texture ? TEXTURE_LABELS[facts.texture] : undefined],
    ["Diseño", facts.pattern ? PATTERN_LABELS[facts.pattern] : undefined],
    ["Transparencia", facts.transparency ? TRANSPARENCY_LABELS[facts.transparency] : undefined],
    ["Uso", facts.usage ? USAGE_LABELS[facts.usage] : undefined],
    ["Resistencia a la abrasión", facts.abrasionCycles ? `${formatNumber(facts.abrasionCycles / 1000, 1)} mil ciclos Martindale` : undefined],
    ["Gramaje", facts.weightGsm ? `${facts.weightGsm} g/m²` : undefined],
    ["Antimanchas", facts.stainResistant ? "Sí" : undefined],
    ["Apto para mascotas", facts.petFriendly ? "Sí" : undefined],
    ["Medidas", state.variant?.dimensions],
    ["SKU", state.variant?.sku],
  ];

  return (
    <div className="container-page pb-8">
      <Breadcrumbs items={data.crumbs} className="pt-5 pb-6" />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <ProductGallery product={product} variant={state.variant} />
        </div>
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-40">
            {data.type && <p className="eyebrow mb-2">{data.type.name}</p>}
            <h1 className="text-title">{product.name}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{product.shortDescription}</p>
            <div className="mt-6">
              <PurchasePanel product={product} state={state} boardSlot={<ProductBoardSlot product={product} variantId={state.variant?.id} />} />
            </div>
            <Accordion
              className="mt-8 border-t border-line"
              defaultValue={["descripcion"]}
              items={[
                {
                  id: "descripcion",
                  title: "Descripción",
                  content: (
                    <div className="space-y-3">
                      <p>{product.description}</p>
                      {product.features.length > 0 && (
                        <ul className="list-disc space-y-1 pl-5">
                          {product.features.map((f) => (
                            <li key={f}>{f}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ),
                },
                {
                  id: "detalles",
                  title: "Detalles técnicos",
                  content: (
                    <dl className="grid grid-cols-[minmax(0,10rem)_1fr] gap-x-4 gap-y-2">
                      {tech
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <div key={k} className="contents">
                            <dt className="text-ink-soft">{k}</dt>
                            <dd className="text-ink">{v}</dd>
                          </div>
                        ))}
                      {fabric && (
                        <div className="contents">
                          <dt className="text-ink-soft">Tela</dt>
                          <dd>
                            <Link href={`/telas/${fabric.slug}`} className="text-ink underline underline-offset-2">
                              {fabric.name} ({fabric.code})
                            </Link>
                          </dd>
                        </div>
                      )}
                    </dl>
                  ),
                },
                {
                  id: "cuidados",
                  title: "Cuidados",
                  content: (
                    <ul className="list-disc space-y-1 pl-5">
                      {(product.care.length ? product.care : (fabric?.care ?? ["Consulta las indicaciones de la etiqueta."])).map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  ),
                },
                {
                  id: "despacho",
                  title: "Despacho, retiro y cambios",
                  content: (
                    <p>
                      El costo de despacho se calcula según tu comuna en el checkout. Puedes retirar sin costo en el taller. Revisa{" "}
                      <Link href="/ayuda/despachos" className="underline underline-offset-2">
                        despachos
                      </Link>{" "}
                      y{" "}
                      <Link href="/ayuda/cambios-y-devoluciones" className="underline underline-offset-2">
                        cambios y devoluciones
                      </Link>
                      .
                    </p>
                  ),
                },
              ]}
            />
          </div>
        </div>
      </div>

      {data.complementary.length > 0 && (
        <section className="pt-20" aria-label="Completa el look">
          <SectionHeading eyebrow="Combina con" title="Completa el look" />
          <Carousel label="Completa el look">
            {data.complementary.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Carousel>
        </section>
      )}

      {data.compatible.length > 0 && (
        <section className="pt-20" aria-label="Telas compatibles">
          <SectionHeading
            eyebrow="Hazlo a tu manera"
            title="Telas compatibles"
            description={product.configuratorId ? "Puedes confeccionar esta pieza a medida con cualquiera de estas telas." : "Telas de la misma familia para combinar en tu espacio."}
            action={
              <Link href="/telas" className="text-sm font-medium hover:text-olive-deep">
                Ver todas las telas
              </Link>
            }
          />
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {data.compatible.slice(0, 5).map((f) => (
              <li key={f.id}>
                <FabricCard fabric={f} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.related.length > 0 && (
        <section className="pt-20" aria-label="También te puede gustar">
          <SectionHeading title="También te puede gustar" />
          <Carousel label="Productos relacionados">
            {data.related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Carousel>
        </section>
      )}

      {recentProducts.length > 0 && (
        <section className="pt-20" aria-label="Vistos recientemente">
          <SectionHeading title="Vistos recientemente" />
          <Carousel label="Vistos recientemente">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} sizes="sm" />
            ))}
          </Carousel>
        </section>
      )}
    </div>
  );
}
