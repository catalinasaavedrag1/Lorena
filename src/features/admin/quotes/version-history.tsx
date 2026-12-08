"use client";

import { GitCompareArrows } from "lucide-react";
import { useState } from "react";
import type { Quote, QuoteVersion } from "@/domain";
import { Badge, EmptyState, Notice } from "@/components/ui/feedback";
import { Label, Select } from "@/components/ui/field";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, formatNumber } from "@/lib/format";
import { lineNet } from "@/services/pricing/totals";
import { staffName } from "../production/staff";
import { SectionTitle } from "./fields";
import { altTotals, diffVersions, UNIT_LABELS } from "./quote-utils";

/** Historial de versiones con detalle y comparación entre dos versiones. */
export function VersionHistory({ quote }: { quote: Quote }) {
  const db = useDb();
  const versions = [...quote.versions].sort((a, b) => b.number - a.number);
  const [openId, setOpenId] = useState<string | null>(null);
  const [fromId, setFromId] = useState(versions[1]?.id ?? "");
  const [toId, setToId] = useState(versions[0]?.id ?? "");

  if (!versions.length) return <EmptyState title="Sin versiones" description="Cuando prepares el presupuesto, cada versión quedará registrada aquí." />;

  const from = versions.find((v) => v.id === fromId);
  const to = versions.find((v) => v.id === toId);

  return (
    <div className="space-y-8">
      <section aria-labelledby="hist-list">
        <SectionTitle id="hist-list">Versiones</SectionTitle>
        <ul className="divide-y divide-line border-y border-line">
          {versions.map((v) => {
            const approved = quote.approval?.versionId === v.id;
            const open = openId === v.id;
            return (
              <li key={v.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      Versión {v.number}
                      {v.sentAt ? <Badge tone="accent">Enviada {formatDate(v.sentAt)}</Badge> : <Badge tone="warning">Borrador</Badge>}
                      {approved && <Badge tone="success">Aprobada</Badge>}
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-soft">
                      Creada {formatDate(v.createdAt)} por {staffName(db, v.createdBy)} · válida hasta {formatDate(v.validUntil)} · {v.alternatives.length} {v.alternatives.length === 1 ? "alternativa" : "alternativas"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm tabular-nums">
                    {v.alternatives.map((a) => (
                      <span key={a.id} className={cn(approved && quote.approval?.alternativeId === a.id && "font-medium text-success")}>
                        {a.label}: {formatCLP(altTotals(db, v, a).total)}
                      </span>
                    ))}
                    <button type="button" className="cursor-pointer text-[13px] text-olive-deep underline underline-offset-4" aria-expanded={open} onClick={() => setOpenId(open ? null : v.id)}>
                      {open ? "Ocultar detalle" : "Ver detalle"}
                    </button>
                  </div>
                </div>
                {open && <VersionDetail version={v} highlightAltId={approved ? quote.approval?.alternativeId : undefined} />}
              </li>
            );
          })}
        </ul>
      </section>

      {versions.length > 1 && (
        <section aria-labelledby="hist-compare">
          <SectionTitle id="hist-compare">
            <span className="inline-flex items-center gap-2">
              <GitCompareArrows className="size-4" aria-hidden /> Comparar versiones
            </span>
          </SectionTitle>
          <div className="grid max-w-lg gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="cmp-from">Desde</Label>
              <Select id="cmp-from" value={fromId} onChange={(e) => setFromId(e.target.value)}>
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    Versión {v.number}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="cmp-to">Hasta</Label>
              <Select id="cmp-to" value={toId} onChange={(e) => setToId(e.target.value)}>
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    Versión {v.number}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          {from && to && from.id !== to.id ? <VersionDiff from={from} to={to} /> : <p className="mt-3 text-sm text-ink-soft">Elige dos versiones distintas.</p>}
        </section>
      )}
    </div>
  );
}

export function VersionDetail({ version, highlightAltId }: { version: QuoteVersion; highlightAltId?: string }) {
  const db = useDb();
  return (
    <div className="mt-3 space-y-4 rounded-md bg-linen/50 p-4">
      {version.alternatives.map((a) => {
        const t = altTotals(db, version, a);
        return (
          <div key={a.id} className={cn(highlightAltId === a.id && "rounded-sm ring-1 ring-success ring-offset-4 ring-offset-linen")}>
            <p className="text-sm font-medium">
              Alternativa {a.label} · {a.title}
              {a.recommended && <span className="ml-2 text-[12px] font-normal text-terracotta-deep">Recomendada</span>}
            </p>
            {a.description && <p className="text-[13px] text-ink-soft">{a.description}</p>}
            <LinesTable lines={a.lines} />
            <p className="mt-1 text-right text-[13px] tabular-nums text-ink-soft">
              Neto {formatCLP(t.net)}
              {t.discount ? ` · descuento ${a.discountPct} % (−${formatCLP(t.discount)})` : ""} · IVA {formatCLP(t.tax)} · <span className="font-medium text-ink">Total {formatCLP(t.total)}</span> · abono {formatCLP(t.deposit)}
            </p>
          </div>
        );
      })}
      <p className="text-[13px] text-ink-soft">
        Plazo {version.leadTime.min}–{version.leadTime.max} días hábiles · abono {Math.round(version.depositPct * 100)} %{version.notes ? ` · ${version.notes}` : ""}
      </p>
    </div>
  );
}

export function LinesTable({ lines, className }: { lines: QuoteVersion["alternatives"][number]["lines"]; className?: string }) {
  return (
    <div className={cn("mt-2 overflow-x-auto", className)}>
      <table className="w-full min-w-[32rem] text-[13px]">
        <thead className="text-left text-ink-soft">
          <tr className="border-b border-line">
            <th className="py-1.5 pr-3 font-medium">Descripción</th>
            <th className="py-1.5 pr-3 text-right font-medium">Cantidad</th>
            <th className="py-1.5 pr-3 text-right font-medium">P. unitario neto</th>
            <th className="py-1.5 text-right font-medium">Total neto</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {lines.map((l) => (
            <tr key={l.id} className="border-b border-line/70 last:border-0">
              <td className="py-1.5 pr-3">{l.description || "—"}</td>
              <td className="py-1.5 pr-3 text-right whitespace-nowrap">
                {formatNumber(l.quantity, 2)} {UNIT_LABELS[l.unit].split(" ")[0]}
              </td>
              <td className="py-1.5 pr-3 text-right">{formatCLP(l.unitPrice)}</td>
              <td className="py-1.5 text-right">{formatCLP(lineNet(l))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VersionDiff({ from, to }: { from: QuoteVersion; to: QuoteVersion }) {
  const db = useDb();
  const diff = diffVersions(db, from, to);
  const nothing = !diff.fields.length && diff.alternatives.every((a) => !a.changes.length && a.totalBefore === a.totalAfter);
  return (
    <div className="mt-4 space-y-4" aria-live="polite">
      {nothing && <Notice tone="info">Sin diferencias entre la versión {from.number} y la {to.number}.</Notice>}
      {diff.fields.length > 0 && (
        <table className="w-full text-[13px]">
          <caption className="sr-only">Cambios en condiciones generales</caption>
          <thead className="text-left text-ink-soft">
            <tr className="border-b border-line">
              <th className="py-1.5 pr-3 font-medium">Condición</th>
              <th className="py-1.5 pr-3 font-medium">v{from.number}</th>
              <th className="py-1.5 font-medium">v{to.number}</th>
            </tr>
          </thead>
          <tbody>
            {diff.fields.map((f) => (
              <tr key={f.label} className="border-b border-line/70 align-top">
                <td className="py-1.5 pr-3 text-ink-soft">{f.label}</td>
                <td className="py-1.5 pr-3 line-through decoration-ink-faint">{f.before}</td>
                <td className="py-1.5">{f.after}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {diff.alternatives.map((a) => {
        const delta = (a.totalAfter ?? 0) - (a.totalBefore ?? 0);
        return (
          <div key={a.label} className="border-t border-line pt-3">
            <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">
                Alternativa {a.label}
                {!a.before && <Badge tone="success" className="ml-2">Nueva</Badge>}
                {!a.after && <Badge tone="danger" className="ml-2">Eliminada</Badge>}
              </span>
              <span className="tabular-nums text-ink-soft">
                {a.totalBefore != null ? formatCLP(a.totalBefore) : "—"} → {a.totalAfter != null ? formatCLP(a.totalAfter) : "—"}
                {a.before && a.after && delta !== 0 && (
                  <span className={cn("ml-2 font-medium", delta > 0 ? "text-warning" : "text-success")}>
                    ({delta > 0 ? "+" : "−"}
                    {formatCLP(Math.abs(delta))})
                  </span>
                )}
              </span>
            </p>
            {a.changes.length > 0 && (
              <ul className="mt-2 space-y-1 text-[13px]">
                {a.changes.map((c, i) => (
                  <li key={i} className="flex gap-2">
                    <span className={cn("w-20 shrink-0 font-medium", c.kind === "added" ? "text-success" : c.kind === "removed" ? "text-danger" : "text-warning")}>
                      {c.kind === "added" ? "Agregada" : c.kind === "removed" ? "Quitada" : "Modificada"}
                    </span>
                    <span className="min-w-0">
                      {c.description || "(sin descripción)"}
                      {c.kind === "changed" && c.before && c.after && (
                        <span className="text-ink-soft">
                          {" "}
                          · {formatNumber(c.before.quantity, 2)} × {formatCLP(c.before.unitPrice)} → {formatNumber(c.after.quantity, 2)} × {formatCLP(c.after.unitPrice)}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
