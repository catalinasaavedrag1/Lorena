/**
 * Búsqueda predictiva sobre los datos locales: coincidencias parciales,
 * sinónimos, tolerancia a errores de tipeo y resultados agrupados.
 */
import type { Db } from "@/domain";
import { normalize } from "@/lib/text";
import { categoryHref, configuratorPath, displayPrice, productFacts, productVisual } from "./catalog";

/** Grupos de sinónimos del rubro (normalizados, sin tildes). */
export const SYNONYMS: string[][] = [
  ["cojin", "cojines", "almohadon", "almohadones", "cushion"],
  ["plumon", "plumones", "nordico", "duvet", "edredon"],
  ["quilt", "quilts", "cubrecama", "cubrecamas", "colcha", "colchas"],
  ["sabana", "sabanas", "ropa de cama"],
  ["funda", "fundas", "cubre", "forro"],
  ["cortina", "cortinas", "cortinaje", "panel"],
  ["visillo", "visillos", "voile", "gasa", "transparente"],
  ["blackout", "oscurecedora", "opaca"],
  ["mantel", "manteles", "manteleria"],
  ["camino", "caminos", "runner"],
  ["servilleta", "servilletas"],
  ["individual", "individuales"],
  ["sofa", "sofas", "sillon", "sillones"],
  ["sitial", "sitiales", "berger", "poltrona"],
  ["tapiceria", "tapizado", "retapizado", "retapizar", "tapizar", "tapiz"],
  ["cubretapiz", "protector"],
  ["respaldo", "respaldos", "cabecera", "cabecero"],
  ["manta", "mantas", "plaid", "frazada"],
  ["tela", "telas", "genero", "generos"],
  ["lino", "linen"],
  ["algodon", "cotton"],
  ["terciopelo", "velvet"],
  ["boucle", "bucle", "rizo"],
  ["antimanchas", "lavable", "impermeable"],
  ["mascota", "mascotas", "perro", "perros", "gato", "gatos", "pet"],
  ["exterior", "outdoor", "terraza", "jardin"],
  ["medida", "personalizado", "personalizada", "confeccion"],
  ["muestra", "muestras", "sample"],
];

const synonymIndex = new Map<string, string[]>();
for (const group of SYNONYMS) for (const word of group) synonymIndex.set(word, group);

export type SearchGroup = "productos" | "telas" | "categorias" | "servicios" | "inspiracion";
export interface SearchHit {
  id: string;
  group: SearchGroup;
  title: string;
  subtitle?: string;
  href: string;
  score: number;
  price?: string;
  visual?: { render: string; hex: string; accentHex?: string; pattern?: string; texture?: string };
}

interface Doc {
  hit: Omit<SearchHit, "score">;
  title: string;
  words: string[];
  boost: number;
}

function withinOneEdit(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    // Transposición de letras contiguas ("terciopleo" → "terciopelo").
    const diff: number[] = [];
    for (let k = 0; k < a.length && diff.length < 3; k++) if (a[k] !== b[k]) diff.push(k);
    if (diff.length === 2 && diff[1] === diff[0]! + 1 && a[diff[0]!] === b[diff[1]!] && a[diff[1]!] === b[diff[0]!]) return true;
  }
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    edits++;
    if (edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

const toWords = (text: string) => normalize(text).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 1);

const indexCache = new WeakMap<Db, Doc[]>();
function buildIndex(db: Db): Doc[] {
  const cached = indexCache.get(db);
  if (cached) return cached;
  const docs: Doc[] = [];
  const colorLabels = new Map(db.attributes.find((a) => a.id === "color")?.values.map((v) => [v.id, [v.label, ...(v.synonyms ?? [])].join(" ")]) ?? []);
  for (const p of db.products) {
    if (!p.active) continue;
    const cat = db.categories.find((c) => c.id === p.categoryId);
    const type = db.productTypes.find((t) => t.id === p.typeId);
    const facts = productFacts(db, p);
    const colors = [...new Set(p.variants.map((v) => v.colorId).filter(Boolean))].map((c) => colorLabels.get(c!) ?? "").join(" ");
    const price = displayPrice(p);
    const collections = p.collectionIds.map((id) => db.collections.find((c) => c.id === id)?.name ?? "").join(" ");
    docs.push({
      hit: {
        id: p.id,
        group: p.commerceMode === "service" ? "servicios" : "productos",
        title: p.name,
        subtitle: cat?.name,
        href: `/producto/${p.slug}`,
        price: price.amount ? `${price.prefix ? `${price.prefix} ` : ""}$${price.amount.toLocaleString("es-CL")}` : price.note,
        visual: productVisual(db, p),
      },
      title: normalize(p.name),
      words: toWords(`${p.name} ${cat?.name ?? ""} ${type?.name ?? ""} ${facts.composition} ${facts.materialName ?? ""} ${colors} ${p.sku} ${collections}`),
      boost: Math.min(1, p.salesCount / 400),
    });
  }
  for (const f of db.fabrics) {
    if (!f.active) continue;
    const v0 = f.variants[0]!;
    docs.push({
      hit: {
        id: f.id,
        group: "telas",
        title: f.name,
        subtitle: `${f.code} · ${f.composition}`,
        href: `/telas/${f.slug}`,
        price: `$${f.pricePerMeter.toLocaleString("es-CL")} / m`,
        visual: { render: "fabric-bolt", hex: v0.hex, accentHex: v0.accentHex, pattern: f.pattern, texture: f.texture },
      },
      title: normalize(f.name),
      words: toWords(
        `${f.name} ${f.code} tela ${f.composition} ${f.texture} ${f.variants.map((v) => `${v.name} ${colorLabels.get(v.colorId) ?? ""}`).join(" ")} ${f.stainResistant ? "antimanchas" : ""} ${f.petFriendly ? "mascotas" : ""} ${f.usage}`,
      ),
      boost: f.featured ? 0.5 : 0,
    });
  }
  for (const c of db.categories) {
    if (!c.active) continue;
    const parent = c.parentId ? db.categories.find((x) => x.id === c.parentId) : undefined;
    docs.push({
      hit: { id: c.id, group: "categorias", title: c.name, subtitle: parent?.name ?? "Categoría", href: categoryHref(db, c), visual: { render: c.art.render, hex: c.art.hex } },
      title: normalize(c.name),
      words: toWords(`${c.name} ${parent?.name ?? ""}`),
      boost: c.parentId ? 0.2 : 0.6,
    });
  }
  for (const s of db.configurators) {
    if (!s.active) continue;
    docs.push({
      hit: { id: s.id, group: "servicios", title: s.name, subtitle: s.tagline, href: configuratorPath(db, s.id) },
      title: normalize(s.name),
      words: toWords(`${s.name} ${s.tagline} medida confeccion personalizado`),
      boost: 0.8,
    });
  }
  for (const r of db.rooms) {
    if (!r.active) continue;
    docs.push({ hit: { id: r.id, group: "inspiracion", title: r.name, subtitle: "Ambiente", href: `/ambientes/${r.slug}` }, title: normalize(r.name), words: toWords(`${r.name} ${r.title} ${r.type} ambiente`), boost: 0.2 });
  }
  for (const c of db.collections) {
    if (!c.active) continue;
    docs.push({ hit: { id: c.id, group: "inspiracion", title: `Colección ${c.name}`, subtitle: c.tagline, href: `/colecciones/${c.slug}` }, title: normalize(c.name), words: toWords(`${c.name} coleccion ${c.tagline}`), boost: 0.3 });
  }
  for (const a of db.content.articles) {
    if (!a.active) continue;
    docs.push({
      hit: { id: a.id, group: "inspiracion", title: a.title, subtitle: a.kind === "guia" ? "Guía" : "Artículo", href: a.kind === "guia" ? `/guias/${a.slug}` : `/inspiracion/${a.slug}` },
      title: normalize(a.title),
      words: toWords(`${a.title} ${a.excerpt} ${a.tags.join(" ")}`),
      boost: 0,
    });
  }
  indexCache.set(db, docs);
  return docs;
}

/** Puntaje de un término contra un documento (0 = no coincide). */
function termScore(term: string, doc: Doc): number {
  const variants = synonymIndex.get(term) ?? [term];
  let best = 0;
  for (const v of variants) {
    const factor = v === term ? 1 : 0.8;
    for (const w of doc.words) {
      if (w === v) best = Math.max(best, 4 * factor);
      else if (w.startsWith(v)) best = Math.max(best, 3 * factor);
      else if (v.length >= 4 && w.includes(v)) best = Math.max(best, 1.5 * factor);
      else if (v === term && v.length >= 5 && withinOneEdit(v, w)) best = Math.max(best, 1.2);
    }
  }
  // Prefijo de un sinónimo ("almoh" → almohadón → cojín).
  if (best === 0 && term.length >= 3) {
    for (const [word, group] of synonymIndex) {
      if (!word.startsWith(term)) continue;
      for (const v of group) if (doc.words.some((w) => w === v || w.startsWith(v))) return 2;
    }
  }
  return best;
}

const STOP = new Set(["de", "la", "el", "los", "las", "para", "con", "en", "un", "una", "por"]);

export function search(db: Db, query: string, limitPerGroup = 6) {
  const q = normalize(query).trim();
  const empty = { query: q, total: 0, groups: [] as Array<{ group: SearchGroup; hits: SearchHit[] }>, all: [] as SearchHit[] };
  if (q.length < 2) return empty;
  const terms = q.split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t));
  if (!terms.length) return empty;
  const hits: SearchHit[] = [];
  for (const doc of buildIndex(db)) {
    let total = 0;
    let ok = true;
    for (const term of terms) {
      const s = termScore(term, doc);
      if (s === 0) {
        ok = false;
        break;
      }
      total += s;
    }
    if (!ok) continue;
    if (doc.title.startsWith(q)) total += 3;
    else if (doc.title.includes(q)) total += 1.5;
    hits.push({ ...doc.hit, score: total + doc.boost });
  }
  hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "es"));
  const order: SearchGroup[] = ["productos", "telas", "servicios", "categorias", "inspiracion"];
  const groups = order.map((group) => ({ group, hits: hits.filter((h) => h.group === group).slice(0, limitPerGroup) })).filter((g) => g.hits.length > 0);
  return { query: q, total: hits.length, groups, all: hits };
}

export const SEARCH_GROUP_LABELS: Record<SearchGroup, string> = {
  productos: "Productos",
  telas: "Telas",
  servicios: "Confección y servicios",
  categorias: "Categorías",
  inspiracion: "Inspiración",
};

/** Sugerencias para el estado vacío del buscador. */
export const POPULAR_SEARCHES = ["Cortinas blackout", "Mantel antimanchas", "Lino", "Funda de sofá", "Retapizar sitial", "Cojines terciopelo", "Telas para mascotas"];
