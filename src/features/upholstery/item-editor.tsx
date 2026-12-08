"use client";

import { AlertCircle, ArrowLeft, ArrowRight, Check, Copy, Pencil, Trash2 } from "lucide-react";
import { useMemo, type ReactNode, type Ref } from "react";
import type { ConfigValues, ConfiguratorSchema, ConfiguratorStep, Db, MeasurementProfile, PriceBreakdown } from "@/domain";
import { Button } from "@/components/ui/button";
import { formatCLP } from "@/lib/format";
import { cn } from "@/lib/cn";
import { findOption, itemSteps, list, num, str, stepVisible } from "@/services/configurator/schema";
import { asFabricChoice, asPhotos, validateStep, type ValidationContext } from "@/services/configurator/validation";
import { fabricVariant } from "@/services/fabrics";
import { ErrorSummary, StepFields } from "@/features/configurator/engine/step-fields";
import { ConfiguratorPreview } from "@/features/configurator/previews/configurator-preview";
import { itemDims, itemTitle, type ItemProblem, type UpholsteryItem } from "./lib/quote";

/** Rango referencial compacto. */
export function RangeText({ price, className }: { price: PriceBreakdown; className?: string }) {
  const range = price.range ?? { min: price.total, max: price.total };
  return (
    <span className={cn("tabular-nums", className)}>
      <span className="sr-only">Rango referencial entre </span>
      {formatCLP(range.min)}
      <span aria-hidden> – </span>
      <span className="sr-only"> y </span>
      {formatCLP(range.max)}
    </span>
  );
}

/** Pasos visibles de un mueble. */
export const visibleItemSteps = (schema: ConfiguratorSchema, values: ConfigValues) => itemSteps(schema).filter((s) => stepVisible(s, values));

/** Texto de la tela elegida (o la modalidad: asesoría, tela propia). */
export function fabricText(db: Db, schema: ConfiguratorSchema, values: ConfigValues): string {
  const mode = str(values.fabricMode, "elegir");
  if (mode !== "elegir") return findOption(schema.steps.flatMap((s) => s.fields).find((f) => f.id === "fabricMode"), mode)?.label ?? mode;
  const choice = asFabricChoice(values.fabric);
  const fv = choice ? fabricVariant(db, choice.fabricId, choice.variantId) : undefined;
  return fv ? `${fv.fabric.name} · ${fv.variant.name}` : "Tela por elegir";
}

const worksText = (schema: ConfiguratorSchema, values: ConfigValues) => {
  const field = schema.steps.flatMap((s) => s.fields).find((f) => f.id === "works");
  return list(values.works)
    .map((w) => findOption(field, w)?.label ?? w)
    .join(", ");
};

/** Mueble ya completado (vista compacta con acciones). */
export function ItemCard({
  db,
  schema,
  item,
  index,
  total,
  price,
  problem,
  onEdit,
  onDuplicate,
  onRemove,
}: {
  db: Db;
  schema: ConfiguratorSchema;
  item: UpholsteryItem;
  index: number;
  total: number;
  price: PriceBreakdown;
  problem?: ItemProblem;
  onEdit: (stepId?: string) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const v = item.values;
  const title = itemTitle(v);
  const qty = Math.max(1, Math.round(num(v.quantity, 1)));
  const photos = asPhotos(v.photos).length;
  const dims = itemDims(v);
  const works = worksText(schema, v);
  const problemStep = problem ? schema.steps.find((s) => s.id === problem.stepId) : undefined;
  const titleId = `uph-${item.key}-title`;
  return (
    <li className="rounded-md border border-line bg-surface" aria-labelledby={titleId}>
      <div className="flex gap-4 p-4">
        <div className="w-20 shrink-0 sm:w-24">
          <ConfiguratorPreview schema={schema} values={v} caption={false} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h3 id={titleId} tabIndex={-1} className="scroll-mt-32 font-serif text-lg leading-snug text-ink focus:outline-none lg:scroll-mt-48">
              <span className="mr-1.5 text-ink-faint tabular-nums">{index + 1}.</span>
              {title}
              {qty > 1 && <span className="text-ink-soft"> ×{qty}</span>}
            </h3>
            <p className="text-[13px] text-ink-soft">
              <RangeText price={price} className="font-medium text-ink" /> <span className="text-ink-faint">referencial</span>
            </p>
          </div>
          <p className="mt-0.5 text-[13px] text-ink-soft">{[dims, works].filter(Boolean).join(" · ")}</p>
          <p className="text-[13px] text-ink-soft">
            {fabricText(db, schema, v)} · {photos ? `${photos} ${photos === 1 ? "foto" : "fotos"}` : "sin fotos"}
          </p>
          {problem ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-danger">
              <AlertCircle className="size-3.5 shrink-0" aria-hidden />
              Falta completar: {problemStep?.shortTitle.toLowerCase() ?? "datos"} ({Object.values(problem.errors)[0]})
            </p>
          ) : (
            <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-olive-deep">
              <Check className="size-3.5 shrink-0" aria-hidden />
              Listo para cotizar
            </p>
          )}
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px]">
            <button type="button" onClick={() => onEdit(problem?.stepId)} aria-label={`${problem ? "Completar" : "Editar"} ${title}`} className="inline-flex cursor-pointer items-center gap-1 text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
              <Pencil className="size-3.5" aria-hidden />
              {problem ? "Completar" : "Editar"}
            </button>
            <button type="button" onClick={onDuplicate} aria-label={`Duplicar ${title}`} className="inline-flex cursor-pointer items-center gap-1 text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink">
              <Copy className="size-3.5" aria-hidden />
              Duplicar
            </button>
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Eliminar ${title}`}
              disabled={total <= 1}
              title={total <= 1 ? "La solicitud necesita al menos un mueble" : undefined}
              className="inline-flex cursor-pointer items-center gap-1 text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-danger disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
            >
              <Trash2 className="size-3.5" aria-hidden />
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

/** Editor de un mueble: pasos de ítem del esquema, uno a la vez. */
export function ItemEditor({
  schema,
  ctx,
  item,
  index,
  total,
  stepId,
  attempted,
  onChange,
  onStep,
  onNext,
  onBack,
  bodyRef,
  savedMeasures,
  onUseMeasure,
}: {
  schema: ConfiguratorSchema;
  ctx: ValidationContext;
  item: UpholsteryItem;
  index: number;
  total: number;
  stepId: string;
  attempted: boolean;
  onChange: (fieldId: string, value: unknown) => void;
  onStep: (stepId: string) => void;
  onNext: () => void;
  onBack: () => void;
  bodyRef?: Ref<HTMLDivElement>;
  savedMeasures: MeasurementProfile[];
  onUseMeasure: (profile: MeasurementProfile) => void;
}) {
  const v = item.values;
  const steps = useMemo(() => visibleItemSteps(schema, v), [schema, v]);
  const stepIndex = Math.max(0, steps.findIndex((s) => s.id === stepId));
  const step: ConfiguratorStep = steps[stepIndex]!;
  const validations = useMemo(() => steps.map((s) => validateStep(schema, s, v, ctx)), [steps, schema, v, ctx]);
  const firstInvalid = validations.findIndex((r) => !r.valid);
  const current = validations[stepIndex]!;
  const errors = attempted ? current.errors : {};
  const title = itemTitle(v);
  const prefix = `${item.key}-`;
  const last = stepIndex === steps.length - 1;
  const titleId = `uph-${item.key}-title`;

  let diagramAside: ReactNode = null;
  if (step.diagram && savedMeasures.length) {
    diagramAside = (
      <div className="mt-3">
        <label htmlFor={`${prefix}saved-measures`} className="mb-1 block text-[12px] font-medium text-ink">
          Usar medidas guardadas
        </label>
        <select
          id={`${prefix}saved-measures`}
          defaultValue=""
          onChange={(e) => {
            const m = savedMeasures.find((x) => x.id === e.target.value);
            if (m) onUseMeasure(m);
          }}
          className="h-9 w-full rounded-sm border border-line-strong bg-surface px-2 text-[13px]"
        >
          <option value="">Elegir…</option>
          {savedMeasures.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <li className="rounded-md border border-ink/20 bg-surface shadow-sm" aria-labelledby={titleId}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 pt-4 pb-3 sm:px-5">
        <h3 id={titleId} tabIndex={-1} className="scroll-mt-32 font-serif text-xl leading-snug text-ink focus:outline-none lg:scroll-mt-48">
          <span className="mr-1.5 text-ink-faint tabular-nums">{index + 1}.</span>
          {title}
        </h3>
        <p className="text-[12.5px] text-ink-soft">
          Mueble {index + 1} de {total} · paso {stepIndex + 1} de {steps.length}
        </p>
      </div>
      <nav aria-label={`Pasos de ${title}`} className="overflow-x-auto border-b border-line px-2 sm:px-3">
        <ol className="flex min-w-max gap-0.5">
          {steps.map((s, i) => {
            const active = s.id === step.id;
            const reachable = firstInvalid === -1 || i <= firstInvalid;
            const done = validations[i]?.valid && i < stepIndex;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={active ? "step" : undefined}
                  disabled={!reachable}
                  onClick={() => onStep(s.id)}
                  className={cn(
                    "-mb-px flex cursor-pointer items-center gap-1 border-b-2 px-2.5 py-2.5 text-[13px] whitespace-nowrap transition-colors disabled:cursor-not-allowed",
                    active ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink disabled:text-ink-faint disabled:hover:text-ink-faint",
                  )}
                >
                  <span className="tabular-nums">{i + 1}.</span> {s.shortTitle}
                  {done && <Check className="size-3.5 text-olive-deep" aria-label="completo" />}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      <div ref={bodyRef} className="px-4 py-5 sm:px-5">
        <h4 id={`uph-${item.key}-step`} tabIndex={-1} className="scroll-mt-32 text-[17px] font-medium text-ink focus:outline-none lg:scroll-mt-48">
          {step.title}
        </h4>
        {step.description && <p className="mt-1 text-sm text-ink-soft">{step.description}</p>}
        {step.fields.some((f) => f.kind === "photos") && <p className="mt-1 text-[13px] text-ink-faint">No hacemos análisis automático de imágenes: una persona del taller revisa cada fotografía.</p>}
        {attempted && Object.keys(errors).length > 0 && (
          <div className="mt-4">
            <ErrorSummary step={step} values={v} errors={errors} prefix={prefix} />
          </div>
        )}
        <div className="mt-5">
          <StepFields schema={schema} step={step} values={v} onChange={onChange} errors={errors} prefix={prefix} diagramAside={diagramAside} />
        </div>
        {current.warnings.length > 0 && (
          <ul className="mt-4 space-y-1 text-[13px] text-warning">
            {current.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}
        <div className="mt-6 hidden items-center justify-between gap-3 border-t border-line pt-4 lg:flex">
          <Button variant="ghost" onClick={onBack} disabled={stepIndex === 0}>
            <ArrowLeft aria-hidden /> Anterior
          </Button>
          <Button onClick={onNext}>
            {last ? (
              <>
                <Check aria-hidden /> Guardar mueble
              </>
            ) : (
              <>
                Siguiente: {steps[stepIndex + 1]?.shortTitle} <ArrowRight aria-hidden />
              </>
            )}
          </Button>
        </div>
      </div>
    </li>
  );
}
