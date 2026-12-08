"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Bookmark, ChevronUp, Ruler, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { CartItem, ConfiguratorSchema, ConfiguratorStep } from "@/domain";
import { Button, buttonClass } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { Select } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import { Accordion } from "@/components/ui/disclosure";
import { StepProgress } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { useCurrentCustomer, useHydrated } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDays } from "@/lib/format";
import { addConfiguredToCart } from "@/services/cart";
import { saveConfiguration } from "@/services/configurations";
import { effectiveValues } from "@/services/configurator/schema";
import { asPhotos, validateConfiguration, validateStep } from "@/services/configurator/validation";
import { measurementToValues, measurementsOf } from "@/services/customers";
import { priceSingle } from "@/services/pricing/engine";
import { ConfiguratorPreview } from "../previews/configurator-preview";
import { clearDraft, writeDraft } from "../lib/drafts";
import type { ConfiguratorInit } from "../lib/init";
import { configurationName, measurementFromValues, specsFor, stepSummary, visualFor } from "../lib/values";
import { isReference, PriceAmount, PriceBreakdownView, PriceHeadline, ResultsList } from "./price-panel";
import { QuoteRequestDialog } from "./quote-request-dialog";
import { SaveMeasurementDialog } from "./save-measurement-dialog";
import { ErrorSummary, StepFields, focusFirstError } from "./step-fields";
import { useConfiguratorState } from "./use-configurator";

/**
 * Motor de configuración guiado por esquema (un ítem). Escritorio: vista
 * previa fija a la izquierda y pasos en secuencia a la derecha con resumen
 * de lo elegido. Móvil: paso a paso con barra de progreso y CTA inferior fija.
 */
export function ConfiguratorEngine({ schema, init, onRestart }: { schema: ConfiguratorSchema; init: ConfiguratorInit; onRestart: () => void }) {
  const router = useRouter();
  const customer = useCurrentCustomer();
  const hydrated = useHydrated();
  const st = useConfiguratorState(schema, init);
  const { db, ctx, data, values, steps, index, current, validation, effective, price } = st;
  const [configurationId, setConfigurationId] = useState(init.configurationId);
  const replaceItemId = init.replaceItemId;
  const [announce, setAnnounce] = useState("");
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [measureOpen, setMeasureOpen] = useState(false);
  const [added, setAdded] = useState<CartItem | null>(null);
  const [notices, setNotices] = useState(init.notices);
  const [adding, setAdding] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const headings = useRef<Record<string, HTMLHeadingElement | null>>({});
  const lastStep = useRef(init.stepId ?? schema.steps[0]?.id);

  const isSummary = current.component === "summary";
  const showErrors = !!st.attempted[current.id];
  const errors = showErrors ? validation.errors : {};
  const reviewing = price.requiresReview;
  const measurementData = measurementFromValues(schema, effective);

  // Foco y anuncio al cambiar de paso.
  useEffect(() => {
    if (lastStep.current === st.stepId) return;
    lastStep.current = st.stepId;
    const h = headings.current[st.stepId];
    h?.focus({ preventScroll: true });
    h?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  }, [st.stepId]);

  // Autoguardado del borrador local (no al editar un ítem del carro).
  useEffect(() => {
    if (replaceItemId) return;
    const t = setTimeout(() => writeDraft(schema.id, { items: [values], shared: {}, stepId: st.stepId, visited: st.visited, configurationId }), 400);
    return () => clearTimeout(t);
  }, [schema.id, values, st.stepId, st.visited, configurationId, replaceItemId]);

  const goTo = (step: ConfiguratorStep) => {
    if (!st.visited.includes(step.id)) return;
    st.setStepId(step.id);
    const i = steps.findIndex((s) => s.id === step.id);
    setAnnounce(`Paso ${i + 1} de ${steps.length}: ${step.title}`);
  };

  const next = () => {
    const res = validateStep(schema, current, values, ctx);
    if (!res.valid) {
      st.setAttempted((a) => ({ ...a, [current.id]: true }));
      const n = Object.keys(res.errors).length;
      setAnnounce(`No puedes continuar: ${n === 1 ? "hay 1 dato" : `hay ${n} datos`} por revisar en ${current.title}.`);
      requestAnimationFrame(() => focusFirstError(containerRef.current, current, values, res.errors));
      return false;
    }
    const target = steps[index + 1];
    if (!target) return true;
    st.setVisited((v) => (v.includes(target.id) ? v : [...v, target.id]));
    st.setStepId(target.id);
    setAnnounce(`Paso ${index + 2} de ${steps.length}: ${target.title}`);
    return true;
  };

  const back = () => {
    const target = steps[index - 1];
    if (target) goTo(target);
  };

  const persist = (status: "draft" | "saved" | "in_cart", p = price) =>
    saveConfiguration({
      id: configurationId,
      configuratorId: schema.id,
      name: configurationName(db, schema, effective, p),
      items: [values],
      shared: {},
      stepIndex: Math.max(0, schema.steps.findIndex((s) => s.id === current.id)),
      status,
      price: p,
      customerId: customer?.id,
      measurementProfileId: init.measurementProfileId,
    });

  /** Valida todo y devuelve false (llevando al primer paso con errores) si algo falla. */
  const ensureValid = () => {
    const res = validateConfiguration(schema, [values], {}, ctx);
    if (res.valid) return true;
    const stepId = res.firstInvalid?.stepId;
    const step = steps.find((s) => s.id === stepId);
    if (step) {
      st.setAttempted((a) => ({ ...a, [step.id]: true }));
      st.setStepId(step.id);
      setAnnounce(`Falta completar ${step.title}.`);
      const errs = validateStep(schema, step, values, ctx).errors;
      setTimeout(() => focusFirstError(containerRef.current, step, values, errs), 50);
    }
    toast.error("Faltan datos por completar", step ? `Revisa el paso ${step.title}.` : undefined);
    return false;
  };

  const addToCart = () => {
    const eff = effectiveValues(schema, values);
    const p = priceSingle(schema, eff, data);
    if (p.requiresReview) {
      setQuoteOpen(true);
      return;
    }
    if (!ensureValid()) return;
    setAdding(true);
    const cfg = persist("in_cart", p);
    const res = addConfiguredToCart({
      configuratorId: schema.id,
      configurationId: cfg.id,
      title: schema.name,
      items: [eff],
      shared: {},
      price: p,
      specs: specsFor(db, schema, eff, p),
      visual: visualFor(db, schema, eff),
      productId: schema.productId,
      replaceItemId,
    });
    setAdding(false);
    if (!res.ok) {
      toast.error("No pudimos agregarlo al carro", res.error);
      return;
    }
    clearDraft(schema.id);
    if (replaceItemId) {
      toast({ title: "Actualizamos tu carro", description: schema.name });
      router.push("/carrito");
      return;
    }
    setConfigurationId(undefined);
    setAdded(res.item ?? null);
    setAnnounce(`${schema.name} agregado al carro.`);
    toast({ title: "Agregado al carro", description: `${schema.name} · ${formatCLP(p.total)}`, action: { label: "Ver carro", href: "/carrito" } });
  };

  const saveForLater = () => {
    const cfg = persist("saved");
    setConfigurationId(cfg.id);
    toast({
      title: "Configuración guardada",
      description: customer ? "La encontrarás en Mi cuenta → Configuraciones." : "Quedó guardada en este navegador. Ingresa a tu cuenta para verla en Mi cuenta.",
      action: { label: "Ver configuraciones", href: "/mi-cuenta/configuraciones" },
    });
  };

  const primaryLabel = isSummary ? (reviewing ? "Solicitar cotización" : replaceItemId ? "Guardar cambios en el carro" : "Agregar al carro") : "Continuar";
  const primaryAction = () => {
    if (!isSummary) next();
    else if (reviewing) {
      if (ensureValid()) setQuoteOpen(true);
    } else addToCart();
  };

  const savedMeasures = hydrated && customer && schema.measurementKind ? measurementsOf(db, customer.id, schema.measurementKind) : [];

  const stepHeading = (step: ConfiguratorStep, i: number) => (
    <h2
      ref={(el) => {
        headings.current[step.id] = el;
      }}
      tabIndex={-1}
      className="scroll-mt-32 font-serif lg:scroll-mt-48 text-[22px] leading-tight text-ink focus:outline-none"
    >
      <span className="mr-2 text-ink-faint tabular-nums">{i + 1}.</span>
      {step.title}
    </h2>
  );

  const summaryRows = (
    <div className="divide-y divide-line">
      {steps
        .filter((s) => !s.component)
        .map((s) => {
          const rows = stepSummary(db, s, values);
          return (
            <section key={s.id} className="py-3" aria-labelledby={`sum-${s.id}`}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 id={`sum-${s.id}`} className="text-[13px] font-medium tracking-wide text-ink-soft uppercase">
                  {s.title}
                </h3>
                {st.visited.includes(s.id) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSummaryOpen(false);
                      goTo(s);
                    }}
                    className="cursor-pointer text-[13px] text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep"
                  >
                    Editar<span className="sr-only"> {s.title.toLowerCase()}</span>
                  </button>
                )}
              </div>
              {rows.length ? (
                <dl className="mt-1.5 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[minmax(0,12rem)_1fr]">
                  {rows.map((r) => (
                    <div key={r.label} className="contents">
                      <dt className="text-ink-soft">{r.label}</dt>
                      <dd className="text-ink">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-1 text-sm text-ink-faint">Sin datos.</p>
              )}
            </section>
          );
        })}
    </div>
  );

  const reviewNotice = reviewing && (
    <Notice tone="warning" title="Esta configuración requiere revisión técnica">
      <ul className="mt-1 list-disc space-y-0.5 pl-4">
        {price.reviewReasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="mt-1.5">No es posible agregarla al carro con un precio automático: solicita una cotización y te enviaremos un presupuesto.</p>
    </Notice>
  );

  const summaryPanel = (
    <div className="space-y-6">
      {reviewNotice}
      {added && !replaceItemId && (
        <Notice
          tone="success"
          title="Agregado al carro"
          action={
            <div className="flex flex-col gap-1.5 sm:flex-row">
              <Link href="/carrito" className={buttonClass("primary", "sm")}>
                Ver carro
              </Link>
              <Button size="sm" variant="secondary" onClick={onRestart}>
                Configurar otra
              </Button>
            </div>
          }
        >
          Cada configuración se agrega como un producto distinto. Puedes seguir ajustando y agregar otra variante.
        </Notice>
      )}
      {summaryRows}
      <div>
        <h3 className="mb-2 text-[13px] font-medium tracking-wide text-ink-soft uppercase">Medidas y consumo calculados</h3>
        <ResultsList price={price} />
      </div>
      <div>
        <h3 className="mb-1 text-[13px] font-medium tracking-wide text-ink-soft uppercase">Desglose del precio estimado</h3>
        <PriceBreakdownView price={price} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {reviewing ? (
          <Button size="lg" onClick={primaryAction}>
            Solicitar cotización
          </Button>
        ) : (
          <Button size="lg" onClick={addToCart} loading={adding}>
            <ShoppingBag aria-hidden />
            {replaceItemId ? "Guardar cambios en el carro" : "Agregar al carro"}
          </Button>
        )}
        <Button size="lg" variant="secondary" onClick={saveForLater}>
          <Bookmark aria-hidden /> Guardar configuración
        </Button>
        {hydrated && customer && measurementData && (
          <Button size="lg" variant="ghost" onClick={() => setMeasureOpen(true)}>
            <Ruler aria-hidden /> Guardar medidas
          </Button>
        )}
      </div>
      <p className="text-[12px] text-ink-faint">
        {reviewing ? "Al solicitar la cotización vinculamos esta configuración a tu solicitud." : `Al pagar se cobra un abono de ${Math.round(price.depositPct * 100)} % y el saldo antes del despacho. Plazo estimado: ${formatDays(price.leadTime)}.`} Tienda demostrativa: no se realizan cobros reales.
      </p>
    </div>
  );

  const stepPanel = (step: ConfiguratorStep) => (
    <div className="space-y-5">
      {step.description && <p className="text-sm leading-relaxed text-ink-soft">{step.description}</p>}
      {showErrors && <ErrorSummary step={step} values={values} errors={errors} container={() => containerRef.current} />}
      {step.component === "summary" ? (
        summaryPanel
      ) : (
        <StepFields
          schema={schema}
          step={step}
          values={values}
          onChange={st.change}
          errors={errors}
          diagramAside={
            savedMeasures.length > 0 ? (
              <div className="mt-3">
                <label htmlFor="cfg-saved-measures" className="mb-1 block text-[12px] font-medium text-ink">
                  Usar medidas guardadas
                </label>
                <Select
                  id="cfg-saved-measures"
                  className="h-9 text-[13px]"
                  defaultValue=""
                  onChange={(e) => {
                    const m = savedMeasures.find((x) => x.id === e.target.value);
                    if (!m) return;
                    st.replaceValues(Object.fromEntries(Object.entries(measurementToValues(m)).filter(([k]) => schema.steps.some((s) => s.fields.some((f) => f.id === k)))));
                    setAnnounce(`Cargamos las medidas ${m.name}.`);
                    toast.info("Medidas cargadas", m.name);
                  }}
                >
                  <option value="">Elegir…</option>
                  {savedMeasures.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null
          }
        />
      )}
      {!step.component && validation.warnings.length > 0 && (
        <Notice tone="warning" title="Revisa antes de continuar">
          <ul className="list-disc pl-4">
            {validation.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Notice>
      )}
      {!step.component && (
        <div className="hidden items-center justify-between gap-3 pt-1 lg:flex">
          {index > 0 ? (
            <Button variant="ghost" onClick={back}>
              <ArrowLeft aria-hidden /> Atrás
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            {step.diagram && hydrated && customer && measurementData && (
              <Button variant="secondary" onClick={() => setMeasureOpen(true)}>
                <Ruler aria-hidden /> Guardar medidas
              </Button>
            )}
            <Button onClick={next}>
              Continuar <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div ref={containerRef} className="pb-32 lg:pb-16">
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      {notices.length > 0 && (
        <div className="mb-6 space-y-2">
          {notices.map((n) => (
            <Notice
              key={n.id}
              tone={n.tone}
              title={n.title}
              action={
                n.canRestart ? (
                  <Button size="sm" variant="secondary" onClick={onRestart}>
                    Empezar de nuevo
                  </Button>
                ) : (
                  <button type="button" onClick={() => setNotices((all) => all.filter((x) => x.id !== n.id))} className="cursor-pointer text-[13px] text-ink-soft underline underline-offset-4 hover:text-ink">
                    Ocultar
                  </button>
                )
              }
            >
              {n.text}
            </Notice>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-12 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,32rem)]">
        {/* Vista previa */}
        <aside aria-label="Vista previa y precio" className="lg:sticky lg:top-[10.5rem] lg:self-start">
          <ConfiguratorPreview schema={schema} values={effective} className="mx-auto max-w-md lg:max-w-none" svgClassName="max-h-[40vh] lg:max-h-[44vh]" />
          <div className="mt-5 hidden space-y-4 lg:block">
            <PriceHeadline price={price} />
            {price.warnings.length > 0 && (
              <ul className="space-y-1 text-[13px] text-ink-soft">
                {price.warnings.map((w) => (
                  <li key={w}>· {w}</li>
                ))}
              </ul>
            )}
            <ResultsList price={price} className="border-t border-line pt-4" />
            <Accordion className="border-t border-line" items={[{ id: "desglose", title: "Ver desglose del precio", content: <PriceBreakdownView price={price} /> }]} />
          </div>
        </aside>

        {/* Pasos */}
        <section aria-label={`Configurar ${schema.name.toLowerCase()}`} className="min-w-0">
          <div className="mb-5 lg:hidden">
            <p className="mb-2 text-[13px] text-ink-soft">
              Paso {index + 1} de {steps.length} · <span className="font-medium text-ink">{current.shortTitle}</span>
            </p>
            <StepProgress steps={steps.map((s) => ({ id: s.id, label: s.shortTitle, disabled: !st.visited.includes(s.id) }))} current={index} onStep={(i) => goTo(steps[i]!)} />
          </div>
          <ol className="lg:border-t lg:border-line">
            {steps.map((step, i) => {
              const active = step.id === current.id;
              const visited = st.visited.includes(step.id);
              if (active)
                return (
                  <li key={step.id} aria-current="step" className="lg:border-b lg:border-line lg:py-6">
                    <div className="mb-4">{stepHeading(step, i)}</div>
                    {stepPanel(step)}
                  </li>
                );
              const rows = visited && !step.component ? stepSummary(db, step, values) : [];
              return (
                <li key={step.id} className="hidden border-b border-line lg:block">
                  <div className="flex items-start justify-between gap-4 py-4">
                    <div className="min-w-0">
                      <p className={cn("text-[15px]", visited ? "font-medium text-ink" : "text-ink-faint")}>
                        <span className="mr-2 text-ink-faint tabular-nums">{i + 1}.</span>
                        {step.title}
                      </p>
                      {rows.length > 0 && <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-soft">{rows.map((r) => r.value).join(" · ")}</p>}
                    </div>
                    {visited && (
                      <button type="button" onClick={() => goTo(step)} className="shrink-0 cursor-pointer text-[13px] text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
                        {step.component ? "Ver" : "Editar"}
                        <span className="sr-only"> {step.title.toLowerCase()}</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      {/* Barra inferior fija (móvil) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lift backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          {index > 0 && (
            <button type="button" onClick={back} aria-label="Paso anterior" className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-line-strong text-ink">
              <ArrowLeft className="size-4" aria-hidden />
            </button>
          )}
          <button type="button" onClick={() => setSummaryOpen(true)} className="min-w-0 flex-1 cursor-pointer text-left" aria-haspopup="dialog">
            <span className="flex items-center gap-1 text-[11.5px] text-ink-soft">
              {isReference(price) ? "Referencial" : "Total estimado"} <ChevronUp className="size-3" aria-hidden />
            </span>
            <PriceAmount price={price} size="md" className="truncate text-[15px] leading-tight" />
            <span className="sr-only">Ver resumen y desglose</span>
          </button>
          <Button onClick={primaryAction} loading={adding} className="shrink-0">
            {primaryLabel}
          </Button>
        </div>
      </div>

      <Sheet open={summaryOpen} onOpenChange={setSummaryOpen} side="bottom" title="Resumen de tu configuración">
        <div className="space-y-5 px-5 py-4">
          <PriceHeadline price={price} />
          {reviewNotice}
          <ResultsList price={price} />
          {summaryRows}
          <PriceBreakdownView price={price} />
        </div>
      </Sheet>

      <QuoteRequestDialog
        open={quoteOpen}
        onOpenChange={setQuoteOpen}
        schema={schema}
        values={effective}
        price={price}
        specs={specsFor(db, schema, effective, price)}
        photos={asPhotos(effective.photos)}
        ensureConfiguration={() => {
          const cfg = persist("draft");
          setConfigurationId(cfg.id);
          return cfg.id;
        }}
        onSubmitted={() => {
          clearDraft(schema.id);
          setConfigurationId(undefined);
        }}
      />
      {customer && measurementData && (
        <SaveMeasurementDialog
          open={measureOpen}
          onOpenChange={setMeasureOpen}
          customerId={customer.id}
          data={measurementData}
          defaultName={String(values.windowName || "") || schema.name.replace(/\s+a medida$/i, "")}
          defaultRoom={String(values.room ?? "")}
        />
      )}
    </div>
  );
}
