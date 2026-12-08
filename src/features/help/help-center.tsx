"use client";

import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone, Search } from "lucide-react";
import { useState } from "react";
import type { Settings } from "@/domain";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { Accordion } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/field";
import { faqGroups } from "@/features/content/lib";
import { useQuery } from "@/hooks/use-store";
import { plural } from "@/lib/format";

/** Centro de ayuda: preguntas frecuentes por tema, índice de páginas y contacto. */
export function HelpCenter() {
  const [q, setQ] = useState("");
  const { groups, total } = useQuery((db) => faqGroups(db, q), [q]);
  const pages = useQuery((db) => db.content.helpPages, []);
  const business = useQuery((db) => db.settings.business, []);
  const searching = q.trim().length > 0;

  return (
    <div className="container-page pb-20">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Ayuda" }]}
        eyebrow="Centro de ayuda"
        title="¿En qué te ayudamos?"
        description="Respuestas rápidas sobre compras, despachos, confección a medida, tapicería y muestras."
      >
        <div className="mt-6 max-w-xl">
          <label htmlFor="faq-q" className="sr-only">
            Buscar en preguntas frecuentes
          </label>
          <Input id="faq-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca: despacho, abono, muestras…" prefixNode={<Search className="size-4" aria-hidden />} className="h-12" />
          <p className="mt-2 text-[13px] text-ink-soft" aria-live="polite">
            {searching ? `${plural(total, "resultado")} para «${q.trim()}»` : `${plural(total, "pregunta")} frecuentes`}
          </p>
        </div>
      </PageHeader>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <section aria-labelledby="faq-h">
          <h2 id="faq-h" className="sr-only">
            Preguntas frecuentes
          </h2>
          {groups.length === 0 ? (
            <EmptyState
              icon={<Search />}
              title="No encontramos respuestas"
              description="Prueba con otras palabras o escríbenos: te respondemos en horario hábil."
              action={
                <Link href="/ayuda/contacto" className={buttonClass("primary")}>
                  Contactarnos
                </Link>
              }
            />
          ) : (
            <div className="space-y-10">
              {groups.map((g) => (
                <div key={g.topic}>
                  <h3 className="eyebrow mb-1">{g.topic}</h3>
                  <Accordion
                    key={searching ? `s-${q}` : "all"}
                    type="multiple"
                    defaultValue={searching ? g.items.map((f) => f.id) : []}
                    items={g.items.map((f) => ({ id: f.id, title: f.question, content: <p className="max-w-prose">{f.answer}</p> }))}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-10">
          <nav aria-labelledby="help-pages-h">
            <h2 id="help-pages-h" className="text-heading">
              Información útil
            </h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {pages.map((p) => (
                <li key={p.id}>
                  <Link href={`/ayuda/${p.slug}`} className="group flex items-center gap-3 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] group-hover:text-olive-deep">{p.title}</span>
                      <span className="block text-[13px] text-ink-soft">{p.summary}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ContactCard business={business} />
        </aside>
      </div>
    </div>
  );
}

type Business = Settings["business"];

/** Datos de contacto del negocio (configurables en administración). */
export function ContactCard({ business, showFormLink = true }: { business: Business; showFormLink?: boolean }) {
  return (
    <section aria-labelledby="contact-h" className="rounded-md bg-linen p-5">
      <h2 id="contact-h" className="text-heading">
        Contacto
      </h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        <li>
          <a href={`tel:${business.phone.replace(/\s+/g, "")}`} className="flex items-center gap-2.5 hover:text-olive-deep">
            <Phone className="size-4 text-olive-deep" aria-hidden /> {business.phone}
          </a>
        </li>
        <li>
          <a href={`mailto:${business.email}`} className="flex items-center gap-2.5 hover:text-olive-deep">
            <Mail className="size-4 text-olive-deep" aria-hidden /> {business.email}
          </a>
        </li>
        {business.whatsapp && (
          <li className="flex items-center gap-2.5">
            <MessageCircle className="size-4 text-olive-deep" aria-hidden /> WhatsApp {business.whatsapp}
          </li>
        )}
        <li className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-olive-deep" aria-hidden /> {business.address}, {business.city}
        </li>
      </ul>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px] text-ink-soft">
        {business.hours.map((h) => (
          <div key={h.days} className="contents">
            <dt>{h.days}</dt>
            <dd>{h.hours}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[12px] text-ink-faint">Datos de contacto demostrativos.</p>
      {showFormLink && (
        <Link href="/ayuda/contacto" className={buttonClass("secondary", "md", "mt-4 w-full")}>
          Escríbenos
        </Link>
      )}
    </section>
  );
}
