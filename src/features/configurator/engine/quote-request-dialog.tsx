"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import type { ConfigValues, ConfiguratorSchema, LabelValue, PhotoRef, PriceBreakdown, Quote } from "@/domain";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { useCurrentCustomer } from "@/hooks/use-store";
import { formatCLP } from "@/lib/format";
import { uid } from "@/lib/ids";
import { createQuoteRequest } from "@/services/quotes";
import { ContactFields, type ContactErrors, contactFromCustomer, contactOrder, validateContact } from "./contact-fields";

/**
 * Solicitud de cotización de una confección que requiere revisión. Pide datos
 * de contacto si no hay sesión (el servicio crea o identifica al cliente).
 */
export function QuoteRequestDialog({
  open,
  onOpenChange,
  schema,
  values,
  price,
  specs,
  photos = [],
  ensureConfiguration,
  onSubmitted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schema: ConfiguratorSchema;
  values: ConfigValues;
  price: PriceBreakdown;
  specs: LabelValue[];
  photos?: PhotoRef[];
  /** Guarda la configuración y devuelve su id para vincularla. */
  ensureConfiguration: () => string;
  onSubmitted?: (quote: Quote) => void;
}) {
  const customer = useCurrentCustomer();
  const [contact, setContact] = useState(() => contactFromCustomer(customer));
  const [comments, setComments] = useState("");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Quote | null>(null);
  const [lastCustomer, setLastCustomer] = useState(customer?.id);
  if (customer?.id !== lastCustomer) {
    setLastCustomer(customer?.id);
    if (customer && !result) setContact(contactFromCustomer(customer));
  }

  const submit = async () => {
    const effective = customer ? contactFromCustomer(customer) : contact;
    const errs = customer ? {} : validateContact(contact);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = contactOrder.find((k) => errs[k]);
      if (first) document.getElementById(`quote-contact-${first}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const configurationId = ensureConfiguration();
      const quote = await createQuoteRequest({
        kind: "confeccion",
        items: [{ id: uid("qri"), configuratorId: schema.id, productId: schema.productId, title: schema.name, quantity: price.quantity, summary: specs, values, photos, estimate: price }],
        contact: { ...effective, region: effective.region || contact.region, comuna: effective.comuna || contact.comuna },
        comments,
        configurationId,
        customerId: customer?.id,
      });
      setResult(quote);
      onSubmitted?.(quote);
    } catch {
      toast.error("No pudimos enviar la solicitud", "Inténtalo nuevamente en unos segundos.");
    } finally {
      setSubmitting(false);
    }
  };

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o && result) setResult(null);
  };

  if (result)
    return (
      <Dialog
        open={open}
        onOpenChange={close}
        title="Solicitud enviada"
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              Seguir configurando
            </Button>
            <Link href={`/mi-cuenta/cotizaciones/${result.id}`} className={buttonClass("primary")}>
              Ver mi cotización
            </Link>
          </>
        }
      >
        <div className="flex gap-3" role="status">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" aria-hidden />
          <div>
            <p className="text-[15px] text-ink">
              Recibimos tu solicitud <strong className="font-medium">{result.number}</strong>.
            </p>
            <p className="mt-1 text-sm text-ink-soft">Puedes revisar su estado en Mi cuenta con {result.request.contact.email}. (Demo: no se envían correos reales).</p>
          </div>
        </div>
        <ol className="mt-5 space-y-2 text-sm text-ink-soft">
          <li>1. Revisamos tus medidas y la factibilidad técnica.</li>
          <li>2. Te enviamos un presupuesto con alternativas y plazos.</li>
          <li>3. Si lo apruebas, pagas el abono y comenzamos la confección.</li>
        </ol>
        <p className="mt-4 text-[12px] text-ink-faint">Demostración: la solicitud se guarda en este navegador y aparece también en el panel de administración.</p>
      </Dialog>
    );

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      size="lg"
      title="Solicitar cotización"
      description={`${schema.name}: revisaremos tu configuración y te enviaremos un presupuesto.`}
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Cancelar
          </Button>
          <Button onClick={() => void submit()} loading={submitting}>
            Enviar solicitud
          </Button>
        </>
      }
    >
      {price.reviewReasons.length > 0 && (
        <Notice tone="info" title="Por qué requiere revisión">
          <ul className="list-disc pl-4">
            {price.reviewReasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Notice>
      )}
      <div className="mt-4 rounded-md bg-linen/60 px-4 py-3 text-sm">
        <p className="font-medium text-ink">Estimación referencial</p>
        <p className="text-ink-soft">{price.range ? `${formatCLP(price.range.min)} – ${formatCLP(price.range.max)} (IVA incluido). No es un precio final.` : `${formatCLP(price.total)} (IVA incluido). No es un precio final.`}</p>
      </div>
      <div className="mt-5">
        {customer ? (
          <p className="text-sm text-ink-soft">
            Enviaremos la solicitud como <strong className="font-medium text-ink">{customer.name}</strong> ({customer.email}).
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm text-ink-soft">Déjanos tus datos para enviarte el presupuesto. Crearemos tu acceso simulado para que sigas la solicitud.</p>
            <ContactFields value={contact} onChange={setContact} errors={errors} idPrefix="quote-contact" />
          </>
        )}
        <Field label="Comentarios" optional id="quote-comments" className="mt-4" help="Ej.: horarios para visita, detalles de la ventana o de la instalación.">
          {(p) => <Textarea {...p} value={comments} onChange={(e) => setComments(e.target.value)} rows={3} />}
        </Field>
      </div>
    </Dialog>
  );
}
