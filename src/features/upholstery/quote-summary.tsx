"use client";

import Link from "next/link";
import { AlertCircle, Check, CheckCircle2 } from "lucide-react";
import type { PriceBreakdown, Quote } from "@/domain";
import { buttonClass } from "@/components/ui/button";
import { Accordion } from "@/components/ui/disclosure";
import { Notice } from "@/components/ui/feedback";
import { cn } from "@/lib/cn";
import { formatCLP, formatDays } from "@/lib/format";
import { PriceBreakdownView, PriceHeadline } from "@/features/configurator/engine/price-panel";
import { RangeText } from "./item-editor";
import { itemTitle, type ItemProblem, type UpholsteryItem } from "./lib/quote";

/** Resumen lateral de la solicitud: muebles, logística y rango referencial. */
export function QuoteAside({
  items,
  itemPrices,
  price,
  problems,
  taxRate,
  className,
  onEdit,
}: {
  items: UpholsteryItem[];
  itemPrices: PriceBreakdown[];
  price: PriceBreakdown;
  problems: ItemProblem[];
  taxRate: number;
  className?: string;
  onEdit?: (key: string) => void;
}) {
  const logistics = price.lines.filter((l) => l.id.startsWith("log-"));
  return (
    <div className={cn("space-y-5", className)}>
      <div>
        <p className="eyebrow">Tu solicitud</p>
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {items.map((item, i) => {
            const problem = problems.find((p) => p.key === item.key);
            const qty = Number(item.values.quantity) > 1 ? ` ×${item.values.quantity}` : "";
            return (
              <li key={item.key} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                <span className="flex min-w-0 items-start gap-1.5">
                  {problem ? <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-danger" aria-label="Incompleto" /> : <Check className="mt-0.5 size-3.5 shrink-0 text-olive-deep" aria-label="Completo" />}
                  {onEdit ? (
                    <button type="button" onClick={() => onEdit(item.key)} className="cursor-pointer text-left text-ink hover:text-olive-deep hover:underline">
                      {itemTitle(item.values)}
                      {qty}
                    </button>
                  ) : (
                    <span className="text-ink">
                      {itemTitle(item.values)}
                      {qty}
                    </span>
                  )}
                </span>
                {itemPrices[i] ? <RangeText price={itemPrices[i] as NonNullable<(typeof itemPrices)[number]>} className="shrink-0 text-[13px] text-ink-soft" /> : null}
              </li>
            );
          })}
          {logistics.map((l) => (
            <li key={l.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
              <span className="text-ink-soft">{l.label}</span>
              <span className="shrink-0 text-[13px] text-ink-soft tabular-nums">{formatCLP(l.amount * (1 + taxRate))}</span>
            </li>
          ))}
        </ul>
      </div>
      <PriceHeadline price={price} />
      {price.warnings.length > 0 && (
        <ul className="space-y-1 text-[13px] text-ink-soft">
          {price.warnings.map((w) => (
            <li key={w}>· {w}</li>
          ))}
        </ul>
      )}
      <Accordion className="border-t border-line" items={[{ id: "desglose", title: "Ver desglose referencial", content: <PriceBreakdownView price={price} /> }]} />
      <p className="text-[12.5px] leading-relaxed text-ink-faint">
        Rango referencial (demo) calculado con valores promedio del taller. El valor final se define en el presupuesto, después de revisar tus fotos y, si corresponde, evaluar el mueble. Las fotografías las revisa una persona: no hay análisis automático de imágenes.
      </p>
    </div>
  );
}

/** Confirmación de una solicitud enviada. */
export function QuoteConfirmation({
  quote,
  signedIn,
  email,
  price,
  onNew,
}: {
  quote: Quote;
  signedIn: boolean;
  email: string;
  price: PriceBreakdown;
  onNew: () => void;
}) {
  const items = quote.request.items;
  const steps = [
    { title: "Revisión de fotos y medidas", text: "Una persona del taller revisa tu solicitud. Si falta información, te la pediremos desde Mi cuenta." },
    { title: "Coordinación", text: "Te contactamos para coordinar el retiro, la entrega en taller o la visita técnica." },
    { title: "Propuesta con alternativas", text: "Recibes un presupuesto con opciones de tela y trabajo en Mi cuenta → Cotizaciones." },
    { title: "Aprobación y abono", text: `Al aprobar se paga un abono del ${Math.round(price.depositPct * 100)} % (demo) y el mueble entra al taller.` },
  ];
  return (
    <div className="mx-auto max-w-2xl pb-16">
      <div className="rounded-md border border-line bg-surface p-6 sm:p-8">
        <CheckCircle2 className="size-9 text-olive-deep" aria-hidden />
        <h2 id="uph-confirm-title" tabIndex={-1} className="mt-3 font-serif text-[28px] leading-tight text-ink focus:outline-none">
          Recibimos tu solicitud
        </h2>
        <p className="mt-2 text-ink-soft">
          Número de solicitud <span className="font-medium text-ink tabular-nums">{quote.number}</span> · {items.length} {items.length === 1 ? "mueble" : "muebles"}: {items.map((i) => i.title).join(", ")}.
        </p>
        <p className="mt-1 text-sm text-ink-soft">
          Rango referencial informado: <RangeText price={price} className="font-medium text-ink" />. Plazo estimado de taller {formatDays(price.leadTime)} desde la aprobación.
        </p>
        {signedIn && (
          <Notice tone="info" className="mt-5" title="Creamos tu acceso para seguir la solicitud">
            Iniciamos sesión con {email} en este navegador (inicio de sesión simulado, sin contraseña) para que veas el estado en Mi cuenta.
          </Notice>
        )}
        <h3 className="mt-7 text-[15px] font-medium text-ink">Próximos pasos</h3>
        <ol className="mt-3 space-y-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-olive-soft text-[13px] font-medium text-olive-deep tabular-nums">{i + 1}</span>
              <div>
                <p className="text-sm font-medium text-ink">{s.title}</p>
                <p className="text-sm text-ink-soft">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/mi-cuenta/cotizaciones/${quote.id}`} className={buttonClass("primary")}>
            Ver mi solicitud
          </Link>
          <button type="button" onClick={onNew} className={buttonClass("secondary")}>
            Cotizar otros muebles
          </button>
          <Link href="/tapiceria" className={buttonClass("ghost")}>
            Volver a tapicería
          </Link>
        </div>
        <p className="mt-6 text-[12.5px] text-ink-faint">Tienda demostrativa: no se envían correos ni mensajes reales.</p>
      </div>
    </div>
  );
}
