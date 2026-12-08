"use client";

import Link from "next/link";
import { ArrowRight, Camera, ClipboardCheck, FileText, Hammer, HandCoins, Search, Truck } from "lucide-react";
import type { Db } from "@/domain";
import { ProductArt } from "@/components/art/product-art";
import { ProjectBeforeAfter } from "@/components/art/project-before-after";
import { buttonClass } from "@/components/ui/button";
import { Accordion } from "@/components/ui/disclosure";
import { Breadcrumbs, SectionHeading } from "@/components/ui/misc";
import { useQuery } from "@/hooks/use-store";
import { formatDays } from "@/lib/format";
import { categoryBySlug, categoryHref, childrenOf, productsInCategory } from "@/services/catalog";
import { fabricIncompatibility } from "@/services/configurator/validation";
import { fabricById } from "@/services/fabrics";
import { globalRules } from "@/services/pricing/rules";
import { FabricCard } from "@/features/catalog/fabric-card";
import { ProductCard } from "@/features/catalog/product-card";

function landingData(db: Db) {
  const category = categoryBySlug(db, "tapiceria");
  const ctx = { fabrics: db.fabrics, applications: db.fabricApplications };
  const fabrics = db.fabrics
    .filter((f) => f.active && !fabricIncompatibility(f, "tapiceria", ctx))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.abrasionCycles - a.abrasionCycles || a.code.localeCompare(b.code))
    .slice(0, 4);
  const hero = fabrics[0];
  const heroVariant = hero?.variants[Math.min(1, hero.variants.length - 1)];
  return {
    services: category ? childrenOf(db, category.id).map((c) => ({ id: c.id, name: c.name, description: c.description, href: categoryHref(db, c), art: c.art })) : [],
    products: category ? productsInCategory(db, category.id).slice(0, 8) : [],
    gallery: db.content.gallery.filter((g) => g.active).map((project) => ({ project, fabric: fabricById(db, project.fabricId) })),
    fabrics,
    faqs: db.content.faqs.filter((f) => f.topic === "Tapicería").sort((a, b) => a.order - b.order),
    schema: db.configurators.find((c) => c.id === "tapiceria"),
    depositPct: globalRules(db.pricing).depositPct,
    hero: { hex: heroVariant?.hex ?? "#7B8266", accentHex: heroVariant?.accentHex, pattern: hero?.pattern ?? "liso", texture: hero?.texture ?? "terciopelo" },
  };
}

/** Página /tapiceria: servicio, proceso, galería, telas, servicios y preguntas frecuentes. */
export function UpholsteryLanding() {
  const d = useQuery(landingData);
  const process = [
    { icon: <Camera aria-hidden />, title: "Solicitud con fotos", text: "Envías medidas y fotos de uno o varios muebles desde el cotizador en línea." },
    { icon: <Search aria-hidden />, title: "Revisión", text: "Una persona del taller revisa tu solicitud. No hay análisis automático de imágenes." },
    { icon: <Truck aria-hidden />, title: "Visita o retiro", text: "Si hace falta, coordinamos una visita técnica o el retiro del mueble." },
    { icon: <FileText aria-hidden />, title: "Propuesta con alternativas", text: "Recibes un presupuesto con opciones de tela y de trabajo en Mi cuenta." },
    { icon: <HandCoins aria-hidden />, title: "Aprobación y abono", text: `Eliges una alternativa y pagas un abono del ${Math.round(d.depositPct * 100)} % (demo).` },
    { icon: <Hammer aria-hidden />, title: "Taller", text: "Desarmamos, revisamos estructura y espumas, y tapizamos. Puedes seguir el avance." },
    { icon: <ClipboardCheck aria-hidden />, title: "Entrega", text: "Despachamos el mueble terminado o lo retiras en el taller." },
  ];

  return (
    <div className="pb-20">
      {/* Portada */}
      <section className="container-page grid items-center gap-10 pt-6 pb-14 md:pt-8 lg:grid-cols-12 lg:pb-20" aria-labelledby="tapiceria-title">
        <div className="lg:col-span-6">
          <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Tapicería" }]} className="mb-8" />
          <p className="eyebrow mb-3">Taller de tapicería</p>
          <h1 id="tapiceria-title" className="text-display">
            Renovamos tus muebles, pieza por pieza
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-soft">
            Retapizado de sofás, sitiales, sillas y respaldos, cambio de espumas y restauración. Cotiza en línea con fotos y medidas: te respondemos con un presupuesto con alternativas de tela.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/tapiceria/cotizar" className={buttonClass("primary", "lg")}>
              Cotizar tapicería <ArrowRight aria-hidden />
            </Link>
            <Link href="#galeria" className={buttonClass("secondary", "lg")}>
              Ver trabajos
            </Link>
          </div>
          <dl className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-line pt-5 text-sm">
            <div>
              <dt className="text-ink-soft">Plazo de taller</dt>
              <dd className="mt-0.5 font-medium text-ink">{d.schema ? formatDays(d.schema.leadTime) : "Según evaluación"}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">Cotización</dt>
              <dd className="mt-0.5 font-medium text-ink">Sin costo, con alternativas</dd>
            </div>
            <div>
              <dt className="text-ink-soft">Logística</dt>
              <dd className="mt-0.5 font-medium text-ink">Retiro, taller o visita</dd>
            </div>
          </dl>
        </div>
        <div className="lg:col-span-6">
          <div className="aspect-[5/4] overflow-hidden rounded-md bg-linen">
            <ProductArt render="wingchair" {...d.hero} ratio="landscape" title="Ilustración: sitial recién tapizado" className="h-full w-full" />
          </div>
        </div>
      </section>

      {/* Qué hacemos */}
      {d.services.length > 0 && (
        <section className="container-page border-t border-line py-14" aria-labelledby="h-servicios">
          <SectionHeading eyebrow="Qué hacemos" title={<span id="h-servicios">Trabajos de tapicería</span>} description="Cada trabajo se evalúa según el mueble, su estado y la tela que elijas." />
          <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {d.services.map((s) => (
              <li key={s.id}>
                <Link href={s.href} className="group flex items-center gap-4 rounded-md border border-line bg-surface p-3 transition-colors hover:border-ink-faint">
                  <span className="size-16 shrink-0 overflow-hidden rounded-sm bg-linen">
                    <ProductArt render={s.art.render} hex={s.art.hex} ratio="square" className="h-full w-full" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium text-ink group-hover:text-olive-deep">{s.name}</span>
                    <span className="block text-[13px] leading-snug text-ink-soft">{s.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Proceso */}
      <section className="bg-linen/60 py-14" aria-labelledby="h-proceso">
        <div className="container-page">
          <SectionHeading eyebrow="Cómo trabajamos" title={<span id="h-proceso">Del primer mensaje a la entrega</span>} description="Sin sorpresas: el presupuesto se define después de revisar tu mueble y nada se cobra antes de que lo apruebes." />
          <ol className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {process.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-olive-deep [&_svg]:size-[18px]">{s.icon}</span>
                <div>
                  <p className="font-medium text-ink">
                    <span className="mr-1 text-ink-faint tabular-nums">{i + 1}.</span>
                    {s.title}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10">
            <Link href="/tapiceria/cotizar" className={buttonClass("primary")}>
              Empezar mi solicitud <ArrowRight aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* Galería antes / después */}
      {d.gallery.length > 0 && (
        <section id="galeria" className="container-page scroll-mt-32 py-14 lg:scroll-mt-44" aria-labelledby="h-galeria">
          <SectionHeading eyebrow="Antes y después" title={<span id="h-galeria">Trabajos del taller</span>} description="Desliza el control de cada imagen para comparar." />
          <ul className="grid gap-x-6 gap-y-10 md:grid-cols-2 xl:grid-cols-4">
            {d.gallery.map(({ project, fabric }) => (
              <li key={project.id}>
                <ProjectBeforeAfter project={project} className="aspect-square w-full" />
                <h3 className="mt-3 font-serif text-xl text-ink">{project.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{project.description}</p>
                <p className="mt-1.5 text-[13px] text-ink-soft">
                  Plazo aproximado: {project.durationDays} días
                  {fabric && (
                    <>
                      {" · "}
                      <Link href={`/telas/${fabric.slug}`} className="text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
                        Tela {fabric.name}
                      </Link>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-ink-faint">Imágenes demostrativas (ilustraciones) de una tienda de demostración: no corresponden a trabajos reales.</p>
        </section>
      )}

      {/* Telas recomendadas */}
      {d.fabrics.length > 0 && (
        <section className="container-page border-t border-line py-14" aria-labelledby="h-telas">
          <SectionHeading
            eyebrow="Telas recomendadas"
            title={<span id="h-telas">Telas aptas para tapicería</span>}
            description="Filtramos por uso en tapicería y resistencia a la abrasión. Pide muestras para ver el color y la textura en tu casa."
            action={
              <Link href="/telas?aplicacion=tapiceria" className="inline-flex items-center gap-1 text-sm font-medium hover:text-olive-deep">
                Ver todas <ArrowRight className="size-4" aria-hidden />
              </Link>
            }
          />
          <ul className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {d.fabrics.map((f) => (
              <li key={f.id}>
                <FabricCard fabric={f} />
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-ink-soft">
            ¿No sabes cuál elegir? En el cotizador puedes marcar <span className="font-medium text-ink">“Necesito asesoría”</span> o{" "}
            <Link href="/telas/muestras" className="text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
              pedir muestras
            </Link>
            .
          </p>
        </section>
      )}

      {/* Servicios del catálogo */}
      {d.products.length > 0 && (
        <section className="container-page border-t border-line py-14" aria-labelledby="h-precios">
          <SectionHeading eyebrow="Servicios" title={<span id="h-precios">Valores de referencia</span>} description="Precios referenciales por tipo de mueble. El valor final se confirma en el presupuesto." />
          <ul className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {d.products.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Preguntas frecuentes */}
      {d.faqs.length > 0 && (
        <section className="container-page grid gap-8 border-t border-line py-14 lg:grid-cols-12" aria-labelledby="h-faq">
          <div className="lg:col-span-4">
            <p className="eyebrow mb-2">Preguntas frecuentes</p>
            <h2 id="h-faq" className="text-title">
              Sobre el servicio
            </h2>
            <p className="mt-3 text-sm text-ink-soft">
              ¿Tienes otra duda?{" "}
              <Link href="/ayuda" className="text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
                Visita el centro de ayuda
              </Link>
              .
            </p>
          </div>
          <Accordion className="border-t border-line lg:col-span-8" type="single" items={d.faqs.map((f) => ({ id: f.id, title: f.question, content: <p className="text-ink-soft">{f.answer}</p> }))} />
        </section>
      )}

      {/* Llamado final */}
      <section className="container-page" aria-labelledby="h-cta">
        <div className="flex flex-col items-start justify-between gap-6 rounded-md bg-olive-deep px-6 py-10 text-white md:flex-row md:items-center md:px-10">
          <div className="max-w-xl">
            <h2 id="h-cta" className="font-serif text-[28px] leading-tight text-white">
              ¿Listo para renovar tu mueble?
            </h2>
            <p className="mt-2 text-white/80">Envía fotos y medidas en pocos minutos. Cotizar no tiene costo y puedes incluir varios muebles en la misma solicitud.</p>
          </div>
          <Link href="/tapiceria/cotizar" className={buttonClass("secondary", "lg", "border-white bg-white text-ink hover:bg-canvas")}>
            Cotizar tapicería <ArrowRight aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
