"use client";

import Link from "next/link";
import { Printer, XCircle } from "lucide-react";
import { use, useState } from "react";
import type { QuoteAlternative, QuoteTotals } from "@/domain";
import { MediaImage } from "@/components/art/media-image";
import { Button, buttonClass } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState, Notice, Skeleton } from "@/components/ui/feedback";
import { StepProgress, Timeline } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { LOGISTICS_OPTIONS, QUOTE_KIND_LABELS, QUOTE_STATUS } from "@/data/vocabulary";
import { useDisclosure } from "@/hooks/use-disclosure";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { daysBetween } from "@/lib/dates";
import { formatDate, formatDateTime, formatDays } from "@/lib/format";
import { canViewQuote, quoteAppointments, quoteWorkOrders } from "@/services/account";
import { canRespond, cancelQuoteByClient, effectiveStatus, publicEvents, quoteById, requestQuoteChanges } from "@/services/quotes";
import { AccountPageHeader, Section } from "@/features/account/ui";
import { PrintStyles } from "@/features/account/print-styles";
import { useNow } from "@/features/account/use-now";
import { AppointmentItem } from "@/features/tracking/appointment-item";
import { WorkOrderTracker } from "@/features/tracking/work-order-tracker";
import { ApproveDialog, DepositPanel, InfoResponseForm, QuoteComments, RespondDialog } from "./quote-actions";
import { QuoteAlternatives } from "./quote-alternatives";
import { QuoteStatusBadge } from "./quote-status-badge";

const STEPS = [
  { id: "recibida", label: "Solicitud" },
  { id: "revision", label: "Revisión" },
  { id: "presupuesto", label: "Presupuesto" },
  { id: "aprobado", label: "Aprobación" },
  { id: "abono", label: "Abono" },
  { id: "produccion", label: "Producción" },
];

export function QuoteView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const customer = useCurrentCustomer();
  const now = useNow();
  const data = useQuery((db) => {
    const quote = quoteById(db, id);
    if (!quote) return null;
    return {
      quote,
      allowed: canViewQuote(customer, quote),
      events: publicEvents(quote),
      workOrders: quoteWorkOrders(db, quote),
      appointments: quoteAppointments(db, quote),
    };
  }, [id, customer]);
  const [versionId, setVersionId] = useState<string | null>(null);
  const [choice, setChoice] = useState<{ alt: QuoteAlternative; totals: QuoteTotals } | null>(null);
  const respond = useDisclosure();
  const cancel = useDisclosure();
  const [busy, setBusy] = useState(false);

  if (!data || !data.allowed)
    return (
      <EmptyState
        title="No encontramos esta cotización"
        description={data ? "Esta cotización pertenece a otra cuenta. (Restricción visual de la demo: no es un mecanismo de seguridad.)" : "Puede que el enlace no sea correcto o que los datos de la demostración se hayan restablecido."}
        action={
          <Link href="/mi-cuenta/cotizaciones" className={buttonClass("secondary")}>
            Volver a mis cotizaciones
          </Link>
        }
      />
    );
  if (!now) return <Skeleton className="h-96 w-full" />;

  const { quote, events, workOrders, appointments } = data;
  const status = effectiveStatus(quote, now);
  // Solo versiones enviadas al cliente: los borradores internos nunca se muestran.
  const sent = quote.versions.filter((v) => v.sentAt);
  const latestSent = sent[sent.length - 1];
  const approvedVersion = quote.approval?.snapshot.version;
  const shown = (versionId ? sent.find((v) => v.id === versionId) : undefined) ?? approvedVersion ?? latestSent;
  const isLatest = !!shown && (approvedVersion ? shown.id === approvedVersion.id : shown.id === latestSent?.id);
  const respondable = canRespond(quote, now) && isLatest;
  const infoRequest = [...events].reverse().find((e) => e.type === "info_request");
  const lastChange = [...events].reverse().find((e) => e.type === "client_response" && e.status === "modificacion");
  const isUpholstery = quote.kind === "tapiceria" || quote.request.items.some((i) => i.configuratorId === "tapiceria");
  const cancellable = ["recibida", "en_revision", "info_pendiente"].includes(status);
  const closed = ["rechazado", "vencido", "cancelado"].includes(status);
  const stepIndex =
    workOrders.length > 0 ? 5 : quote.depositOrderId ? 4 : status === "aprobado" ? 3 : status === "enviado" || status === "modificacion" ? 2 : status === "en_revision" || status === "info_pendiente" ? 1 : 0;
  const validDays = shown ? daysBetween(now, shown.validUntil) : 0;

  return (
    <div data-print-root>
      <PrintStyles />
      <AccountPageHeader
        back={{ href: "/mi-cuenta/cotizaciones", label: "Mis cotizaciones" }}
        eyebrow={QUOTE_KIND_LABELS[quote.kind]}
        title={`Cotización ${quote.number}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            Solicitada el {formatDate(quote.createdAt)} <QuoteStatusBadge quote={quote} />
          </span>
        }
        actions={
          <>
            {cancellable && (
              <Button variant="ghost" size="sm" onClick={cancel.onOpen}>
                <XCircle aria-hidden /> Cancelar solicitud
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer aria-hidden /> Imprimir
            </Button>
          </>
        }
      />

      {!closed && <StepProgress steps={STEPS} current={stepIndex} className="mb-8 print:hidden" />}

      <div className="space-y-6" aria-live="polite">
        {status === "info_pendiente" && <InfoResponseForm quote={quote} request={infoRequest} />}
        {status === "recibida" && <Notice title="Recibimos tu solicitud">Un especialista revisará tus fotos y medidas. Normalmente respondemos en 1 a 2 días hábiles.</Notice>}
        {status === "en_revision" && <Notice title="Estamos revisando tu solicitud">Te avisaremos cuando el presupuesto esté listo. Si necesitamos algo más, te lo pediremos aquí.</Notice>}
        {status === "modificacion" && (
          <Notice title="Pediste cambios al presupuesto">
            {lastChange?.message ? `«${lastChange.message}». ` : ""}Estamos preparando una nueva versión.
          </Notice>
        )}
        {status === "enviado" && respondable && (
          <Notice tone="warning" title="Tu presupuesto está listo">
            Compara las alternativas y aprueba la que prefieras{shown ? `; es válido hasta el ${formatDate(shown.validUntil)}${validDays >= 0 && validDays <= 5 ? ` (quedan ${validDays} ${validDays === 1 ? "día" : "días"})` : ""}` : ""}. También puedes pedir cambios o rechazarlo.
          </Notice>
        )}
        {status === "vencido" && (
          <Notice
            tone="warning"
            title="El presupuesto venció"
            action={
              <Button
                size="sm"
                variant="secondary"
                loading={busy}
                onClick={async () => {
                  setBusy(true);
                  await requestQuoteChanges(quote.id, "Solicito actualizar el presupuesto vencido.");
                  setBusy(false);
                  toast({ title: "Solicitamos una actualización", description: "Te enviaremos una nueva versión con valores vigentes." });
                }}
              >
                Solicitar actualización
              </Button>
            }
          >
            La vigencia terminó el {shown ? formatDate(shown.validUntil) : "—"}. Los valores de telas y mano de obra pueden haber cambiado.
          </Notice>
        )}
        {status === "rechazado" && <Notice tone="info" title="Rechazaste este presupuesto">Si cambias de opinión, puedes crear una nueva solicitud o escribirnos en los comentarios.</Notice>}
        {status === "cancelado" && <Notice tone="info" title="Solicitud cancelada">Esta solicitud ya no está activa.</Notice>}
      </div>

      {shown ? (
        <Section
          title={quote.approval ? "Presupuesto aprobado" : "Presupuesto"}
          id="presupuesto"
          className="mt-10"
          action={
            sent.length > 1 && !quote.approval ? (
              <Segmented
                label="Versión del presupuesto"
                value={shown.id}
                onChange={setVersionId}
                className="print:hidden"
                options={sent.map((v) => ({ value: v.id, label: `Versión ${v.number}${v.id === latestSent?.id ? " (vigente)" : ""}` }))}
              />
            ) : (
              <span className="text-[13px] text-ink-soft">
                Versión {shown.number} · enviada el {formatDate(shown.sentAt)}
              </span>
            )
          }
        >
          {!isLatest && <Notice className="mb-4">Estás viendo una versión anterior, reemplazada por la versión {latestSent?.number}. Solo puedes aprobar la versión vigente.</Notice>}
          {quote.approval && (
            <p className="mb-4 text-sm text-ink-soft">
              Aprobaste la alternativa {quote.approval.snapshot.alternative.label} el {formatDate(quote.approval.approvedAt)}. Esta es la copia guardada al momento de la aprobación.
            </p>
          )}
          <QuoteAlternatives version={shown} approvedAlternativeId={quote.approval?.alternativeId} canChoose={respondable} onChoose={(alt, totals) => setChoice({ alt, totals })} />
          <div className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-[12px] tracking-wide text-ink-soft uppercase">Plazo estimado</p>
              <p className="mt-0.5 text-ink">{formatDays(shown.leadTime)}</p>
            </div>
            <div>
              <p className="text-[12px] tracking-wide text-ink-soft uppercase">{quote.approval ? "Aprobado el" : "Válido hasta"}</p>
              <p className="mt-0.5 text-ink">{formatDate(quote.approval ? quote.approval.approvedAt : shown.validUntil)}</p>
            </div>
            <div>
              <p className="text-[12px] tracking-wide text-ink-soft uppercase">Abono</p>
              <p className="mt-0.5 text-ink">{Math.round(shown.depositPct * 100)} % para iniciar</p>
            </div>
          </div>
          {shown.notes && <p className="mt-4 text-sm leading-relaxed text-ink">{shown.notes}</p>}
          {shown.terms && <p className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">{shown.terms}</p>}
          {respondable && (
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4 print:hidden">
              <p className="text-sm text-ink-soft">¿Ninguna alternativa te convence?</p>
              <Button variant="secondary" size="sm" onClick={respond.onOpen}>
                Pedir cambios o rechazar
              </Button>
            </div>
          )}
        </Section>
      ) : (
        !closed && (
          <Section title="Presupuesto" id="presupuesto" className="mt-10">
            <p className="text-sm text-ink-soft">Aún no hay un presupuesto enviado. Cuando esté listo verás aquí las alternativas con sus totales.</p>
          </Section>
        )
      )}

      {(shown || quote.approval) && !closed && (
        <div className="mt-10">
          <DepositPanel quote={quote} now={now} />
        </div>
      )}

      {(quote.approval || workOrders.length > 0) && (
        <Section title={isUpholstery ? "Seguimiento del taller de tapicería" : "Seguimiento de producción"} id="produccion" className="mt-10">
          {workOrders.length ? (
            <div className="space-y-3">
              {workOrders.map((w, i) => (
                <WorkOrderTracker key={w.id} workOrder={w} defaultOpen={i === 0} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-soft">Cuando registremos tu abono crearemos las órdenes de trabajo y podrás seguir aquí cada etapa.</p>
          )}
        </Section>
      )}

      {(isUpholstery || appointments.length > 0 || quote.request.logistics.length > 0) && (
        <Section title="Logística: retiro, visitas y entrega" id="logistica" className="mt-10">
          {quote.request.logistics.length > 0 && (
            <ul className="mb-4 flex flex-wrap gap-2">
              {quote.request.logistics.map((l) => {
                const opt = LOGISTICS_OPTIONS.find((o) => o.value === l);
                return (
                  <li key={l} className="rounded-sm bg-linen px-2.5 py-1 text-[13px] text-ink" title={opt?.description}>
                    {opt?.label ?? l}
                  </li>
                );
              })}
            </ul>
          )}
          {appointments.length ? (
            <ul className="divide-y divide-line">
              {appointments.map((a) => (
                <li key={a.id} className="py-3.5">
                  <AppointmentItem appointment={a} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">{quote.approval ? "Coordinaremos contigo la fecha de retiro o visita después del abono." : "Las fechas de retiro, visita técnica o entrega se coordinan al aprobar el presupuesto."}</p>
          )}
        </Section>
      )}

      <Section title="Tu solicitud" id="solicitud" className="mt-10">
        <ul className="space-y-5">
          {quote.request.items.map((item) => (
            <li key={item.id}>
              <p className="font-medium text-ink">
                {item.title}
                {item.quantity > 1 && <span className="font-normal text-ink-soft"> × {item.quantity}</span>}
              </p>
              {item.summary.length > 0 && (
                <dl className="mt-1.5 grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2">
                  {item.summary.map((s) => (
                    <div key={s.label} className="flex gap-2">
                      <dt className="shrink-0 text-ink-soft">{s.label}:</dt>
                      <dd className="text-ink">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {item.photos.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label={`Fotos de ${item.title}`}>
                  {item.photos.map((p) => (
                    <li key={p.id} className="size-20 overflow-hidden rounded-sm border border-line">
                      <MediaImage mediaRef={p.mediaId} alt={`${item.title}: ${p.slot}`} className="h-full w-full" />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
        {(quote.request.comments || quote.request.preferences) && (
          <div className="mt-5 space-y-1 text-sm">
            {quote.request.comments && (
              <p className="whitespace-pre-line">
                <span className="text-ink-soft">Comentarios: </span>
                {quote.request.comments}
              </p>
            )}
            {quote.request.preferences && (
              <p>
                <span className="text-ink-soft">Preferencias: </span>
                {quote.request.preferences}
              </p>
            )}
          </div>
        )}
        <p className="mt-4 text-[13px] text-ink-soft">
          Contacto: {quote.request.contact.name} · {quote.request.contact.email} · {quote.request.contact.comuna}
        </p>
      </Section>

      <Section title="Conversación con el equipo" id="comentarios" className="mt-10">
        <QuoteComments quote={quote} events={events} />
      </Section>

      <Section title="Historial" id="historial" className="mt-10">
        <Timeline
          entries={[...events].reverse().map((e, i) => ({
            id: e.id,
            title: e.status ? QUOTE_STATUS[e.status].client : e.type === "payment" ? "Pago" : e.type === "work_order" ? "Orden de trabajo" : e.type === "version" ? "Presupuesto" : "Mensaje",
            description: e.message,
            meta: formatDateTime(e.at),
            state: i === 0 ? "current" : "done",
          }))}
        />
      </Section>

      {shown && <ApproveDialog quote={quote} version={shown} choice={choice} onClose={() => setChoice(null)} onApproved={() => {
        setChoice(null);
        requestAnimationFrame(() => document.getElementById("pago")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      }} />}
      <RespondDialog quote={quote} open={respond.open} onOpenChange={respond.setOpen} />
      <ConfirmDialog
        open={cancel.open}
        onOpenChange={cancel.setOpen}
        title="¿Cancelar la solicitud?"
        description="Dejaremos de trabajar en este presupuesto. Puedes crear una nueva solicitud cuando quieras."
        confirmLabel="Cancelar solicitud"
        tone="danger"
        onConfirm={async () => {
          await cancelQuoteByClient(quote.id);
          toast.info("Solicitud cancelada");
        }}
      />
    </div>
  );
}
