/** Utilidades para recorrer un esquema de configurador. */
import type { ConfigValues, ConfiguratorField, ConfiguratorSchema, ConfiguratorStep, FieldOption } from "@/domain";
import { evaluate } from "./conditions";

export const isItemStep = (schema: ConfiguratorSchema, step: ConfiguratorStep) => schema.multiItem && step.scope === "item";

export function itemSteps(schema: ConfiguratorSchema) {
  return schema.steps.filter((s) => isItemStep(schema, s));
}
export function requestSteps(schema: ConfiguratorSchema) {
  return schema.steps.filter((s) => !isItemStep(schema, s));
}

export function stepVisible(step: ConfiguratorStep, values: ConfigValues) {
  return evaluate(step.visibleIf, values);
}

export function visibleFields(step: ConfiguratorStep, values: ConfigValues): ConfiguratorField[] {
  return step.fields.filter((f) => evaluate(f.visibleIf, values));
}

export function allFields(schema: ConfiguratorSchema): ConfiguratorField[] {
  return schema.steps.flatMap((s) => s.fields);
}

export function findField(schema: ConfiguratorSchema, id: string) {
  return allFields(schema).find((f) => f.id === id);
}

export function findOption(field: ConfiguratorField | undefined, value: unknown): FieldOption | undefined {
  return field?.options?.find((o) => o.value === String(value));
}

function defaultFor(field: ConfiguratorField): unknown {
  if (field.default !== undefined) return Array.isArray(field.default) ? [...field.default] : field.default;
  switch (field.kind) {
    case "multi-choice":
      return [];
    case "toggle":
      return false;
    case "photos":
      return [];
    case "fabric":
      return null;
    case "choice":
    case "visual-choice":
      return field.options?.find((o) => !o.disabled)?.value ?? "";
    default:
      return "";
  }
}

/** Valores iniciales para un ámbito (ítem o solicitud). */
export function defaultValues(schema: ConfiguratorSchema, scope: "item" | "request" | "all" = "all"): ConfigValues {
  const steps = scope === "all" ? schema.steps : scope === "item" ? itemSteps(schema) : requestSteps(schema);
  const values: ConfigValues = {};
  for (const step of steps) for (const field of step.fields) values[field.id] = defaultFor(field);
  return values;
}

/** Valores combinados para evaluar un ítem (compartidos + del ítem). */
export const mergeValues = (shared: ConfigValues, item: ConfigValues): ConfigValues => ({ ...shared, ...item });

/**
 * Aplica un cambio de campo y, si la opción elegida trae `presets`
 * (p. ej. medidas estándar de colchón), los copia a los campos destino.
 */
export function applyChange(schema: ConfiguratorSchema, values: ConfigValues, fieldId: string, value: unknown): ConfigValues {
  const next: ConfigValues = { ...values, [fieldId]: value };
  const option = findOption(findField(schema, fieldId), value);
  if (option?.presets) Object.assign(next, option.presets);
  return next;
}

/** Elimina valores de campos ocultos para no arrastrar datos inconsistentes. */
export function effectiveValues(schema: ConfiguratorSchema, values: ConfigValues, steps = schema.steps): ConfigValues {
  const out: ConfigValues = {};
  for (const step of steps) {
    if (!stepVisible(step, values)) continue;
    for (const field of visibleFields(step, values)) out[field.id] = values[field.id];
  }
  return out;
}

export const num = (v: unknown, fallback = 0) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v.replace(",", ".")) : NaN;
  return Number.isFinite(n) ? n : fallback;
};
export const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : v == null ? fallback : String(v));
export const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
export const bool = (v: unknown) => v === true || v === "true";
