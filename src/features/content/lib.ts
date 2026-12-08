/** Consultas de contenido editorial (artículos, paletas, guías y ayuda). */
import type { Article, ArticleKind, Db } from "@/domain";
import { normalize } from "@/lib/text";

export const ARTICLE_KIND_LABELS: Record<ArticleKind, string> = { articulo: "Artículo", paleta: "Paleta", guia: "Guía" };

export const articlesOf = (db: Db, kinds: ArticleKind[]) =>
  db.content.articles.filter((a) => a.active && kinds.includes(a.kind)).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

export const articleBySlug = (db: Db, slug: string) => db.content.articles.find((a) => a.slug === slug && a.active);

/** Ruta canónica de un artículo según su tipo. */
export const articleHref = (a: Pick<Article, "kind" | "slug">) => (a.kind === "guia" ? `/guias/${a.slug}` : `/inspiracion/${a.slug}`);

export function articleTags(articles: Article[]) {
  const counts = new Map<string, number>();
  for (const a of articles) for (const t of a.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es")).map(([tag, count]) => ({ tag, count }));
}

/** Preguntas frecuentes agrupadas por tema, filtradas por texto. */
export function faqGroups(db: Db, query: string) {
  const terms = normalize(query).split(" ").filter(Boolean);
  const faqs = [...db.content.faqs].sort((a, b) => a.order - b.order).filter((f) => {
    if (!terms.length) return true;
    const hay = normalize(`${f.topic} ${f.question} ${f.answer}`);
    return terms.every((t) => hay.includes(t));
  });
  const groups: Array<{ topic: string; items: typeof faqs }> = [];
  for (const f of faqs) {
    const g = groups.find((x) => x.topic === f.topic);
    if (g) g.items.push(f);
    else groups.push({ topic: f.topic, items: [f] });
  }
  return { groups, total: faqs.length };
}
