"use client";

import Link from "next/link";
import { Factory, MessageSquareText, Send } from "lucide-react";
import { useState } from "react";
import type { Quote, QuoteStatus } from "@/domain";
import { Button } from "@/components/ui/button";
import { Switch, Segmented } from "@/components/ui/choice";
import { Badge, Notice } from "@/components/ui/feedback";
import { Field, Label, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { ORDER_STATUS, QUOTE_STATUS, WORK_KIND_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, formatDateTime } from "@/lib/format";
import { stageLabel, workProgress } from "@/services/production";
import { addQuoteComment, assignQuote, createWorkOrdersForQuote, requestInfo, setQuotePriority, setQuoteStatus } from "@/services/quotes";
import { StaffSelect, useActingStaff } from "../production/staff";
import { LinesTable } from "./version-history";

/** Gestión: estado, responsable, prioridad, solicitud de información. */
export function QuoteManagePanel({ quote }: { quote: Quote }) {
  const staff = useActingStaff();
  const [status, setStatus] = useState<QuoteStatus>(quote.status);
  const [syncedStatus, setSyncedStatus] = useState<QuoteStatus>(quote.status);
  if (quote.status !== syncedStatus) {
    setSyncedStatus(quote.status);
    setStatus(quote.status);
  }
  const [statusNote, setStatusNote] = useState("");
  const [info, setInfo] = useState("");
  const [infoError, setInfoError] = useState<string>();

  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="q-assignee">Responsable</Label>
        <StaffSelect
          id="q-assignee"
          value={quote.assigneeId}
          roles={["cotizador", "ventas", "admin"]}
          onChange={(id) => {
            assignQuote(quote.id, id);
            toast({ title: id ? "Responsable asignado" : "Cotización sin responsable" });
          }}
        />
      </div>
      <div>
        <p className="mb-1.5 text-[13px] font-medium" id="q-priority">
          Prioridad
        </p>
        <Segmented
          label="Prioridad"
          value={quote.priority}
          onChange={(p) => {
            setQuotePriority(quote.id, p as Quote["priority"]);
            toast({ title: p === "alta" ? "Marcada como prioridad alta" : "Prioridad normal" });
          }}
          options={[
            { value: "normal", label: "Normal" },
            { value: "alta", label: "Alta" },
          ]}
        />
      </div>

      <form
        className="space-y-2 border-t border-line pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (status === quote.status && !statusNote.trim()) return;
          setQuoteStatus(quote.id, status, statusNote.trim() || `Estado actualizado a «${QUOTE_STATUS[status].client}».`, staff.name);
          setStatusNote("");
          toast({ title: `Estado: ${QUOTE_STATUS[status].label}`, description: "Registrado en la línea de tiempo (visible para el cliente)." });
        }}
      >
        <Label htmlFor="q-status">Cambiar estado</Label>
        <Select id="q-status" value={status} onChange={(e) => setStatus(e.target.value as QuoteStatus)}>
          {Object.entries(QUOTE_STATUS).map(([k, s]) => (
            <option key={k} value={k}>
              {s.label}
            </option>
          ))}
        </Select>
        <Textarea aria-label="Mensaje del cambio de estado (opcional)" rows={2} value={statusNote} onChange={(e) => setStatusNote(e.target.value)} placeholder="Mensaje para el cliente (opcional)" />
        {status === "aprobado" && !quote.approval && (
          <p className="text-[12px] text-warning">La aprobación con copia histórica la realiza el cliente al elegir una alternativa. Marcar «Aprobado» manualmente no crea ese registro.</p>
        )}
        <Button type="submit" variant="secondary" size="sm" disabled={status === quote.status && !statusNote.trim()}>
          Actualizar estado
        </Button>
      </form>

      <form
        className="space-y-2 border-t border-line pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (info.trim().length < 8) return setInfoError("Escribe qué información necesitas (al menos 8 caracteres).");
          requestInfo(quote.id, info.trim(), staff.name);
          setInfo("");
          setInfoError(undefined);
          toast({ title: "Solicitud enviada al cliente", description: "La cotización quedó en «Información pendiente»." });
        }}
      >
        <Field label="Solicitar información al cliente" error={infoError} help="El cliente lo verá en Mi cuenta y podrá responder con fotos.">
          {(p) => <Textarea {...p} rows={3} value={info} onChange={(e) => setInfo(e.target.value)} placeholder="Ej.: ¿Podrías enviarnos una foto del respaldo por detrás?" />}
        </Field>
        <Button type="submit" variant="secondary" size="sm">
          <Send aria-hidden /> Enviar solicitud
        </Button>
      </form>
    </div>
  );
}

/** Comentarios internos o públicos y línea de tiempo completa. */
export function QuoteActivity({ quote }: { quote: Quote }) {
  const staff = useActingStaff();
  const [text, setText] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [filter, setFilter] = useState<"todos" | "publicos" | "internos">("todos");
  const events = [...quote.events].sort((a, b) => b.at.localeCompare(a.at)).filter((e) => (filter === "todos" ? true : filter === "publicos" ? e.public : !e.public));
  const BY: Record<Quote["events"][number]["by"], string> = { cliente: "Cliente", equipo: "Equipo", sistema: "Sistema" };
  const TYPE: Record<Quote["events"][number]["type"], string> = { status: "Estado", comment: "Comentario", version: "Versión", payment: "Pago", info_request: "Solicitud de información", client_response: "Respuesta del cliente", work_order: "Orden de trabajo" };

  return (
    <div className="space-y-6">
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          addQuoteComment(quote.id, "equipo", text.trim(), isPublic, staff.name);
          setText("");
          toast({ title: isPublic ? "Comentario publicado para el cliente" : "Nota interna guardada" });
        }}
      >
        <Label htmlFor="q-comment">Agregar comentario</Label>
        <Textarea id="q-comment" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={isPublic ? "Mensaje visible para el cliente" : "Nota interna del equipo"} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="w-64">
            <Switch checked={isPublic} onCheckedChange={setIsPublic} label="Visible para el cliente" />
          </div>
          <Button type="submit" size="sm" disabled={!text.trim()}>
            <MessageSquareText aria-hidden /> {isPublic ? "Publicar" : "Guardar nota"}
          </Button>
        </div>
      </form>

      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        <h2 className="font-serif text-lg">Línea de tiempo</h2>
        <Segmented
          label="Filtrar eventos"
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
          options={[
            { value: "todos", label: "Todos" },
            { value: "publicos", label: "Cliente" },
            { value: "internos", label: "Internos" },
          ]}
        />
      </div>
      <ol className="relative space-y-4 border-l border-line pl-5" aria-live="polite">
        {events.map((e) => (
          <li key={e.id} className="relative">
            <span aria-hidden className={cn("absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-canvas", e.by === "cliente" ? "bg-terracotta" : e.by === "sistema" ? "bg-ink-faint" : "bg-olive-deep")} />
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-soft">
              <span className="font-medium text-ink">{e.byName ?? BY[e.by]}</span>
              <span>· {TYPE[e.type]}</span>
              <span>· {formatDateTime(e.at)}</span>
              {e.status && <Badge tone={QUOTE_STATUS[e.status].tone}>{QUOTE_STATUS[e.status].label}</Badge>}
              {!e.public && <Badge>Interno</Badge>}
            </p>
            {e.message && <p className="mt-0.5 text-sm leading-relaxed whitespace-pre-line">{e.message}</p>}
          </li>
        ))}
        {!events.length && <li className="text-sm text-ink-soft">Sin eventos para este filtro.</li>}
      </ol>
    </div>
  );
}

/** Tras la aprobación: copia histórica, abono y órdenes de trabajo. */
export function QuoteApprovalPanel({ quote }: { quote: Quote }) {
  const db = useDb();
  const [creating, setCreating] = useState(false);
  const approval = quote.approval;
  if (!approval) return null;
  const { snapshot } = approval;
  const depositOrder = quote.depositOrderId ? db.orders.find((o) => o.id === quote.depositOrderId) : undefined;
  const workOrders = quote.workOrderIds.map((id) => db.workOrders.find((w) => w.id === id)).filter((w): w is NonNullable<typeof w> => !!w);

  return (
    <section aria-labelledby="q-approval" className="space-y-6">
      <div>
        <h2 id="q-approval" className="font-serif text-lg">
          Presupuesto aprobado
        </h2>
        <p className="text-[13px] text-ink-soft">
          Aprobado el {formatDateTime(approval.approvedAt)} · versión {snapshot.version.number}, alternativa {snapshot.alternative.label}. Copia histórica inmutable: los cambios posteriores en el catálogo o en versiones no la alteran.
        </p>
      </div>
      <div className="rounded-md border border-line bg-white p-4">
        <p className="text-sm font-medium">
          Alternativa {snapshot.alternative.label} · {snapshot.alternative.title}
        </p>
        <LinesTable lines={snapshot.alternative.lines} />
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm tabular-nums sm:grid-cols-3">
          <div>
            <dt className="text-[12px] text-ink-soft">Neto</dt>
            <dd>{formatCLP(snapshot.totals.net)}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-soft">Descuento</dt>
            <dd>{snapshot.totals.discount ? `−${formatCLP(snapshot.totals.discount)}` : "—"}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-soft">IVA</dt>
            <dd>{formatCLP(snapshot.totals.tax)}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-soft">Total</dt>
            <dd className="font-medium">{formatCLP(snapshot.totals.total)}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-soft">Abono</dt>
            <dd>{formatCLP(snapshot.totals.deposit)}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-soft">Saldo</dt>
            <dd>{formatCLP(snapshot.totals.balance)}</dd>
          </div>
        </dl>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-medium">Abono</h3>
          {depositOrder ? (
            <p className="text-sm">
              Pagado en el pedido{" "}
              <Link href={`/admin/pedidos/${depositOrder.id}`} className="font-medium underline underline-offset-4">
                {depositOrder.number}
              </Link>{" "}
              el {formatDate(depositOrder.createdAt)} · <Badge tone={ORDER_STATUS[depositOrder.status].tone}>{ORDER_STATUS[depositOrder.status].label}</Badge>
              <span className="mt-1 block text-[13px] text-ink-soft">
                Pago {depositOrder.payment.status === "pagado" ? "completo" : depositOrder.payment.status === "abono_pagado" ? `con saldo pendiente de ${formatCLP(depositOrder.payment.balanceDue)}` : "pendiente"}.
              </span>
            </p>
          ) : (
            <Notice tone="warning">Abono pendiente: el cliente lo paga desde Mi cuenta (pago simulado). Al pagarlo se crean las órdenes de trabajo automáticamente.</Notice>
          )}
        </div>
        <div>
          <h3 className="mb-2 text-sm font-medium">Órdenes de trabajo</h3>
          {workOrders.length ? (
            <ul className="space-y-2">
              {workOrders.map((w) => (
                <li key={w.id} className="text-sm">
                  <Link href={`/admin/produccion/${w.id}`} className="font-medium underline underline-offset-4">
                    {w.number}
                  </Link>{" "}
                  · {w.title} · {WORK_KIND_LABELS[w.kind]}
                  <span className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-soft">
                    <span className="h-1.5 w-24 overflow-hidden rounded-full bg-linen" aria-hidden>
                      <span className="block h-full bg-olive-deep" style={{ width: `${Math.round(workProgress(db, w) * 100)}%` }} />
                    </span>
                    {stageLabel(db, w)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-ink-soft">Aún no hay órdenes de trabajo.</p>
              <Button
                size="sm"
                variant="secondary"
                loading={creating}
                onClick={() => {
                  setCreating(true);
                  const ids = createWorkOrdersForQuote(quote.id, quote.depositOrderId, quote.depositOrderId ? "abono" : "aprobado");
                  setCreating(false);
                  toast({ title: ids.length > 1 ? `${ids.length} órdenes de trabajo creadas` : "Orden de trabajo creada", description: "Se reservó la tela indicada en el presupuesto, si corresponde." });
                }}
              >
                <Factory aria-hidden /> Crear órdenes de trabajo
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
