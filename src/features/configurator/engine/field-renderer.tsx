"use client";

import type { ReactNode } from "react";
import type { ConfiguratorField, ConfiguratorSchema, FieldOption, PhotoRef, PriceUnit } from "@/domain";
import { Checkbox, ChoiceCards, Switch } from "@/components/ui/choice";
import { FieldMessage, Input, Label, Textarea } from "@/components/ui/field";
import { Badge } from "@/components/ui/feedback";
import { QuantityStepper } from "@/components/ui/misc";
import { PhotoUploader } from "@/components/ui/photo-uploader";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { list, num, str } from "@/services/configurator/schema";
import { asFabricChoice, asPhotos } from "@/services/configurator/validation";
import { OptionIllustration, illustrationKey } from "../illustrations";
import { FabricPicker } from "./fabric-picker";
import { MeasureInput } from "./number-input";

const UNIT_SUFFIX: Record<PriceUnit, string> = {
  fijo: "",
  por_metro: " /m de tela",
  por_metro_lineal: " /m lineal",
  por_pano: " /paño",
  por_unidad: " /un",
  por_m2: " /m²",
};

/** Recargo con IVA para mostrar junto a una opción. */
export function useDeltaLabel() {
  const taxRate = useDb().settings.taxRate;
  return (delta?: number, unit?: PriceUnit) => (delta ? `+${formatCLP(delta * (1 + taxRate))}${UNIT_SUFFIX[unit ?? "fijo"]}` : undefined);
}

export const fieldDomId = (prefix: string, fieldId: string) => `cfg-${prefix}${fieldId}`;

const maxLengthOf = (label: string) => {
  const m = /máx\.?\s*(\d+)/i.exec(label);
  return m ? Number(m[1]) : undefined;
};

export interface FieldRendererProps {
  schema: ConfiguratorSchema;
  field: ConfiguratorField;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
  /** Prefijo de ids (multi-ítem). */
  prefix?: string;
  /** Al enfocar un campo con cota en el diagrama. */
  onFocusKey?: (key: string | undefined) => void;
  /** Texto adicional junto a cada opción (p. ej. costos de logística). */
  optionAside?: (field: ConfiguratorField, option: FieldOption) => ReactNode;
}

/** Renderiza un campo del esquema según su `FieldKind`. */
export function FieldRenderer({ schema, field, value, onChange, error, prefix = "", onFocusKey, optionAside }: FieldRendererProps) {
  const id = fieldDomId(prefix, field.id);
  const msgId = `${id}-msg`;
  const deltaLabel = useDeltaLabel();
  const range = field.min != null && field.max != null && (field.kind === "measurement" || field.kind === "number") ? `Entre ${field.min} y ${field.max}${field.unit === "cm" ? " cm" : ""}.` : undefined;
  const help = [field.help, field.kind === "measurement" ? range : undefined].filter(Boolean).join(" ") || undefined;
  const describedBy = error || help ? msgId : undefined;
  const focusKey = () => onFocusKey?.(field.diagramKey ?? field.id);
  const aside = (o: FieldOption) => optionAside?.(field, o) ?? deltaLabel(o.priceDelta, o.priceUnit);

  switch (field.kind) {
    case "choice":
    case "visual-choice": {
      const visual = field.kind === "visual-choice";
      const withArt = (field.options ?? []).some((o) => illustrationKey(field, o));
      const options = (field.options ?? []).map((o) => ({
        value: o.value,
        disabled: o.disabled,
        label: (
          <>
            {o.label}
            {o.badge && (
              <Badge tone="olive" className="ml-1.5 align-middle">
                {o.badge}
              </Badge>
            )}
          </>
        ),
        description: o.description,
        aside: aside(o),
        media: withArt ? <OptionIllustration name={illustrationKey(field, o)} className={visual ? "h-10 w-14" : "h-8 w-11"} /> : undefined,
      }));
      const n = options.length;
      const hasDescriptions = (field.options ?? []).some((o) => o.description || o.priceDelta);
      const columns = visual ? (n <= 2 ? 2 : 3) : n <= 2 ? 2 : hasDescriptions ? 2 : n === 3 ? 3 : 2;
      return (
        <div role="group" aria-labelledby={`${id}-label`} aria-describedby={describedBy} onFocus={focusKey}>
          <p id={`${id}-label`} className="mb-1.5 text-[13px] font-medium text-ink">
            {field.label}
            {!field.required && <span className="ml-1 font-normal text-ink-faint">(opcional)</span>}
          </p>
          <ChoiceCards value={str(value)} onChange={(v) => onChange(v)} options={options} columns={columns} size="sm" label={field.label} />
          <FieldMessage id={msgId} error={error} help={help} />
        </div>
      );
    }
    case "multi-choice": {
      const selected = list(value);
      return (
        <fieldset aria-describedby={describedBy}>
          <legend className="mb-2 text-[13px] font-medium text-ink">
            {field.label}
            {!field.required && <span className="ml-1 font-normal text-ink-faint">(opcional)</span>}
          </legend>
          <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
            {(field.options ?? []).map((o) => {
              const a = aside(o);
              return (
                <Checkbox
                  key={o.value}
                  id={`${id}-${o.value}`}
                  checked={selected.includes(o.value)}
                  disabled={o.disabled}
                  onCheckedChange={(on) => onChange(on ? [...selected, o.value] : selected.filter((v) => v !== o.value))}
                  label={
                    <>
                      {o.label}
                      {a && <span className="ml-1.5 text-[12px] text-ink-soft">{a}</span>}
                    </>
                  }
                  description={o.description}
                />
              );
            })}
          </div>
          <FieldMessage id={msgId} error={error} help={help} />
        </fieldset>
      );
    }
    case "measurement": {
      const unitText = field.unit === "un" ? "unidades" : "centímetros";
      return (
        <div>
          <Label htmlFor={id} optional={!field.required}>
            {field.label}
            <span className="sr-only"> (en {unitText})</span>
          </Label>
          <MeasureInput id={id} value={value} onChange={onChange} unit={field.unit === "un" ? "un" : "cm"} min={field.min} max={field.max} step={field.step} onFocus={focusKey} invalid={!!error} describedBy={describedBy} placeholder={field.placeholder} />
          {field.options && field.options.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={`Medidas sugeridas para ${field.label.toLowerCase()}`}>
              {field.options.map((o) => {
                const active = num(value, NaN) === Number(o.value);
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange(Number(o.value))}
                    className={cn("h-7 cursor-pointer rounded-full border px-2.5 text-[12.5px] transition-colors", active ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:border-ink-faint")}
                  >
                    {/^\d+$/.test(o.label) ? `${o.label} cm` : o.label}
                  </button>
                );
              })}
            </div>
          )}
          <FieldMessage id={msgId} error={error} help={help} />
        </div>
      );
    }
    case "number": {
      const n = num(value, field.min ?? 0);
      return (
        <div role="group" aria-labelledby={`${id}-label`} aria-describedby={describedBy}>
          <p id={`${id}-label`} className="mb-1.5 text-[13px] font-medium text-ink">
            {field.label}
            {field.unit === "un" && <span className="sr-only"> (en unidades)</span>}
          </p>
          <QuantityStepper value={n} onChange={(v) => onChange(v)} min={field.min ?? 0} max={field.max ?? 99} step={field.step ?? 1} label={field.label} />
          <FieldMessage id={msgId} error={error} help={help ?? (field.min != null && field.max != null ? `Entre ${field.min} y ${field.max}.` : undefined)} />
        </div>
      );
    }
    case "text":
    case "textarea": {
      const max = maxLengthOf(field.label);
      return (
        <div>
          <Label htmlFor={id} optional={!field.required}>
            {field.label}
          </Label>
          {field.kind === "text" ? (
            <Input id={id} value={str(value)} maxLength={max} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={describedBy} autoComplete="off" />
          ) : (
            <Textarea id={id} value={str(value)} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={describedBy} />
          )}
          <FieldMessage id={msgId} error={error} help={help} />
        </div>
      );
    }
    case "toggle": {
      const a = deltaLabel(field.priceDelta, field.priceUnit);
      return (
        <div className="rounded-md border border-line bg-white px-3.5 py-3">
          <Switch
            id={id}
            checked={value === true}
            onCheckedChange={(on) => onChange(on)}
            label={
              <>
                {field.label}
                {a && <span className="ml-1.5 font-normal text-ink-soft">{a}</span>}
              </>
            }
            description={field.help}
          />
          {error && <FieldMessage id={msgId} error={error} />}
        </div>
      );
    }
    case "fabric":
      return <FabricPicker id={id} label={field.label} application={field.fabricApplication ?? schema.fabricApplication} value={asFabricChoice(value)} onChange={(v) => onChange(v)} error={error} describedBy={describedBy} />;
    case "photos":
      return (
        <div id={id} tabIndex={-1} className="focus:outline-none">
          <p className="mb-1 text-[13px] font-medium text-ink">{field.label}</p>
          <PhotoUploader value={asPhotos(value)} onChange={(v: PhotoRef[]) => onChange(v)} slots={field.photoSlots} label={field.label} error={error} />
        </div>
      );
    default:
      return null;
  }
}
