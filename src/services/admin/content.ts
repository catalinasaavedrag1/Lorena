/**
 * Contenido editorial desde administración: bloques de inicio, anuncios,
 * navegación, artículos y guías, preguntas frecuentes, páginas de ayuda y
 * galería antes/después. Se refleja de inmediato en la tienda.
 */
import type { Article, BeforeAfterProject, ContentBlock, ContentState, FaqEntry, HelpPage, NavItem } from "@/domain";
import { simulateLatency } from "@/lib/delay";
import { uid } from "@/lib/ids";
import { getDb, updateDb } from "@/store/db-store";
import type { MutationResult } from "./catalog";

const fail = <T>(error: string): MutationResult<T> => ({ ok: false, error });

function patchContent(recipe: (c: ContentState) => Partial<ContentState>) {
  updateDb((db) => ({ content: { ...db.content, ...recipe(db.content) } }));
}

/** Reasigna `order` según la posición en el arreglo. */
const renumber = <T extends { order: number }>(list: T[]) => list.map((x, i) => ({ ...x, order: i }));

/** Verifica que un enlace interno empiece con "/" (no se permiten URLs externas). */
export const isInternalHref = (href: string | undefined) => !href || /^\/(?!\/)/.test(href);

// ——— Bloques de inicio

export async function saveBlock(block: Omit<ContentBlock, "id"> & { id?: string }): Promise<MutationResult<ContentBlock>> {
  await simulateLatency("fast");
  if (!block.title.trim()) return fail("El título es obligatorio.");
  if (!isInternalHref(block.ctaHref) || !isInternalHref(block.cta2Href)) return fail("Los enlaces deben ser rutas internas que empiecen con \"/\".");
  if ((block.ctaLabel && !block.ctaHref) || (block.ctaHref && !block.ctaLabel)) return fail("El botón principal necesita texto y enlace.");
  const next = { ...block, id: block.id ?? uid("blk") } as ContentBlock;
  patchContent((c) => ({ blocks: c.blocks.some((b) => b.id === next.id) ? c.blocks.map((b) => (b.id === next.id ? next : b)) : renumber([...c.blocks, { ...next, order: c.blocks.length }]) }));
  return { ok: true, value: next };
}

export function setBlocks(blocks: ContentBlock[]) {
  patchContent(() => ({ blocks: renumber(blocks) }));
}

export function deleteBlock(id: string) {
  patchContent((c) => ({ blocks: renumber(c.blocks.filter((b) => b.id !== id)) }));
}

// ——— Anuncios (barra superior de la tienda)

export function setAnnouncements(list: string[]) {
  updateDb((db) => ({ settings: { ...db.settings, announcements: list.map((a) => a.trim()).filter(Boolean) } }));
}

// ——— Navegación

export function setNavigation(items: NavItem[]): MutationResult<true> {
  if (items.some((i) => !i.label.trim())) return fail("Todos los elementos del menú deben tener etiqueta.");
  patchContent(() => ({ navigation: renumber(items.map((i) => ({ ...i, label: i.label.trim() }))) }));
  return { ok: true, value: true };
}

// ——— Artículos y guías

/** Crea o actualiza un artículo/guía (upsert por id). Recalcula el tiempo de lectura. */
export async function saveArticle(article: Article): Promise<MutationResult<Article>> {
  await simulateLatency("fast");
  if (!article.title.trim()) return fail("El título es obligatorio.");
  if (!article.excerpt.trim()) return fail("El extracto es obligatorio.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) return fail("El slug sólo admite minúsculas, números y guiones.");
  if (getDb().content.articles.some((a) => a.slug === article.slug && a.id !== article.id)) return fail(`Ya existe un artículo con el slug "${article.slug}".`);
  const words = article.body.map((b) => ("text" in b ? b.text : "items" in b ? b.items.join(" ") : "caption" in b ? b.caption : "")).join(" ").split(/\s+/).filter(Boolean).length;
  const next: Article = { ...article, readingMinutes: Math.max(1, Math.round(words / 200)) };
  patchContent((c) => ({ articles: c.articles.some((a) => a.id === next.id) ? c.articles.map((a) => (a.id === next.id ? next : a)) : [next, ...c.articles] }));
  return { ok: true, value: next };
}

export function deleteArticle(id: string) {
  patchContent((c) => ({ articles: c.articles.filter((a) => a.id !== id) }));
}

export function setArticleActive(id: string, active: boolean) {
  patchContent((c) => ({ articles: c.articles.map((a) => (a.id === id ? { ...a, active } : a)) }));
}

// ——— Preguntas frecuentes

export function saveFaq(faq: Omit<FaqEntry, "id" | "order"> & { id?: string }): MutationResult<FaqEntry> {
  if (!faq.question.trim() || !faq.answer.trim()) return fail("La pregunta y la respuesta son obligatorias.");
  if (!faq.topic.trim()) return fail("El tema es obligatorio.");
  let saved: FaqEntry | undefined;
  patchContent((c) => {
    const existing = faq.id ? c.faqs.find((f) => f.id === faq.id) : undefined;
    saved = { ...faq, id: existing?.id ?? uid("faq"), order: existing?.order ?? c.faqs.length } as FaqEntry;
    return { faqs: existing ? c.faqs.map((f) => (f.id === existing.id ? saved! : f)) : [...c.faqs, saved] };
  });
  return { ok: true, value: saved! };
}

export function deleteFaq(id: string) {
  patchContent((c) => ({ faqs: renumber(c.faqs.filter((f) => f.id !== id)) }));
}

export function setFaqs(faqs: FaqEntry[]) {
  patchContent(() => ({ faqs: renumber(faqs) }));
}

// ——— Páginas de ayuda

export async function saveHelpPage(page: HelpPage): Promise<MutationResult<HelpPage>> {
  await simulateLatency("fast");
  if (!page.title.trim()) return fail("El título es obligatorio.");
  if (page.sections.some((s) => !s.title.trim() || !s.body.trim())) return fail("Cada sección necesita título y texto.");
  patchContent((c) => ({ helpPages: c.helpPages.map((p) => (p.id === page.id ? page : p)) }));
  return { ok: true, value: page };
}

// ——— Galería antes / después

export async function saveGalleryItem(item: Omit<BeforeAfterProject, "id"> & { id?: string }): Promise<MutationResult<BeforeAfterProject>> {
  await simulateLatency("fast");
  if (!item.title.trim()) return fail("El título es obligatorio.");
  if (!(item.durationDays > 0)) return fail("La duración debe ser mayor que cero.");
  const next = { ...item, id: item.id ?? uid("gal") } as BeforeAfterProject;
  if (!next.fabricId) delete next.fabricId;
  patchContent((c) => ({ gallery: c.gallery.some((g) => g.id === next.id) ? c.gallery.map((g) => (g.id === next.id ? next : g)) : [...c.gallery, next] }));
  return { ok: true, value: next };
}

export function deleteGalleryItem(id: string) {
  patchContent((c) => ({ gallery: c.gallery.filter((g) => g.id !== id) }));
}
