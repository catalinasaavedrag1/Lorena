/** Utilidades puras del editor de presupuestos (validación, comparación, montos). */
import type { Db, Quote, QuoteAlternative, QuoteLine, QuoteVersion } from "@/domain";
import { computeQuoteTotals } from "@/services/pricing/totals";
import { latestVersion } from "@/services/quotes";

export const LINE_KIND_LABELS: Record<QuoteLine["kind"], string> = {
  fabric: "Tela",
  material: "Material",
  labor: "Mano de obra",
  accessory: "Accesorio",
  transport: "Transporte",
  installation: "Instalación",
  service: "Servicio",
  other: "Otro",
};

export const LINE_UNITS: QuoteLine["unit"][] = ["m", "un", "m²", "hr", "servicio", "gl"];
export const UNIT_LABELS: Record<QuoteLine["unit"], string> = { m: "metros (m)", un: "unidades (un)", "m²": "m²", hr: "horas", servicio: "servicio", gl: "global (gl)" };

export const ALT_LABELS = ["A", "B", "C", "D", "E"];

export const altTotals = (db: Db, version: Pick<QuoteVersion, "depositPct">, alt: Pick<QuoteAlternative, "lines" | "discountPct">) => computeQuoteTotals(alt, version.depositPct, db.settings.taxRate);

/** Total de referencia de una cotización: aprobada → snapshot; si no, alternativa recomendada de la última versión; si no, estimación. */
export function quoteAmount(db: Db, quote: Quote): { amount: number; source: "aprobado" | "presupuesto" | "estimacion" | "ninguno" } {
  if (quote.approval) return { amount: quote.approval.snapshot.totals.total, source: "aprobado" };
  const v = latestVersion(quote);
  if (v && v.alternatives.length) {
    const alt = v.alternatives.find((a) => a.recommended) ?? v.alternatives[0]!;
    return { amount: altTotals(db, v, alt).total, source: "presupuesto" };
  }
  const estimate = quote.request.items.reduce((s, i) => s + (i.estimate?.total ?? 0), 0);
  return estimate > 0 ? { amount: estimate, source: "estimacion" } : { amount: 0, source: "ninguno" };
}

export interface VersionIssue {
  path: string;
  message: string;
}

/** Validación antes de enviar al cliente. */
export function validateVersion(version: QuoteVersion, todayIso: string | null): VersionIssue[] {
  const issues: VersionIssue[] = [];
  if (!version.alternatives.length) issues.push({ path: "alternatives", message: "Agrega al menos una alternativa." });
  if (todayIso && version.validUntil.slice(0, 10) < todayIso) issues.push({ path: "validUntil", message: "La validez debe ser una fecha futura." });
  if (version.leadTime.min <= 0 || version.leadTime.max < version.leadTime.min) issues.push({ path: "leadTime", message: "Revisa el plazo: el máximo debe ser mayor o igual al mínimo." });
  if (version.depositPct < 0 || version.depositPct > 1) issues.push({ path: "depositPct", message: "El abono debe estar entre 0 % y 100 %." });
  for (const alt of version.alternatives) {
    if (!alt.title.trim()) issues.push({ path: `alt.${alt.id}.title`, message: `La alternativa ${alt.label} necesita un título.` });
    if (!alt.lines.length) issues.push({ path: `alt.${alt.id}.lines`, message: `La alternativa ${alt.label} no tiene líneas.` });
    if (alt.discountPct < 0 || alt.discountPct > 60) issues.push({ path: `alt.${alt.id}.discount`, message: `El descuento de la alternativa ${alt.label} debe estar entre 0 % y 60 %.` });
    alt.lines.forEach((l, i) => {
      if (!l.description.trim()) issues.push({ path: `line.${l.id}.description`, message: `Alternativa ${alt.label}, línea ${i + 1}: falta la descripción.` });
      if (!(l.quantity > 0)) issues.push({ path: `line.${l.id}.quantity`, message: `Alternativa ${alt.label}, línea ${i + 1}: la cantidad debe ser mayor que 0.` });
      if (!(l.unitPrice >= 0)) issues.push({ path: `line.${l.id}.unitPrice`, message: `Alternativa ${alt.label}, línea ${i + 1}: precio no válido.` });
    });
    if (alt.lines.length && computeQuoteTotals(alt, version.depositPct, 0).net <= 0) issues.push({ path: `alt.${alt.id}.total`, message: `La alternativa ${alt.label} tiene total $0.` });
  }
  return issues;
}

export type LineChange = { kind: "added" | "removed" | "changed"; description: string; before?: QuoteLine; after?: QuoteLine };

export interface AlternativeDiff {
  label: string;
  before?: QuoteAlternative;
  after?: QuoteAlternative;
  totalBefore?: number;
  totalAfter?: number;
  changes: LineChange[];
}

const lineKey = (l: QuoteLine) => `${l.kind}|${l.description.trim().toLowerCase()}`;

/** Comparación entre dos versiones, alternativa por alternativa (por etiqueta). */
export function diffVersions(db: Db, a: QuoteVersion, b: QuoteVersion): { alternatives: AlternativeDiff[]; fields: Array<{ label: string; before: string; after: string }> } {
  const labels = [...new Set([...a.alternatives.map((x) => x.label), ...b.alternatives.map((x) => x.label)])].sort();
  const alternatives = labels.map((label) => {
    const before = a.alternatives.find((x) => x.label === label);
    const after = b.alternatives.find((x) => x.label === label);
    const changes: LineChange[] = [];
    const beforeLines = new Map((before?.lines ?? []).map((l) => [lineKey(l), l]));
    const afterLines = new Map((after?.lines ?? []).map((l) => [lineKey(l), l]));
    for (const [key, l] of afterLines) {
      const prev = beforeLines.get(key);
      if (!prev) changes.push({ kind: "added", description: l.description, after: l });
      else if (prev.quantity !== l.quantity || prev.unitPrice !== l.unitPrice || prev.unit !== l.unit) changes.push({ kind: "changed", description: l.description, before: prev, after: l });
    }
    for (const [key, l] of beforeLines) if (!afterLines.has(key)) changes.push({ kind: "removed", description: l.description, before: l });
    return {
      label,
      before,
      after,
      totalBefore: before ? altTotals(db, a, before).total : undefined,
      totalAfter: after ? altTotals(db, b, after).total : undefined,
      changes,
    };
  });
  const pct = (n: number) => `${Math.round(n * 100)} %`;
  const fields = [
    { label: "Plazo", before: `${a.leadTime.min}–${a.leadTime.max} días`, after: `${b.leadTime.min}–${b.leadTime.max} días` },
    { label: "Abono", before: pct(a.depositPct), after: pct(b.depositPct) },
    { label: "Validez", before: a.validUntil.slice(0, 10), after: b.validUntil.slice(0, 10) },
    { label: "Notas", before: a.notes || "—", after: b.notes || "—" },
    { label: "Condiciones", before: a.terms || "—", after: b.terms || "—" },
  ].filter((f) => f.before !== f.after);
  return { alternatives, fields };
}

/** Siguiente etiqueta libre para una alternativa. */
export const nextAltLabel = (alts: QuoteAlternative[]) => ALT_LABELS.find((l) => !alts.some((a) => a.label === l)) ?? String(alts.length + 1);
