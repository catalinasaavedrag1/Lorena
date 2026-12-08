"use client";

import Link from "next/link";
import { ArrowRight, Calculator, Palette, Ruler, Scissors } from "lucide-react";
import { useEffect, useState } from "react";
import type { ConfiguratorId, ConfiguratorSchema, Db } from "@/domain";
import { ProductArt } from "@/components/art/product-art";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { useHydrated, useQuery } from "@/hooks/use-store";
import { formatCLP, formatDate, formatDays } from "@/lib/format";
import { configuratorFromPrice, configuratorRender } from "@/services/configurator/summary";
import { fabricIncompatibility } from "@/services/configurator/validation";
import { readDraft } from "./lib/drafts";

/** Tela destacada compatible para ilustrar cada configurador (varía por posición para dar color al índice). */
function artLook(db: Db, schema: ConfiguratorSchema, index: number) {
  const ctx = { fabrics: db.fabrics, applications: db.fabricApplications };
  const candidates = db.fabrics.filter((f) => f.active && f.featured && !fabricIncompatibility(f, schema.fabricApplication, ctx)).sort((a, b) => a.code.localeCompare(b.code));
  const fabric = candidates[index % Math.max(1, candidates.length)];
  const variant = fabric?.variants[(index + 1) % Math.max(1, fabric.variants.length)];
  return { hex: variant?.hex ?? "#D8CDBB", accentHex: variant?.accentHex, pattern: fabric?.pattern ?? "liso", texture: fabric?.texture ?? "lino" };
}

const HOW = [
  { icon: <Ruler aria-hidden />, title: "Mide", text: "Sigue los diagramas acotados o usa medidas guardadas en tu cuenta." },
  { icon: <Palette aria-hidden />, title: "Elige la tela", text: "Sólo te mostramos telas aptas para cada confección, con muestras disponibles." },
  { icon: <Calculator aria-hidden />, title: "Revisa el precio", text: "Calculamos metros de tela, confección y terminaciones al instante." },
  { icon: <Scissors aria-hidden />, title: "Confeccionamos", text: "Compra con abono o, si el caso es complejo, te enviamos un presupuesto." },
];

/** Índice /a-medida: configuradores disponibles con precio "desde". */
export function ConfiguratorsIndex() {
  const hydrated = useHydrated();
  const items = useQuery(
    (db) =>
      db.configurators
        .filter((c) => c.active && !c.multiItem)
        .map((schema, i) => ({ schema, from: configuratorFromPrice(db, schema), look: artLook(db, schema, i), render: configuratorRender(schema) })),
    [],
  );
  const [drafts, setDrafts] = useState<Array<{ id: ConfiguratorId; name: string; savedAt: string }>>([]);
  useEffect(() => {
    if (!hydrated) return;
    // Los borradores viven en localStorage: se leen después de hidratar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDrafts(items.flatMap(({ schema }) => { const d = readDraft(schema.id); return d ? [{ id: schema.id, name: schema.name, savedAt: d.savedAt }] : []; }));
  }, [hydrated, items]);

  return (
    <div className="container-page pb-16">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "A medida" }]}
        eyebrow="Confección a medida"
        title="Hecho a la medida de tu casa"
        description="Configura cortinas, manteles, sábanas, fundas y cojines paso a paso. Verás una vista previa con tu tela, los metros necesarios y un precio estimado al instante."
      />

      {drafts.length > 0 && (
        <div className="mb-8 rounded-md border border-line bg-surface px-4 py-3">
          <p className="text-sm font-medium text-ink">Continúa donde quedaste</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {drafts.map((d) => (
              <li key={d.id}>
                <Link href={`/a-medida/${d.id}`} className="text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
                  {d.name}
                </Link>
                <span className="text-ink-faint"> · borrador del {formatDate(d.savedAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ schema, from, look, render }) => (
          <li key={schema.id} className="group relative flex flex-col">
            <div className="aspect-[4/3] overflow-hidden rounded-md bg-linen">
              <ProductArt render={render} {...look} ratio="landscape" className="transition-transform duration-700 group-hover:scale-[1.03]" />
            </div>
            <div className="flex flex-1 flex-col pt-4">
              <h2 className="font-serif text-xl text-ink">
                <Link href={`/a-medida/${schema.slug}`} className="after:absolute after:inset-0 after:content-[''] hover:text-olive-deep">
                  {schema.name}
                </Link>
              </h2>
              <p className="mt-1 text-[15px] text-ink-soft">{schema.tagline}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{schema.description}</p>
              <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
                <div>
                  <p className="text-sm">
                    <span className="text-ink-soft">Desde </span>
                    <span className="font-medium tabular-nums text-ink">{formatCLP(from.amount)}</span>
                  </p>
                  <p className="text-[12px] text-ink-faint">
                    {from.mode === "calculated" ? "Estimación con valores típicos y tela de entrada" : "Valor referencial: se confirma con presupuesto"} · {formatDays(schema.leadTime)}
                  </p>
                </div>
                <span className={buttonClass("secondary", "sm", "relative")} aria-hidden>
                  Configurar <ArrowRight />
                </span>
              </div>
            </div>
          </li>
        ))}
        <li className="group relative flex flex-col">
          <div className="aspect-[4/3] overflow-hidden rounded-md bg-linen">
            <ProductArt render="wingchair" hex="#7B8266" texture="terciopelo" pattern="liso" ratio="landscape" className="transition-transform duration-700 group-hover:scale-[1.03]" />
          </div>
          <div className="flex flex-1 flex-col pt-4">
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-xl text-ink">
                <Link href="/tapiceria" className="after:absolute after:inset-0 after:content-[''] hover:text-olive-deep">
                  Tapicería
                </Link>
              </h2>
              <Badge tone="accent">Servicio</Badge>
            </div>
            <p className="mt-1 text-[15px] text-ink-soft">Retapizado, espumas y restauración</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">Cotiza uno o varios muebles con fotos y medidas. Te enviamos un presupuesto con alternativas.</p>
            <p className="mt-auto pt-4 text-[12px] text-ink-faint">Precio referencial en rango · evaluación técnica</p>
          </div>
        </li>
      </ul>

      <section aria-labelledby="como-funciona" className="mt-16 border-t border-line pt-10">
        <h2 id="como-funciona" className="text-title">
          Cómo funciona
        </h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-olive-soft text-olive-deep [&_svg]:size-[18px]">{s.icon}</span>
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
        <div className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
          <Link href="/guias" className="group rounded-md border border-line bg-surface p-4 hover:border-ink-faint">
            <p className="font-medium text-ink group-hover:text-olive-deep">Guías de medición</p>
            <p className="mt-1 text-ink-soft">Cómo medir ventanas, mesas, colchones y muebles.</p>
          </Link>
          <Link href="/mi-cuenta/medidas" className="group rounded-md border border-line bg-surface p-4 hover:border-ink-faint">
            <p className="font-medium text-ink group-hover:text-olive-deep">Mis medidas guardadas</p>
            <p className="mt-1 text-ink-soft">Reutiliza las medidas de tus ventanas y muebles.</p>
          </Link>
          <Link href="/telas/muestras" className="group rounded-md border border-line bg-surface p-4 hover:border-ink-faint">
            <p className="font-medium text-ink group-hover:text-olive-deep">Pide muestras de tela</p>
            <p className="mt-1 text-ink-soft">Compara colores y texturas antes de confeccionar.</p>
          </Link>
        </div>
        <p className="mt-6 text-[12.5px] text-ink-faint">Los precios mostrados son estimaciones automáticas de una tienda demostrativa. Los casos complejos (grandes formatos, geometrías especiales) se derivan a cotización.</p>
      </section>
    </div>
  );
}
