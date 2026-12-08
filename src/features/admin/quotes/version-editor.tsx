"use client";

import { ArrowDown, ArrowUp, Copy, FilePlus2, Plus, Save, Send, Star, Trash2, Undo2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import type { Quote, QuoteAlternative, QuoteLine, QuoteVersion } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Badge, Notice } from "@/components/ui/feedback";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, formatMeters } from "@/lib/format";
import { uid } from "@/lib/ids";
import { variantStock } from "@/services/inventory";
import { lineNet } from "@/services/pricing/totals";
import { deleteDraftVersion, draftVersion, emptyLine, latestVersion, saveQuoteVersion, sendQuoteVersion } from "@/services/quotes";
import { useTodayIso } from "../agenda/dates";
import { useActingStaff } from "../production/staff";
import { NumInput, SectionTitle } from "./fields";
import { VersionDetail } from "./version-history";
import { LINE_KIND_LABELS, LINE_UNITS, UNIT_LABELS, altTotals, nextAltLabel, validateVersion, type VersionIssue } from "./quote-utils";

const LOCKED: Quote["status"][] = ["aprobado", "cancelado"];

/** Editor de versiones del presupuesto (borrador → guardar → enviar). */
export function VersionEditor({ quote }: { quote: Quote }) {
  const db = useDb();
  const staff = useActingStaff();
  const draft = [...quote.versions].reverse().find((v) => !v.sentAt);
  const last = latestVersion(quote);

  if (LOCKED.includes(quote.status)) {
    return (
      <Notice tone="info" title={quote.status === "aprobado" ? "Presupuesto aprobado" : "Cotización cancelada"}>
        {quote.status === "aprobado"
          ? "La versión aprobada quedó guardada como copia histórica inmutable. Para cambios posteriores, registra un comentario o gestiona el pedido y las órdenes de trabajo."
          : "No se pueden crear nuevas versiones en una cotización cancelada. Cambia el estado si necesitas reabrirla."}
      </Notice>
    );
  }

  if (!draft) {
    const next = (last?.number ?? 0) + 1;
    return (
      <div className="rounded-md border border-dashed border-line-strong px-5 py-8 text-center">
        <p className="font-serif text-lg">{last ? `Última versión enviada: v${last.number}` : "Aún no hay presupuesto"}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">
          {last
            ? "Crea una nueva versión a partir de la última enviada para ajustar líneas, alternativas, validez o condiciones. El cliente seguirá viendo la versión enviada hasta que envíes la nueva."
            : "Crea la primera versión del presupuesto. Puedes preparar hasta cinco alternativas (A, B, C…) con sus propias líneas y totales."}
        </p>
        <Button
          className="mt-4"
          onClick={() => {
            saveQuoteVersion(quote.id, draftVersion(db, quote, staff.id));
            toast({ title: `Versión ${next} creada como borrador`, description: "Los cambios no son visibles para el cliente hasta que la envíes." });
          }}
        >
          <FilePlus2 aria-hidden /> Crear versión {next}
        </Button>
        {last && (
          <div className="mt-6 text-left">
            <p className="text-sm font-medium">Contenido de la versión {last.number}{last.sentAt ? " (visible para el cliente)" : ""}</p>
            <VersionDetail version={last} highlightAltId={quote.approval?.versionId === last.id ? quote.approval.alternativeId : undefined} />
          </div>
        )}
      </div>
    );
  }

  return <DraftForm key={draft.id} quote={quote} stored={draft} />;
}

function DraftForm({ quote, stored }: { quote: Quote; stored: QuoteVersion }) {
  const db = useDb();
  const staff = useActingStaff();
  const today = useTodayIso();
  const [v, setV] = useState<QuoteVersion>(() => structuredClone(stored));
  const [activeAltId, setActiveAltId] = useState(stored.alternatives[0]?.id ?? "");
  const [showIssues, setShowIssues] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dirty = useMemo(() => JSON.stringify(v) !== JSON.stringify(stored), [v, stored]);
  const issues = useMemo(() => validateVersion(v, today), [v, today]);
  const issueFor = (path: string) => (showIssues ? issues.find((i) => i.path === path)?.message : undefined);
  const activeAlt = v.alternatives.find((a) => a.id === activeAltId) ?? v.alternatives[0];

  const patchAlt = (id: string, patch: Partial<QuoteAlternative> | ((a: QuoteAlternative) => Partial<QuoteAlternative>)) =>
    setV((cur) => ({ ...cur, alternatives: cur.alternatives.map((a) => (a.id === id ? { ...a, ...(typeof patch === "function" ? patch(a) : patch) } : a)) }));

  const patchLine = (altId: string, lineId: string, patch: Partial<QuoteLine>) => patchAlt(altId, (a) => ({ lines: a.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)) }));

  const addAlternative = (copyFrom?: QuoteAlternative) => {
    if (v.alternatives.length >= 5) return;
    const label = nextAltLabel(v.alternatives);
    const alt: QuoteAlternative = copyFrom
      ? { ...structuredClone(copyFrom), id: uid("alt"), label, title: `${copyFrom.title} (copia)`, recommended: false, lines: copyFrom.lines.map((l) => ({ ...l, id: uid("ql") })) }
      : { id: uid("alt"), label, title: "", lines: [emptyLine("fabric"), emptyLine("labor")], discountPct: 0 };
    setV((cur) => ({ ...cur, alternatives: [...cur.alternatives, alt] }));
    setActiveAltId(alt.id);
  };

  const removeAlternative = (id: string) => {
    setV((cur) => {
      const alternatives = cur.alternatives.filter((a) => a.id !== id);
      if (alternatives.length && !alternatives.some((a) => a.recommended)) alternatives[0] = { ...alternatives[0]!, recommended: true };
      return { ...cur, alternatives };
    });
    setActiveAltId(v.alternatives.find((a) => a.id !== id)?.id ?? "");
  };

  const save = () => {
    saveQuoteVersion(quote.id, v);
    toast({ title: `Versión ${v.number} guardada`, description: "Borrador interno: el cliente aún no lo ve." });
  };

  const send = async () => {
    setShowIssues(true);
    if (issues.length) {
      toast.error("Revisa el presupuesto", `${issues.length} ${issues.length === 1 ? "punto pendiente" : "puntos pendientes"} antes de enviar.`);
      return;
    }
    setSending(true);
    try {
      saveQuoteVersion(quote.id, v);
      await sendQuoteVersion(quote.id, v.id, staff.name);
      toast({ title: `Presupuesto v${v.number} enviado`, description: "El cliente ya puede verlo, aprobar una alternativa o pedir cambios desde Mi cuenta." });
    } catch {
      toast.error("No se pudo enviar", "Intenta nuevamente.");
      setSending(false);
    }
  };

  const altSummary = v.alternatives.map((a) => ({ alt: a, totals: altTotals(db, v, a) }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="font-serif text-lg">Versión {v.number}</h2>
          <Badge tone="warning">Borrador</Badge>
          {dirty && (
            <span className="text-[13px] text-ink-soft" role="status">
              Cambios sin guardar
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {dirty && (
            <Button variant="ghost" size="sm" onClick={() => setV(structuredClone(stored))}>
              <Undo2 aria-hidden /> Descartar cambios
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 aria-hidden /> Eliminar borrador
          </Button>
          <Button variant="secondary" size="sm" onClick={save} disabled={!dirty}>
            <Save aria-hidden /> Guardar
          </Button>
          <Button variant="accent" size="sm" onClick={send} loading={sending}>
            <Send aria-hidden /> Enviar al cliente
          </Button>
        </div>
      </div>

      {showIssues && issues.length > 0 && (
        <Notice tone="warning" title="Antes de enviar">
          <ul className="list-disc space-y-0.5 pl-4">
            {issues.map((i: VersionIssue) => (
              <li key={i.path + i.message}>{i.message}</li>
            ))}
          </ul>
        </Notice>
      )}

      {/* Condiciones generales */}
      <section aria-labelledby="ver-general">
        <SectionTitle id="ver-general">Condiciones generales</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Válido hasta" error={issueFor("validUntil")}>
            {(p) => <Input {...p} type="date" value={v.validUntil.slice(0, 10)} onChange={(e) => e.target.value && setV({ ...v, validUntil: `${e.target.value}T23:59:59.000Z` })} />}
          </Field>
          <Field label="Plazo mínimo" help="Días hábiles" error={issueFor("leadTime")}>
            {(p) => <NumInput {...p} value={v.leadTime.min} min={0} suffix="días" onChange={(n) => setV({ ...v, leadTime: { ...v.leadTime, min: Math.round(n) } })} />}
          </Field>
          <Field label="Plazo máximo" help="Días hábiles">
            {(p) => <NumInput {...p} value={v.leadTime.max} min={0} suffix="días" onChange={(n) => setV({ ...v, leadTime: { ...v.leadTime, max: Math.round(n) } })} />}
          </Field>
          <Field label="Abono para iniciar" error={issueFor("depositPct")} help="Porcentaje del total">
            {(p) => <NumInput {...p} value={Math.round(v.depositPct * 100)} min={0} max={100} suffix="%" onChange={(n) => setV({ ...v, depositPct: n / 100 })} />}
          </Field>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Field label="Notas para el cliente" optional>
            {(p) => <Textarea {...p} rows={3} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} placeholder="Alcance, supuestos, recomendaciones…" />}
          </Field>
          <Field label="Condiciones comerciales">
            {(p) => <Textarea {...p} rows={3} value={v.terms} onChange={(e) => setV({ ...v, terms: e.target.value })} />}
          </Field>
        </div>
      </section>

      {/* Alternativas */}
      <section aria-labelledby="ver-alts">
        <SectionTitle
          id="ver-alts"
          action={
            <div className="flex gap-2">
              {activeAlt && (
                <Button variant="ghost" size="sm" onClick={() => addAlternative(activeAlt)} disabled={v.alternatives.length >= 5}>
                  <Copy aria-hidden /> Duplicar {activeAlt.label}
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={() => addAlternative()} disabled={v.alternatives.length >= 5}>
                <Plus aria-hidden /> Alternativa
              </Button>
            </div>
          }
        >
          Alternativas
        </SectionTitle>

        <div role="group" aria-label="Alternativas del presupuesto" className="flex gap-2 overflow-x-auto pb-1">
          {altSummary.map(({ alt, totals }) => {
            const selected = alt.id === activeAlt?.id;
            return (
              <button
                key={alt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveAltId(alt.id)}
                className={cn("min-w-36 cursor-pointer rounded-md border px-3 py-2 text-left transition-colors", selected ? "border-ink bg-white" : "border-line bg-surface hover:border-line-strong")}
              >
                <span className="flex items-center gap-1.5 text-[13px] font-medium">
                  Alternativa {alt.label}
                  {alt.recommended && <Star className="size-3.5 fill-terracotta text-terracotta" aria-label="Recomendada" />}
                </span>
                <span className="block truncate text-[12px] text-ink-soft">{alt.title || "Sin título"}</span>
                <span className="mt-0.5 block text-sm tabular-nums">{formatCLP(totals.total)}</span>
              </button>
            );
          })}
        </div>

        {activeAlt ? (
          <div role="region" aria-label={`Alternativa ${activeAlt.label}`} className="mt-4 space-y-5">
            <AlternativeFields
              alt={activeAlt}
              onPatch={(p) => patchAlt(activeAlt.id, p)}
              onRecommend={() => setV((cur) => ({ ...cur, alternatives: cur.alternatives.map((a) => ({ ...a, recommended: a.id === activeAlt.id })) }))}
              onRemove={v.alternatives.length > 1 ? () => removeAlternative(activeAlt.id) : undefined}
              issueFor={issueFor}
            />
            <LinesEditor alt={activeAlt} onPatchLine={(lineId, p) => patchLine(activeAlt.id, lineId, p)} onLines={(lines) => patchAlt(activeAlt.id, { lines })} issueFor={issueFor} />
            <TotalsBox version={v} alt={activeAlt} />
          </div>
        ) : (
          <Notice tone="warning" className="mt-4">
            Agrega al menos una alternativa.
          </Notice>
        )}
      </section>

      {v.alternatives.length > 1 && (
        <section aria-labelledby="ver-compare">
          <SectionTitle id="ver-compare">Resumen de alternativas</SectionTitle>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead className="text-left text-[12px] text-ink-soft">
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-medium">Alternativa</th>
                  <th className="py-2 pr-3 text-right font-medium">Neto</th>
                  <th className="py-2 pr-3 text-right font-medium">Descuento</th>
                  <th className="py-2 pr-3 text-right font-medium">IVA</th>
                  <th className="py-2 pr-3 text-right font-medium">Total</th>
                  <th className="py-2 text-right font-medium">Abono</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {altSummary.map(({ alt, totals }) => (
                  <tr key={alt.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-3">
                      <span className="font-medium">{alt.label}</span> · {alt.title || "Sin título"}
                    </td>
                    <td className="py-2 pr-3 text-right">{formatCLP(totals.net)}</td>
                    <td className="py-2 pr-3 text-right">{totals.discount ? `−${formatCLP(totals.discount)}` : "—"}</td>
                    <td className="py-2 pr-3 text-right">{formatCLP(totals.tax)}</td>
                    <td className="py-2 pr-3 text-right font-medium">{formatCLP(totals.total)}</td>
                    <td className="py-2 text-right">{formatCLP(totals.deposit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="text-[13px] text-ink-soft">
        Creada el {formatDate(v.createdAt)}. Al enviar, el cliente verá esta versión en Mi cuenta → Cotizaciones y podrá aprobar una alternativa, pedir cambios o rechazarla. Valores y pagos son demostrativos.
      </p>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`¿Eliminar el borrador v${v.number}?`}
        description="Se descartan las alternativas y líneas de este borrador. Las versiones enviadas no se modifican."
        confirmLabel="Eliminar borrador"
        tone="danger"
        onConfirm={() => {
          deleteDraftVersion(quote.id, stored.id);
          toast({ title: "Borrador eliminado" });
        }}
      />
    </div>
  );
}

function AlternativeFields({
  alt,
  onPatch,
  onRecommend,
  onRemove,
  issueFor,
}: {
  alt: QuoteAlternative;
  onPatch: (p: Partial<QuoteAlternative>) => void;
  onRecommend: () => void;
  onRemove?: () => void;
  issueFor: (path: string) => string | undefined;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_1fr_9rem]">
      <Field label={`Título de la alternativa ${alt.label}`} error={issueFor(`alt.${alt.id}.title`)}>
        {(p) => <Input {...p} value={alt.title} onChange={(e) => onPatch({ title: e.target.value })} placeholder="Ej.: Lino Belga Natural" />}
      </Field>
      <Field label="Descripción" optional>
        {(p) => <Input {...p} value={alt.description ?? ""} onChange={(e) => onPatch({ description: e.target.value || undefined })} placeholder="Para qué tipo de uso la recomiendas" />}
      </Field>
      <Field label="Descuento" error={issueFor(`alt.${alt.id}.discount`)} help="Sobre el neto">
        {(p) => <NumInput {...p} value={alt.discountPct} min={0} max={100} suffix="%" onChange={(n) => onPatch({ discountPct: n })} />}
      </Field>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <Button variant={alt.recommended ? "subtle" : "ghost"} size="sm" onClick={onRecommend} aria-pressed={!!alt.recommended}>
          <Star className={cn(alt.recommended && "fill-terracotta text-terracotta")} aria-hidden /> {alt.recommended ? "Recomendada" : "Marcar como recomendada"}
        </Button>
        {onRemove && (
          <Button variant="ghost" size="sm" onClick={onRemove} className="text-danger">
            <Trash2 aria-hidden /> Quitar alternativa {alt.label}
          </Button>
        )}
      </div>
    </div>
  );
}

function LinesEditor({
  alt,
  onPatchLine,
  onLines,
  issueFor,
}: {
  alt: QuoteAlternative;
  onPatchLine: (lineId: string, p: Partial<QuoteLine>) => void;
  onLines: (lines: QuoteLine[]) => void;
  issueFor: (path: string) => string | undefined;
}) {
  const move = (index: number, delta: number) => {
    const lines = [...alt.lines];
    const [l] = lines.splice(index, 1);
    lines.splice(index + delta, 0, l!);
    onLines(lines);
  };
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Líneas · valores netos (sin IVA)</h3>
        <Button variant="secondary" size="sm" onClick={() => onLines([...alt.lines, emptyLine("labor")])}>
          <Plus aria-hidden /> Línea
        </Button>
      </div>
      {issueFor(`alt.${alt.id}.lines`) && <p className="mb-2 text-[13px] text-danger">{issueFor(`alt.${alt.id}.lines`)}</p>}
      <ol className="divide-y divide-line border-y border-line">
        {alt.lines.map((line, i) => (
          <LineRow
            key={line.id}
            line={line}
            index={i}
            count={alt.lines.length}
            onPatch={(p) => onPatchLine(line.id, p)}
            onMove={(d) => move(i, d)}
            onRemove={() => onLines(alt.lines.filter((l) => l.id !== line.id))}
            issueFor={issueFor}
          />
        ))}
        {!alt.lines.length && <li className="py-6 text-center text-sm text-ink-soft">Sin líneas. Agrega tela, mano de obra, materiales o servicios.</li>}
      </ol>
    </div>
  );
}

function LineRow({
  line,
  index,
  count,
  onPatch,
  onMove,
  onRemove,
  issueFor,
}: {
  line: QuoteLine;
  index: number;
  count: number;
  onPatch: (p: Partial<QuoteLine>) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
  issueFor: (path: string) => string | undefined;
}) {
  const db = useDb();
  const baseId = useId();
  const fabric = line.fabricId ? db.fabrics.find((f) => f.id === line.fabricId) : undefined;
  const stock = line.variantId ? variantStock(db, line.variantId) : undefined;
  const n = index + 1;

  const pickFabric = (fabricId: string) => {
    const f = db.fabrics.find((x) => x.id === fabricId);
    if (!f) return onPatch({ fabricId: undefined, variantId: undefined });
    const variant = f.variants[0];
    onPatch({ fabricId: f.id, variantId: variant?.id, unit: "m", unitPrice: Math.round(f.pricePerMeter / (1 + db.settings.taxRate)), description: `Tela ${f.name}${variant ? ` · ${variant.name}` : ""}` });
  };
  const pickVariant = (variantId: string) => {
    const variant = fabric?.variants.find((x) => x.id === variantId);
    onPatch({ variantId, description: fabric ? `Tela ${fabric.name}${variant ? ` · ${variant.name}` : ""}` : line.description });
  };

  const small = "mb-1 block text-[12px] font-normal text-ink-soft";
  return (
    <li className="space-y-2 py-3">
      <div className="grid gap-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <div>
          <Label htmlFor={`${baseId}-kind`} className="sr-only">
            Tipo (línea {n})
          </Label>
          <Select
            id={`${baseId}-kind`}
            value={line.kind}
            onChange={(e) => {
              const kind = e.target.value as QuoteLine["kind"];
              onPatch({ kind, ...(kind === "fabric" ? { unit: "m" as const } : { fabricId: undefined, variantId: undefined }) });
            }}
          >
            {Object.entries(LINE_KIND_LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </Select>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor={`${baseId}-desc`} className="sr-only">
            Descripción (línea {n})
          </Label>
          <Input id={`${baseId}-desc`} value={line.description} aria-invalid={!!issueFor(`line.${line.id}.description`) || undefined} onChange={(e) => onPatch({ description: e.target.value })} placeholder={`Descripción de la línea ${n} (visible para el cliente)`} />
          {line.kind === "fabric" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Select aria-label={`Tela de la línea ${n}`} value={line.fabricId ?? ""} onChange={(e) => pickFabric(e.target.value)}>
                <option value="">Tela del catálogo…</option>
                {db.fabrics
                  .filter((f) => f.active || f.id === line.fabricId)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} · {f.name}
                    </option>
                  ))}
              </Select>
              {fabric && (
                <Select aria-label={`Color de la línea ${n}`} value={line.variantId ?? ""} onChange={(e) => pickVariant(e.target.value)}>
                  {fabric.variants.map((fv) => (
                    <option key={fv.id} value={fv.id}>
                      {fv.name}
                    </option>
                  ))}
                </Select>
              )}
              {stock && (
                <p className={cn("text-[12px] sm:col-span-2", stock.available < line.quantity ? "text-danger" : "text-ink-soft")}>
                  Inventario: {formatMeters(stock.available)} disponibles ({formatMeters(stock.total)} en rollos, {formatMeters(stock.reserved)} reservados)
                  {stock.available < line.quantity && " · insuficiente para esta línea"}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[7rem_10rem_10rem_minmax(0,1fr)_auto] sm:pl-[10.5rem]">
        <div>
          <label htmlFor={`${baseId}-qty`} className={small}>
            Cantidad<span className="sr-only"> (línea {n})</span>
          </label>
          <NumInput id={`${baseId}-qty`} value={line.quantity} min={0} aria-invalid={!!issueFor(`line.${line.id}.quantity`) || undefined} onChange={(q) => onPatch({ quantity: q })} />
        </div>
        <div>
          <label htmlFor={`${baseId}-unit`} className={small}>
            Unidad<span className="sr-only"> (línea {n})</span>
          </label>
          <Select id={`${baseId}-unit`} value={line.unit} onChange={(e) => onPatch({ unit: e.target.value as QuoteLine["unit"] })}>
            {LINE_UNITS.map((u) => (
              <option key={u} value={u}>
                {UNIT_LABELS[u]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor={`${baseId}-price`} className={small}>
            Precio unitario neto<span className="sr-only"> (línea {n})</span>
          </label>
          <NumInput id={`${baseId}-price`} value={line.unitPrice} min={0} prefixNode="$" onChange={(p) => onPatch({ unitPrice: Math.round(p) })} />
        </div>
        <div className="flex h-10 items-center justify-between gap-2 whitespace-nowrap sm:justify-end">
          <span className="text-[12px] text-ink-soft">Total neto</span>
          <span className="text-sm font-medium tabular-nums">{formatCLP(lineNet(line))}</span>
        </div>
        <div className="col-span-2 flex h-10 items-center justify-end gap-0.5 sm:col-span-1">
          <IconButton label={`Subir línea ${n}`} size="sm" disabled={index === 0} onClick={() => onMove(-1)}>
            <ArrowUp />
          </IconButton>
          <IconButton label={`Bajar línea ${n}`} size="sm" disabled={index === count - 1} onClick={() => onMove(1)}>
            <ArrowDown />
          </IconButton>
          <IconButton label={`Eliminar línea ${n}`} size="sm" onClick={onRemove} className="text-danger">
            <Trash2 />
          </IconButton>
        </div>
      </div>
    </li>
  );
}

function TotalsBox({ version, alt }: { version: QuoteVersion; alt: QuoteAlternative }) {
  const db = useDb();
  const t = altTotals(db, version, alt);
  const rows: Array<[string, number, boolean?]> = [
    ["Subtotal neto", t.net],
    ...(t.discount ? ([[`Descuento (${alt.discountPct} %)`, -t.discount]] as Array<[string, number]>) : []),
    [`IVA (${Math.round(db.settings.taxRate * 100)} %)`, t.tax],
    ["Total", t.total, true],
    [`Abono (${Math.round(version.depositPct * 100)} %)`, t.deposit],
    ["Saldo contra entrega", t.balance],
  ];
  return (
    <dl aria-live="polite" className="ml-auto max-w-sm space-y-1.5 rounded-md bg-linen/60 p-4 text-sm tabular-nums">
      {rows.map(([label, value, strong]) => (
        <div key={label} className={cn("flex justify-between gap-6", strong && "border-t border-line-strong pt-1.5 text-base font-medium")}>
          <dt className={strong ? "text-ink" : "text-ink-soft"}>{label}</dt>
          <dd>{value < 0 ? `−${formatCLP(-value)}` : formatCLP(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
