"use client";

import Link from "next/link";
import { ArrowRight, Clock, Ruler } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { useQuery } from "@/hooks/use-store";
import { configuratorPath } from "@/services/catalog";
import { diagramKindFor, MeasureDiagram } from "@/features/configurator/diagrams/measure-diagram";
import { articlesOf } from "./lib";

/** Guías de medición (ventanas, mesas, colchones, sofás). */
export function GuidesIndex() {
  const guides = useQuery(
    (db) =>
      articlesOf(db, ["guia"]).map((g) => {
        const diagram = g.body.find((b) => b.type === "diagram");
        const cfg = g.configuratorId ? db.configurators.find((c) => c.id === g.configuratorId && c.active) : undefined;
        return { guide: g, kind: diagram?.type === "diagram" ? diagramKindFor(diagram.diagram) : null, configurator: cfg ? { name: cfg.name, href: configuratorPath(db, cfg.id) } : undefined };
      }),
    [],
  );
  return (
    <div className="container-page pb-20">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Guías para medir" }]}
        eyebrow="Guías"
        title="Mide una vez, confecciona a la medida"
        description="Paso a paso con diagramas para tomar las medidas de ventanas, mesas, colchones y sofás antes de configurar tu pedido."
      />
      {guides.length === 0 ? (
        <EmptyState icon={<Ruler />} title="Aún no hay guías publicadas" />
      ) : (
        <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2">
          {guides.map(({ guide: g, kind, configurator }) => (
            <li key={g.id} className="group relative flex flex-col">
              <div className="rounded-md border border-line bg-surface p-4 transition-colors group-hover:border-line-strong">{kind ? <MeasureDiagram kind={kind} className="mx-auto max-h-64" /> : <div className="aspect-[16/9]" />}</div>
              <p className="mt-4 flex items-center gap-1.5 text-[12px] text-ink-soft">
                <Clock className="size-3.5" aria-hidden /> {g.readingMinutes} min de lectura
              </p>
              <h2 className="mt-1 font-serif text-2xl leading-snug">
                <Link href={`/guias/${g.slug}`} className="after:absolute after:inset-0 hover:text-olive-deep">
                  {g.title}
                </Link>
              </h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{g.excerpt}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-1 font-medium text-olive-deep" aria-hidden>
                  Leer guía <ArrowRight className="size-4" />
                </span>
                {configurator && (
                  <Link href={configurator.href} className="relative z-10 text-ink-soft underline underline-offset-4 hover:text-ink">
                    Ir a {configurator.name.toLowerCase()}
                  </Link>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
      <aside className="mt-20 flex flex-col items-start gap-4 rounded-md bg-linen p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <h2 className="font-serif text-xl">Guarda tus medidas</h2>
          <p className="mt-1 text-sm text-ink-soft">Registra tus ventanas, mesas y muebles en tu cuenta para usarlas en cualquier configurador.</p>
        </div>
        <Link href="/mi-cuenta/medidas" className={buttonClass("primary")}>
          Mis medidas
        </Link>
      </aside>
    </div>
  );
}
