"use client";

import Link from "next/link";
import { ArrowRight, Clock, Ruler } from "lucide-react";
import { use } from "react";
import type { Article, Fabric, Product } from "@/domain";
import { buttonClass } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/ui/misc";
import { FabricCard } from "@/features/catalog/fabric-card";
import { ProductCard } from "@/features/catalog/product-card";
import { FabricQuickActions } from "@/features/fabrics/fabric-quick-actions";
import { useQuery } from "@/hooks/use-store";
import { formatDate } from "@/lib/format";
import { configuratorPath, productById } from "@/services/catalog";
import { fabricById } from "@/services/fabrics";
import { ArticleBody, ArticleCover } from "./article-blocks";
import { ArticleCard } from "./article-card";
import { MissingState } from "./missing-state";
import { ARTICLE_KIND_LABELS, articleBySlug, articleHref, articlesOf } from "./lib";

type Section = "inspiracion" | "guias";

const SECTION = {
  inspiracion: { label: "Inspiración", href: "/inspiracion" },
  guias: { label: "Guías para medir", href: "/guias" },
} as const;

/** Página de artículo, paleta o guía (mismo renderizador de bloques). */
export function ArticleView({ params, section }: { params: Promise<{ slug: string }>; section: Section }) {
  const { slug } = use(params);
  const article = useQuery((db) => articleBySlug(db, decodeURIComponent(slug)), [slug]);
  const belongs = article && (section === "guias" ? article.kind === "guia" : article.kind !== "guia");
  if (!article || !belongs)
    return (
      <MissingState
        title={section === "guias" ? "No encontramos esta guía" : "No encontramos este artículo"}
        description={article ? "Este contenido está publicado en otra sección." : "Puede que el enlace esté incompleto o que el contenido ya no esté publicado."}
        links={[...(article ? [{ href: articleHref(article), label: `Ir a «${article.title}»` }] : []), { href: SECTION[section].href, label: `Ver ${SECTION[section].label.toLowerCase()}` }, { href: "/ayuda", label: "Centro de ayuda" }]}
      />
    );
  return <ArticleDetail key={article.id} article={article} section={section} />;
}

function ArticleDetail({ article: a, section }: { article: Article; section: Section }) {
  const data = useQuery(
    (db) => {
      const cfg = a.configuratorId ? db.configurators.find((c) => c.id === a.configuratorId && c.active) : undefined;
      return {
        products: a.relatedProductIds.map((id) => productById(db, id)).filter((p): p is Product => !!p && p.active),
        fabrics: a.relatedFabricIds.map((id) => fabricById(db, id)).filter((f): f is Fabric => !!f && f.active),
        configurator: cfg ? { name: cfg.name, tagline: cfg.tagline, href: configuratorPath(db, cfg.id) } : undefined,
        more: articlesOf(db, section === "guias" ? ["guia"] : ["articulo", "paleta"])
          .filter((x) => x.id !== a.id)
          .slice(0, 3),
      };
    },
    [a, section],
  );
  const isGuide = a.kind === "guia";

  return (
    <div className="pb-20">
      <div className="container-page">
        <Breadcrumbs className="pt-6" items={[{ label: "Inicio", href: "/" }, { label: SECTION[section].label, href: SECTION[section].href }, { label: a.title }]} />
      </div>
      <article>
        <header className="container-page mt-8 max-w-3xl text-center">
          <p className="eyebrow">{ARTICLE_KIND_LABELS[a.kind]}</p>
          <h1 className="text-title mt-3">{a.title}</h1>
          <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-ink-soft">{a.excerpt}</p>
          <p className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden /> {a.readingMinutes} min de lectura
            </span>
            <span aria-hidden>·</span>
            <time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time>
            {a.tags.length > 0 && (
              <>
                <span aria-hidden>·</span>
                <span>{a.tags.map((t) => `#${t}`).join(" ")}</span>
              </>
            )}
          </p>
        </header>
        {!isGuide && (
          <div className="container-page mt-10 max-w-5xl">
            <ArticleCover article={a} />
          </div>
        )}
        <div className="container-page mt-10 max-w-2xl">
          <ArticleBody blocks={a.body} />

          {data.configurator && (
            <aside className="mt-12 flex flex-col gap-4 rounded-md bg-olive-deep p-6 text-white sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-white/70 uppercase">{isGuide ? "¿Ya tienes tus medidas?" : "Llévalo a tu casa"}</p>
                <p className="mt-1 font-serif text-xl">{data.configurator.name}</p>
                <p className="mt-0.5 text-sm text-white/80">{data.configurator.tagline}</p>
              </div>
              <Link href={data.configurator.href} className={buttonClass("secondary", "md", "border-transparent")}>
                {a.configuratorId === "tapiceria" ? "Cotizar" : "Configurar"} <ArrowRight aria-hidden />
              </Link>
            </aside>
          )}
          {isGuide && (
            <aside className="mt-4 flex flex-col gap-3 rounded-md border border-line p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-3 text-sm text-ink-soft">
                <Ruler className="mt-0.5 size-4 shrink-0 text-olive-deep" aria-hidden />
                Guarda estas medidas en tu cuenta para reutilizarlas en cualquier configurador.
              </p>
              <Link href="/mi-cuenta/medidas" className={buttonClass("secondary", "sm")}>
                Mis medidas
              </Link>
            </aside>
          )}
        </div>
      </article>

      {data.products.length > 0 && (
        <section aria-labelledby="rel-p" className="container-page mt-20">
          <h2 id="rel-p" className="text-title">
            {isGuide ? "Para confeccionar a medida" : "Productos del artículo"}
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {data.products.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} sizes="sm" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.fabrics.length > 0 && (
        <section aria-labelledby="rel-f" className="container-page mt-16">
          <h2 id="rel-f" className="text-title">
            Telas recomendadas
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {data.fabrics.map((f) => (
              <li key={f.id} className="flex">
                <FabricCard fabric={f} className="w-full" action={<FabricQuickActions fabric={f} />} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.more.length > 0 && (
        <section aria-labelledby="more-h" className="container-page mt-20 border-t border-line pt-10">
          <h2 id="more-h" className="text-heading">
            {isGuide ? "Otras guías" : "Sigue leyendo"}
          </h2>
          <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {data.more.map((x) => (
              <li key={x.id}>
                <ArticleCard article={x} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
