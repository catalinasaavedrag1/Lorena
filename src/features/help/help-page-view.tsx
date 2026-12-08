"use client";

import Link from "next/link";
import { use } from "react";
import type { HelpPage } from "@/domain";
import { PageHeader } from "@/components/layout/page-header";
import { MissingState } from "@/features/content/missing-state";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { ContactForm } from "./contact-form";
import { ContactCard } from "./help-center";

export function HelpPageView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const page = useQuery((db) => db.content.helpPages.find((p) => p.slug === decodeURIComponent(slug)), [slug]);
  if (!page)
    return (
      <MissingState
        title="No encontramos esta página de ayuda"
        description="Revisa las preguntas frecuentes o escríbenos."
        links={[
          { href: "/ayuda", label: "Centro de ayuda" },
          { href: "/ayuda/contacto", label: "Contacto" },
        ]}
      />
    );
  return <HelpPageDetail page={page} />;
}

/** Página de ayuda (secciones). En "contacto" agrega el formulario simulado. */
function HelpPageDetail({ page }: { page: HelpPage }) {
  const pages = useQuery((db) => db.content.helpPages, []);
  const business = useQuery((db) => db.settings.business, []);
  const isContact = page.slug === "contacto";
  return (
    <div className="container-page pb-20">
      <PageHeader breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Ayuda", href: "/ayuda" }, { label: page.title }]} eyebrow="Ayuda" title={page.title} description={page.summary} />
      <div className="grid gap-12 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Páginas de ayuda" className="order-2 lg:order-1">
          <ul className="space-y-0.5 border-l border-line lg:sticky lg:top-24">
            <li>
              <Link href="/ayuda" className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm text-ink-soft hover:border-line-strong hover:text-ink">
                Preguntas frecuentes
              </Link>
            </li>
            {pages.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/ayuda/${p.slug}`}
                  aria-current={p.id === page.id ? "page" : undefined}
                  className={cn("-ml-px block border-l-2 py-1.5 pl-4 text-sm", p.id === page.id ? "border-olive-deep font-medium text-ink" : "border-transparent text-ink-soft hover:border-line-strong hover:text-ink")}
                >
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="order-1 min-w-0 lg:order-2">
          <div className={cn("grid gap-12", isContact && "xl:grid-cols-[minmax(0,1fr)_20rem]")}>
            <div className="max-w-2xl">
              <div className="space-y-8">
                {page.sections.map((s) => (
                  <section key={s.title}>
                    <h2 className="text-heading">{s.title}</h2>
                    <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">{s.body}</p>
                  </section>
                ))}
              </div>
              {isContact && (
                <section aria-labelledby="form-h" className="mt-12 border-t border-line pt-10">
                  <h2 id="form-h" className="text-title">
                    Escríbenos
                  </h2>
                  <p className="mt-2 mb-6 text-[15px] text-ink-soft">Cuéntanos tu consulta y te responderemos en horario hábil.</p>
                  <ContactForm />
                </section>
              )}
            </div>
            {isContact && (
              <aside className="xl:sticky xl:top-24 xl:self-start">
                <ContactCard business={business} showFormLink={false} />
              </aside>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
