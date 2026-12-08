"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, MessageSquare, Send } from "lucide-react";
import { useState } from "react";
import type { PhotoRef, Quote, QuoteAlternative, QuoteEvent, QuoteTotals, QuoteVersion } from "@/domain";
import { Button } from "@/components/ui/button";
import { Checkbox, Segmented } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Badge, DemoNotice, Notice } from "@/components/ui/feedback";
import { Field, Textarea } from "@/components/ui/field";
import { PhotoUploader } from "@/components/ui/photo-uploader";
import { toast } from "@/components/ui/toast";
import { useCurrentCustomer, useDb, useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, formatDateTime, formatDays } from "@/lib/format";
import { depositEligibility } from "@/services/account";
import { addQuoteDepositToCart } from "@/services/cart";
import { addQuoteComment, approveQuote, rejectQuote, requestQuoteChanges, respondToInfoRequest } from "@/services/quotes";
import { TotalsTable } from "./quote-alternatives";

// ——— Aprobación

export function ApproveDialog({ quote, version, choice, onClose, onApproved }: { quote: Quote; version: QuoteVersion; choice: { alt: QuoteAlternative; totals: QuoteTotals } | null; onClose: () => void; onApproved: () => void }) {
  const db = useDb();
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const open = !!choice;
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
          setAccepted(false);
        }
      }}
      title={choice ? `Aprobar alternativa ${choice.alt.label}` : "Aprobar"}
      description={choice ? choice.alt.title : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Volver
          </Button>
          <Button
            loading={busy}
            disabled={!accepted}
            onClick={async () => {
              if (!choice) return;
              setBusy(true);
              try {
                await approveQuote(quote.id, choice.alt.id);
                toast({ title: "Presupuesto aprobado", description: `Alternativa ${choice.alt.label}. Ahora puedes pagar el abono para iniciar el trabajo.` });
                setAccepted(false);
                onApproved();
              } catch (e) {
                toast.error("No pudimos aprobar el presupuesto", e instanceof Error ? e.message : undefined);
              } finally {
                setBusy(false);
              }
            }}
          >
            Confirmar aprobación
          </Button>
        </>
      }
    >
      {choice && (
        <div className="space-y-4 text-sm">
          <TotalsTable totals={choice.totals} discountPct={choice.alt.discountPct} depositPct={version.depositPct} taxRate={db.settings.taxRate} className="rounded-md bg-linen/50 p-3" />
          <p className="text-ink-soft">
            Plazo estimado: {formatDays(version.leadTime)} desde el registro del abono. Presupuesto válido hasta el {formatDate(version.validUntil)}.
          </p>
          {version.terms && <p className="rounded-md border border-line p-3 text-[13px] leading-relaxed text-ink-soft">{version.terms}</p>}
          <Checkbox checked={accepted} onCheckedChange={setAccepted} label="Acepto el presupuesto y las condiciones indicadas (demostrativas)." />
          <p className="text-[12.5px] text-ink-faint">Guardaremos una copia inmutable de la alternativa aprobada. Aprobar no genera cobros: el abono se paga después, en el checkout simulado.</p>
        </div>
      )}
    </Dialog>
  );
}

// ——— Rechazo o cambios

const REJECT_REASONS = ["El precio supera mi presupuesto", "El plazo no me acomoda", "Decidí postergar el proyecto", "Encontré otra alternativa"];

export function RespondDialog({ quote, open, onOpenChange, initialMode = "cambios" }: { quote: Quote; open: boolean; onOpenChange: (o: boolean) => void; initialMode?: "cambios" | "rechazar" }) {
  const [mode, setMode] = useState<"cambios" | "rechazar">(initialMode);
  const [text, setText] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    const message = mode === "cambios" ? text.trim() : [reason, text.trim()].filter(Boolean).join(". ");
    if (mode === "cambios" && message.length < 5) return setError("Cuéntanos qué te gustaría cambiar (al menos 5 caracteres).");
    if (mode === "rechazar" && !message) return setError("Elige o escribe un motivo para ayudarnos a mejorar.");
    setError(null);
    setBusy(true);
    try {
      if (mode === "cambios") {
        await requestQuoteChanges(quote.id, message);
        toast({ title: "Enviamos tu solicitud de cambios", description: "Te avisaremos cuando la nueva versión esté lista." });
      } else {
        await rejectQuote(quote.id, message);
        toast.info("Rechazaste el presupuesto", "Gracias por contarnos el motivo.");
      }
      setText("");
      setReason("");
      onOpenChange(false);
    } catch {
      toast.error("No pudimos enviar tu respuesta", "Inténtalo nuevamente.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Responder presupuesto"
      description={quote.number}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancelar
          </Button>
          <Button variant={mode === "rechazar" ? "danger" : "primary"} loading={busy} onClick={submit}>
            {mode === "cambios" ? "Pedir cambios" : "Rechazar presupuesto"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Segmented
          label="Tipo de respuesta"
          value={mode}
          onChange={(v) => {
            setMode(v as "cambios" | "rechazar");
            setError(null);
          }}
          options={[
            { value: "cambios", label: "Pedir cambios" },
            { value: "rechazar", label: "Rechazar" },
          ]}
        />
        {mode === "rechazar" && (
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium text-ink">Motivo</legend>
            <div className="flex flex-wrap gap-2">
              {REJECT_REASONS.map((r) => (
                <button key={r} type="button" aria-pressed={reason === r} onClick={() => setReason(reason === r ? "" : r)} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-[13px] transition-colors", reason === r ? "border-ink bg-ink text-white" : "border-line-strong text-ink hover:border-ink")}>
                  {r}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <Field label={mode === "cambios" ? "¿Qué te gustaría cambiar?" : "Comentario"} optional={mode === "rechazar"} error={error ?? undefined} help={mode === "cambios" ? "Por ejemplo: otra tela, sin cambio de espuma, cotizar solo el sofá." : undefined}>
          {(a) => <Textarea {...a} rows={4} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
      </div>
    </Dialog>
  );
}

// ——— Solicitud de información

export function InfoResponseForm({ quote, request }: { quote: Quote; request?: QuoteEvent }) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<PhotoRef[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <section id="responder" className="scroll-mt-40 rounded-md border border-warning/40 bg-[color-mix(in_oklab,var(--brand-warning)_7%,white)] p-4 sm:p-5" aria-labelledby="info-title" data-print-hide>
      <h2 id="info-title" className="font-serif text-lg">
        Necesitamos información
      </h2>
      {request && (
        <blockquote className="mt-2 border-l-2 border-warning/60 pl-3 text-sm text-ink">
          {request.message}
          <footer className="mt-1 text-[12px] text-ink-soft">
            {request.byName ?? "Equipo"} · {formatDateTime(request.at)}
          </footer>
        </blockquote>
      )}
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (text.trim().length < 3) return setError("Escribe una respuesta.");
          setError(null);
          setBusy(true);
          try {
            await respondToInfoRequest(quote.id, text.trim(), photos);
            toast({ title: "Respuesta enviada", description: "Retomaremos la revisión de tu solicitud." });
            setText("");
            setPhotos([]);
          } catch {
            toast.error("No pudimos enviar tu respuesta");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Tu respuesta" error={error ?? undefined}>
          {(a) => <Textarea {...a} rows={3} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">
            Fotos <span className="font-normal text-ink-faint">(opcional)</span>
          </p>
          <div className="max-w-lg">
            <PhotoUploader value={photos} onChange={setPhotos} slots={[{ id: "respuesta", label: "Foto solicitada", hint: "Por ejemplo, el respaldo por detrás" }]} maxExtra={3} label="Fotos de respuesta" />
          </div>
        </div>
        <Button type="submit" loading={busy}>
          <Send aria-hidden /> Enviar respuesta
        </Button>
      </form>
    </section>
  );
}

// ——— Comentarios

const BY_LABEL: Record<QuoteEvent["by"], string> = { cliente: "Tú", equipo: "Equipo", sistema: "Sistema" };

export function QuoteComments({ quote, events }: { quote: Quote; events: QuoteEvent[] }) {
  const customer = useCurrentCustomer();
  const [text, setText] = useState("");
  const thread = events.filter((e) => e.type === "comment" || e.type === "client_response" || e.type === "info_request");
  return (
    <div>
      {thread.length === 0 ? (
        <p className="text-sm text-ink-soft">Aún no hay mensajes. Si tienes dudas sobre el presupuesto, escríbenos aquí.</p>
      ) : (
        <ul className="space-y-3" aria-live="polite">
          {thread.map((e) => (
            <li key={e.id} className={cn("max-w-[34rem] rounded-md px-3.5 py-2.5 text-sm", e.by === "cliente" ? "ml-auto bg-olive-soft/60" : "bg-linen/70")}>
              <p className="flex flex-wrap items-center gap-2 text-[12px] text-ink-soft">
                <span className="font-medium text-ink">{e.by === "cliente" ? "Tú" : (e.byName ?? BY_LABEL[e.by])}</span>
                {e.type === "info_request" && <Badge tone="warning">Solicitud de información</Badge>}
                {e.type === "client_response" && <Badge tone="info">Respuesta</Badge>}
                <span>{formatDateTime(e.at)}</span>
              </p>
              <p className="mt-1 leading-relaxed whitespace-pre-line text-ink">{e.message}</p>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end"
        data-print-hide
        onSubmit={(e) => {
          e.preventDefault();
          const msg = text.trim();
          if (!msg) return;
          addQuoteComment(quote.id, "cliente", msg, true, customer?.name);
          setText("");
          toast({ title: "Comentario enviado" });
        }}
      >
        <Field label="Escribir un comentario" className="flex-1">
          {(a) => <Textarea {...a} rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe tu consulta al equipo" />}
        </Field>
        <Button type="submit" variant="secondary" disabled={!text.trim()}>
          <MessageSquare aria-hidden /> Enviar
        </Button>
      </form>
    </div>
  );
}

// ——— Abono

export function DepositPanel({ quote, now }: { quote: Quote; now: Date | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const eligibility = depositEligibility(quote, now ?? undefined);
  const depositOrder = useQuery((db) => (quote.depositOrderId ? db.orders.find((o) => o.id === quote.depositOrderId) : undefined), [quote.depositOrderId]);
  const snap = quote.approval?.snapshot;
  return (
    <section id="pago" className="scroll-mt-40 rounded-md border border-line bg-surface p-4 sm:p-5" aria-labelledby="pago-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="pago-title" className="font-serif text-lg">
            Abono para iniciar el trabajo
          </h2>
          {snap ? (
            <p className="mt-1 text-sm text-ink-soft">
              Alternativa {snap.alternative.label} · total {formatCLP(snap.totals.total)} · abono {Math.round(snap.version.depositPct * 100)} %: <span className="font-medium text-ink">{formatCLP(snap.totals.deposit)}</span> · saldo contra entrega {formatCLP(snap.totals.balance)}
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-soft">El abono se calcula sobre la alternativa que apruebes.</p>
          )}
        </div>
        {quote.depositOrderId ? (
          <Badge tone="success">Abono pagado</Badge>
        ) : (
          <Button
            variant="accent"
            disabled={!eligibility.ok}
            aria-describedby={!eligibility.ok ? "pago-motivo" : undefined}
            loading={busy}
            className="print:hidden"
            onClick={() => {
              setBusy(true);
              const r = addQuoteDepositToCart(quote);
              if (!r.ok) {
                setBusy(false);
                toast.error("No se puede pagar el abono", r.error);
                return;
              }
              router.push("/checkout");
            }}
          >
            <CreditCard aria-hidden /> Pagar abono
          </Button>
        )}
      </div>
      {quote.depositOrderId ? (
        <p className="mt-3 text-sm text-ink-soft">
          Registramos el abono en el pedido{" "}
          <Link href={`/mi-cuenta/pedidos/${quote.depositOrderId}`} className="text-olive-deep underline underline-offset-4">
            {depositOrder?.number ?? "asociado"}
          </Link>
          . Sigue el avance del taller más abajo.
        </p>
      ) : !eligibility.ok ? (
        <Notice tone="info" className="mt-3">
          <span id="pago-motivo">{eligibility.reason}</span>
        </Notice>
      ) : (
        <DemoNotice className="mt-3">El pago es simulado: al continuar, el abono se agrega a tu carro y pasas al checkout. No se realizan cobros reales.</DemoNotice>
      )}
    </section>
  );
}
