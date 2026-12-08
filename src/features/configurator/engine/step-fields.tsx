"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { ConfigValues, ConfiguratorField, ConfiguratorSchema, ConfiguratorStep, FieldOption } from "@/domain";
import { Notice } from "@/components/ui/feedback";
import { cn } from "@/lib/cn";
import { visibleFields } from "@/services/configurator/schema";
import { MeasureDiagram, diagramKindFor } from "../diagrams/measure-diagram";
import { diagramValues } from "../lib/values";
import { FieldRenderer, fieldDomId } from "./field-renderer";

/** Enfoca el primer campo con error dentro de un contenedor. */
export function focusFirstError(container: HTMLElement | null, step: ConfiguratorStep, values: ConfigValues, errors: Record<string, string>, prefix = "") {
  const first = visibleFields(step, values).find((f) => errors[f.id]) ?? (Object.keys(errors)[0] ? { id: Object.keys(errors)[0]! } : undefined);
  if (!first) return;
  const wrapper = (container ?? document).querySelector<HTMLElement>(`[data-field="${prefix}${first.id}"]`);
  const target = wrapper?.querySelector<HTMLElement>('[tabindex="-1"], input:not([type="hidden"]):not([disabled]), button:not([disabled]), select, textarea') ?? document.getElementById(fieldDomId(prefix, first.id));
  target?.focus();
  wrapper?.scrollIntoView?.({ block: "center" });
}

/** Resumen accesible de errores del paso con acceso directo a cada campo. */
export function ErrorSummary({ step, values, errors, prefix = "", container }: { step: ConfiguratorStep; values: ConfigValues; errors: Record<string, string>; prefix?: string; container?: () => HTMLElement | null }) {
  const fields = visibleFields(step, values);
  const entries = Object.entries(errors);
  if (!entries.length) return null;
  return (
    <Notice tone="danger" title={entries.length === 1 ? "Revisa este dato para continuar" : `Revisa estos ${entries.length} datos para continuar`}>
      <ul className="mt-1 space-y-0.5">
        {entries.map(([fieldId, message]) => {
          const field = fields.find((f) => f.id === fieldId);
          return (
            <li key={fieldId}>
              <button
                type="button"
                className="cursor-pointer text-left underline decoration-current/40 underline-offset-2 hover:decoration-current"
                onClick={() => {
                  const wrapper = (container?.() ?? document).querySelector<HTMLElement>(`[data-field="${prefix}${fieldId}"]`);
                  wrapper?.querySelector<HTMLElement>('[tabindex="-1"], input:not([type="hidden"]), button, select, textarea')?.focus();
                }}
              >
                {field ? `${field.label}: ` : ""}
                {message}
              </button>
            </li>
          );
        })}
      </ul>
    </Notice>
  );
}

/**
 * Campos visibles de un paso (con diagrama de medición si el paso lo
 * declara). Reutilizado por el configurador de un ítem y el cotizador
 * multi-ítem de tapicería.
 */
export function StepFields({
  schema,
  step,
  values,
  onChange,
  errors,
  prefix = "",
  optionAside,
  diagramAside,
}: {
  schema: ConfiguratorSchema;
  step: ConfiguratorStep;
  values: ConfigValues;
  onChange: (fieldId: string, value: unknown) => void;
  errors: Record<string, string>;
  prefix?: string;
  optionAside?: (field: ConfiguratorField, option: FieldOption) => ReactNode;
  diagramAside?: ReactNode;
}) {
  const [highlight, setHighlight] = useState<string>();
  const diagram = diagramKindFor(step.diagram);
  const fields = visibleFields(step, values);
  return (
    <div className="space-y-5">
      {diagram && (
        <div className="grid gap-3 rounded-md border border-line bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <MeasureDiagram kind={diagram} values={diagramValues(values)} highlight={highlight} className="max-h-72" />
          <div className="text-[12.5px] leading-snug text-ink-soft sm:w-40">
            <p>Mide con huincha metálica, en centímetros. Al enfocar un campo se destaca su cota.</p>
            <Link href="/guias" className="mt-1.5 inline-block text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
              Ver guías de medición
            </Link>
            {diagramAside}
          </div>
        </div>
      )}
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.id} data-field={`${prefix}${field.id}`} className={cn(field.width === "half" && (field.kind === "measurement" || field.kind === "number" || field.kind === "text") ? "" : "sm:col-span-2")}>
            <FieldRenderer schema={schema} field={field} value={values[field.id]} onChange={(v) => onChange(field.id, v)} error={errors[field.id]} prefix={prefix} onFocusKey={setHighlight} optionAside={optionAside} />
          </div>
        ))}
      </div>
    </div>
  );
}
