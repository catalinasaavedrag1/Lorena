/** Validación de pasos y configuraciones completas a partir del esquema. */
import type { ConfigValues, ConfiguratorSchema, ConfiguratorStep, Fabric, FabricApplication, FabricChoice, PhotoRef } from "@/domain";
import { evaluate } from "./conditions";
import { isItemStep, list, mergeValues, num, stepVisible, str, visibleFields } from "./schema";

export interface ValidationContext {
  fabrics: Fabric[];
  applications: FabricApplication[];
}

export interface StepValidation {
  /** Errores por campo (bloquean el avance). */
  errors: Record<string, string>;
  /** Advertencias de compatibilidad (no bloquean). */
  warnings: string[];
  valid: boolean;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s()-]{8,}$/;

export const asFabricChoice = (v: unknown): FabricChoice | null => {
  if (v && typeof v === "object" && "fabricId" in v && "variantId" in v) {
    const c = v as FabricChoice;
    return c.fabricId && c.variantId ? c : null;
  }
  return null;
};

export const asPhotos = (v: unknown): PhotoRef[] => (Array.isArray(v) ? (v as PhotoRef[]).filter((p) => p && typeof p === "object" && "mediaId" in p) : []);

/** Motivo por el que una tela no es apta para una aplicación (o null si es apta). */
export function fabricIncompatibility(fabric: Fabric | undefined, applicationId: string | undefined, ctx: ValidationContext): string | null {
  if (!fabric || !applicationId) return null;
  if (!fabric.active) return "Esta tela no está disponible actualmente.";
  if (!fabric.applications.includes(applicationId as never)) {
    const app = ctx.applications.find((a) => a.id === applicationId);
    return `${fabric.name} no está recomendada para ${app?.name.toLowerCase() ?? applicationId}.`;
  }
  const min = ctx.applications.find((a) => a.id === applicationId)?.minAbrasion;
  if (min && fabric.abrasionCycles < min) return `${fabric.name} tiene ${fabric.abrasionCycles.toLocaleString("es-CL")} ciclos Martindale; se recomiendan al menos ${min.toLocaleString("es-CL")}.`;
  return null;
}

export function validateStep(schema: ConfiguratorSchema, step: ConfiguratorStep, values: ConfigValues, ctx: ValidationContext): StepValidation {
  const errors: Record<string, string> = {};
  const warnings: string[] = [];
  if (!stepVisible(step, values)) return { errors, warnings, valid: true };

  for (const field of visibleFields(step, values)) {
    const v = values[field.id];
    switch (field.kind) {
      case "measurement":
      case "number": {
        const empty = v === "" || v == null;
        if (empty) {
          if (field.required) errors[field.id] = "Ingresa un valor.";
          break;
        }
        const n = num(v, NaN);
        if (!Number.isFinite(n)) errors[field.id] = "Ingresa un número válido.";
        else if (field.min != null && n < field.min) errors[field.id] = `El mínimo es ${field.min}${field.unit === "cm" ? " cm" : ""}.`;
        else if (field.max != null && n > field.max) errors[field.id] = `El máximo es ${field.max}${field.unit === "cm" ? " cm" : ""}.`;
        break;
      }
      case "text":
      case "textarea": {
        const s = str(v).trim();
        if (field.required && !s) errors[field.id] = "Este dato es obligatorio.";
        else if (s && field.format === "email" && !EMAIL.test(s)) errors[field.id] = "Ingresa un correo válido.";
        else if (s && field.format === "phone" && !PHONE.test(s)) errors[field.id] = "Ingresa un teléfono válido.";
        else if (field.max && s.length > field.max) errors[field.id] = `Máximo ${field.max} caracteres.`;
        break;
      }
      case "choice":
      case "visual-choice":
        if (field.required && !str(v)) errors[field.id] = "Elige una opción.";
        break;
      case "multi-choice":
        if (field.required && list(v).length === 0) errors[field.id] = "Elige al menos una opción.";
        break;
      case "fabric": {
        const choice = asFabricChoice(v);
        if (!choice) {
          if (field.required) errors[field.id] = "Elige una tela y un color.";
          break;
        }
        const fabric = ctx.fabrics.find((f) => f.id === choice.fabricId);
        if (!fabric) errors[field.id] = "La tela elegida ya no existe.";
        else {
          const problem = fabricIncompatibility(fabric, field.fabricApplication ?? schema.fabricApplication, ctx);
          if (problem) errors[field.id] = problem;
          const variant = fabric.variants.find((x) => x.id === choice.variantId);
          if (!variant) errors[field.id] = "Elige un color disponible.";
          else if (variant.availability === "out_of_stock") warnings.push(`${fabric.name} ${variant.name} está agotada: el plazo puede extenderse ${fabric.restockDays} días.`);
        }
        break;
      }
      case "photos": {
        const photos = asPhotos(v);
        const missing = (field.photoSlots ?? []).filter((s) => s.required && !photos.some((p) => p.slot === s.id));
        if (missing.length) errors[field.id] = `Falta la fotografía: ${missing.map((m) => m.label.toLowerCase()).join(", ")}.`;
        else if (field.required && photos.length === 0) errors[field.id] = "Adjunta al menos una fotografía.";
        break;
      }
      default:
        break;
    }
  }

  for (const rule of schema.rules.filter((r) => r.stepId === step.id)) {
    if (!evaluate(rule.when, values)) continue;
    const left = num(values[rule.left], NaN);
    const right = (typeof rule.right === "number" ? rule.right : num(values[rule.right], NaN)) + (rule.offset ?? 0);
    if (!Number.isFinite(left) || !Number.isFinite(right)) continue;
    const ok = rule.op === "lte" ? left <= right : rule.op === "gte" ? left >= right : rule.op === "lt" ? left < right : left > right;
    if (ok) continue;
    if (rule.severity === "error") errors[rule.left] ??= rule.message;
    else warnings.push(rule.message);
  }

  return { errors, warnings, valid: Object.keys(errors).length === 0 };
}

/** Motivos de revisión manual declarados en el esquema. */
export function quoteReasons(schema: ConfiguratorSchema, values: ConfigValues): string[] {
  return schema.quoteTriggers.filter((t) => evaluate(t.when, values)).map((t) => t.reason);
}

export interface ConfigurationValidation {
  valid: boolean;
  /** Primer paso con errores: índice dentro de los pasos de ítem o de solicitud. */
  firstInvalid?: { stepId: string; itemIndex?: number };
  warnings: string[];
}

export function validateConfiguration(schema: ConfiguratorSchema, items: ConfigValues[], shared: ConfigValues, ctx: ValidationContext): ConfigurationValidation {
  const warnings: string[] = [];
  for (const step of schema.steps) {
    if (step.component) continue;
    if (isItemStep(schema, step)) {
      for (const [index, item] of items.entries()) {
        const res = validateStep(schema, step, mergeValues(shared, item), ctx);
        warnings.push(...res.warnings);
        if (!res.valid) return { valid: false, firstInvalid: { stepId: step.id, itemIndex: index }, warnings };
      }
    } else {
      const values = schema.multiItem ? shared : mergeValues(shared, items[0] ?? {});
      const res = validateStep(schema, step, values, ctx);
      warnings.push(...res.warnings);
      if (!res.valid) return { valid: false, firstInvalid: { stepId: step.id }, warnings };
    }
  }
  return { valid: true, warnings: [...new Set(warnings)] };
}
