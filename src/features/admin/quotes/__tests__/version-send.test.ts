/**
 * Editar y enviar una versión de presupuesto con alternativas desde el panel:
 * cambia el estado, queda visible para el cliente y los totales cuadran.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import type { QuoteVersion } from "@/domain";
import { getDb, replaceDb } from "@/store/db-store";
import { addQuoteComment, draftVersion, effectiveStatus, latestSentVersion, publicEvents, quoteById, saveQuoteVersion, sendQuoteVersion } from "@/services/quotes";
import { computeQuoteTotals } from "@/services/pricing/totals";
import { altTotals, diffVersions, nextAltLabel, validateVersion } from "../quote-utils";

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`;

function withAlternatives(v: QuoteVersion): QuoteVersion {
  const base = { kind: "labor" as const, unit: "servicio" as const };
  return {
    ...v,
    depositPct: 0.5,
    notes: "Incluye retiro y entrega en Santiago.",
    alternatives: [
      { id: uid("alt"), label: "A", title: "Tela nacional", discountPct: 0, recommended: true, lines: [{ id: uid("ql"), kind: "fabric", unit: "m", description: "Tela lino lavado", quantity: 8, unitPrice: 15000 }, { id: uid("ql"), ...base, description: "Mano de obra", quantity: 1, unitPrice: 180000 }] },
      { id: uid("alt"), label: "B", title: "Tela antimanchas", discountPct: 10, lines: [{ id: uid("ql"), kind: "fabric", unit: "m", description: "Tela antimanchas", quantity: 8, unitPrice: 22000 }, { id: uid("ql"), ...base, description: "Mano de obra", quantity: 1, unitPrice: 180000 }] },
      { id: uid("alt"), label: "C", title: "Premium con espumas nuevas", discountPct: 5, lines: [{ id: uid("ql"), kind: "fabric", unit: "m", description: "Terciopelo", quantity: 8, unitPrice: 26000 }, { id: uid("ql"), ...base, description: "Mano de obra y espumas", quantity: 1, unitPrice: 260000 }] },
    ],
  };
}

describe("cotizaciones · versión con alternativas", () => {
  beforeEach(() => replaceDb(buildSeedDb(), { save: false }));

  it("valida, guarda y envía una versión con alternativas A/B/C", async () => {
    const quote = getDb().quotes.find((q) => q.status === "en_revision" && !q.versions.some((v) => v.sentAt))!;
    expect(quote).toBeDefined();
    const publicBefore = publicEvents(quote).length;

    // Borrador incompleto: líneas sin descripción ni precio → no se puede enviar.
    const empty = draftVersion(getDb(), quote, "stf_carolina");
    expect(validateVersion(empty, "2020-01-01").length).toBeGreaterThan(0);

    const version = withAlternatives(empty);
    expect(validateVersion(version, "2020-01-01")).toEqual([]);
    expect(nextAltLabel(version.alternatives)).toBe("D");

    saveQuoteVersion(quote.id, version);
    let q = quoteById(getDb(), quote.id)!;
    expect(q.versions.at(-1)!.sentAt).toBeUndefined();
    // El borrador no es visible para el cliente.
    expect(publicEvents(q).length).toBe(publicBefore);

    addQuoteComment(quote.id, "equipo", "Nota interna: confirmar stock de terciopelo.", false, "Carolina");
    q = quoteById(getDb(), quote.id)!;
    expect(publicEvents(q).some((e) => e.message?.includes("Nota interna"))).toBe(false);

    await sendQuoteVersion(quote.id, version.id, "Carolina");
    q = quoteById(getDb(), quote.id)!;
    expect(q.status).toBe("enviado");
    expect(effectiveStatus(q, new Date())).toBe("enviado");
    const sent = latestSentVersion(q)!;
    expect(sent.id).toBe(version.id);
    expect(sent.alternatives.map((a) => a.label)).toEqual(["A", "B", "C"]);
    expect(publicEvents(q).length).toBe(publicBefore + 1);
    expect(publicEvents(q).at(-1)!.message).toContain("3 alternativa");

    // Totales: descuento por alternativa e IVA de la configuración.
    const db = getDb();
    const b = altTotals(db, sent, sent.alternatives[1]!);
    expect(b.net).toBe(8 * 22000 + 180000);
    expect(b.discount).toBe(Math.round(b.net * 0.1));
    expect(b.total).toBe(b.net - b.discount + Math.round((b.net - b.discount) * db.settings.taxRate));
    expect(b.deposit + b.balance).toBe(b.total);
    expect(computeQuoteTotals(sent.alternatives[0]!, 0.5, db.settings.taxRate).total).toBeGreaterThan(0);
  });

  it("compara versiones: detecta líneas cambiadas entre la v1 y la v2", async () => {
    const quote = getDb().quotes.find((q) => q.status === "en_revision" && !q.versions.some((v) => v.sentAt))!;
    const v1 = withAlternatives(draftVersion(getDb(), quote));
    saveQuoteVersion(quote.id, v1);
    await sendQuoteVersion(quote.id, v1.id);
    const v2 = draftVersion(getDb(), quoteById(getDb(), quote.id)!);
    expect(v2.number).toBe(v1.number + 1);
    v2.alternatives[0]!.lines[0]!.unitPrice = 17000;
    const diff = diffVersions(getDb(), v1, v2);
    const altA = diff.alternatives.find((a) => a.label === "A")!;
    expect(altA.changes.some((c) => c.kind === "changed" && c.after?.unitPrice === 17000)).toBe(true);
    expect(altA.totalAfter).toBeGreaterThan(altA.totalBefore!);
  });
});
