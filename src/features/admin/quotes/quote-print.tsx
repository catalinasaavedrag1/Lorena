"use client";

import type { Quote, QuoteVersion } from "@/domain";
import { useDb } from "@/hooks/use-store";
import { formatCLP, formatDate } from "@/lib/format";
import { latestSentVersion, latestVersion } from "@/services/quotes";
import { PrintOnly } from "./fields";
import { altTotals } from "./quote-utils";
import { LinesTable } from "./version-history";

/** Documento imprimible del presupuesto (solo visible al imprimir). */
export function QuotePrint({ quote }: { quote: Quote }) {
  const db = useDb();
  const approval = quote.approval;
  const version: QuoteVersion | undefined = approval?.snapshot.version ?? latestSentVersion(quote) ?? latestVersion(quote);
  const alternatives = approval ? [approval.snapshot.alternative] : (version?.alternatives ?? []);
  const { brand, business } = db.settings;
  return (
    <PrintOnly label={`Presupuesto ${quote.number} para imprimir`}>
      <header className="flex items-start justify-between border-b border-ink/30 pb-3">
        <div>
          <p className="font-serif text-xl">{brand.name}</p>
          <p>{business.address} · {business.city}</p>
          <p>
            {business.phone} · {business.email}
          </p>
        </div>
        <div className="text-right">
          <p className="font-serif text-lg">Presupuesto {quote.number}</p>
          {version && (
            <p>
              Versión {version.number} · emitido {formatDate(version.sentAt ?? version.createdAt)}
            </p>
          )}
          {version && <p>Válido hasta {formatDate(version.validUntil)}</p>}
          {approval && <p>Aprobado el {formatDate(approval.approvedAt)}</p>}
        </div>
      </header>
      <section className="mt-3">
        <p>
          <strong>Cliente:</strong> {quote.request.contact.name} · {quote.request.contact.email} · {quote.request.contact.phone}
        </p>
        <p>
          <strong>Ubicación:</strong> {[quote.request.contact.address, quote.request.contact.comuna, quote.request.contact.region].filter(Boolean).join(", ")}
        </p>
        <p className="mt-2">
          <strong>Trabajos:</strong> {quote.request.items.map((i) => `${i.title}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`).join("; ")}
        </p>
      </section>
      {version ? (
        <>
          {alternatives.map((a) => {
            const t = altTotals(db, version, a);
            return (
              <section key={a.id} className="mt-4 break-inside-avoid">
                <p className="font-medium">
                  {approval ? "Alternativa aprobada" : "Alternativa"} {a.label}: {a.title}
                </p>
                {a.description && <p>{a.description}</p>}
                <LinesTable lines={a.lines} className="mt-1" />
                <p className="mt-1 text-right">
                  Neto {formatCLP(t.net)}
                  {t.discount ? ` · Descuento ${a.discountPct} % −${formatCLP(t.discount)}` : ""} · IVA {formatCLP(t.tax)} · <strong>Total {formatCLP(t.total)}</strong> · Abono {formatCLP(t.deposit)} · Saldo {formatCLP(t.balance)}
                </p>
              </section>
            );
          })}
          <section className="mt-4 border-t border-ink/30 pt-2">
            <p>
              <strong>Plazo:</strong> {version.leadTime.min} a {version.leadTime.max} días hábiles desde el registro del abono.
            </p>
            {version.notes && (
              <p>
                <strong>Notas:</strong> {version.notes}
              </p>
            )}
            <p>
              <strong>Condiciones:</strong> {version.terms}
            </p>
            <p className="mt-3 italic">Documento generado por una plataforma de demostración. Valores referenciales, sin validez tributaria.</p>
          </section>
        </>
      ) : (
        <p className="mt-4">Aún no hay versiones de presupuesto.</p>
      )}
    </PrintOnly>
  );
}
