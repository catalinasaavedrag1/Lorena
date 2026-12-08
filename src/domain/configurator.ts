import type { ID, ISODateTime, Range } from "./common";
import type { FabricApplicationId } from "./fabric";
import type { BreakdownKind, PriceBreakdown } from "./pricing";
import type { MeasurementKind } from "./customer";

export type ConfiguratorId = "cortinas" | "manteles" | "sabanas" | "fundas" | "cojines" | "tapiceria";

export type FieldKind =
  | "choice"
  | "visual-choice"
  | "multi-choice"
  | "measurement"
  | "number"
  | "text"
  | "textarea"
  | "toggle"
  | "fabric"
  | "photos";

export type ConditionOp = "eq" | "neq" | "in" | "nin" | "truthy" | "falsy" | "gt" | "gte" | "lt" | "lte" | "includes";

export type Condition =
  | { field: string; op: ConditionOp; value?: string | number | boolean | Array<string | number> }
  | { all: Condition[] }
  | { any: Condition[] };

/**
 * Unidad de un recargo:
 * - fijo: una vez por pieza/ventana configurada
 * - por_metro: por metro de tela principal consumida
 * - por_metro_lineal: por metro de la dimensión principal (ancho del riel, perímetro del mantel o cojín)
 * - por_pano: por paño de cortina
 * - por_unidad: por unidad base (módulo de sofá, pieza, cojín)
 * - por_m2: por m² de superficie terminada
 */
export type PriceUnit = "fijo" | "por_metro" | "por_metro_lineal" | "por_pano" | "por_unidad" | "por_m2";

export interface FieldOption {
  value: string;
  label: string;
  description?: string;
  /** Clave de ilustración (ver features/configurator/illustrations). */
  icon?: string;
  priceDelta?: number;
  priceUnit?: PriceUnit;
  badge?: string;
  disabled?: boolean;
  /** Valores por defecto que aplica la opción (p. ej. medidas estándar). */
  presets?: Record<string, number>;
}

export interface PhotoSlot {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
}

export interface ConfiguratorField {
  id: string;
  kind: FieldKind;
  label: string;
  help?: string;
  required?: boolean;
  options?: FieldOption[];
  unit?: "cm" | "un";
  min?: number;
  max?: number;
  step?: number;
  default?: string | number | boolean | string[];
  placeholder?: string;
  visibleIf?: Condition;
  /** Diagrama SVG asociado (ver components/measure). */
  diagram?: string;
  /** Resaltado en el diagrama al enfocar el campo. */
  diagramKey?: string;
  photoSlots?: PhotoSlot[];
  fabricApplication?: FabricApplicationId;
  width?: "half" | "full";
  /** Validación de formato para campos de texto. */
  format?: "email" | "phone";
  /** Recargo para campos de tipo toggle. */
  priceDelta?: number;
  priceUnit?: PriceUnit;
}

export interface ConfiguratorStep {
  id: string;
  title: string;
  shortTitle: string;
  description?: string;
  /** item: se repite por cada mueble/pieza (solicitudes múltiples). */
  scope?: "item" | "request";
  diagram?: string;
  visibleIf?: Condition;
  /** Paso especial con componente propio (datos de contacto o resumen). */
  component?: "contact" | "summary";
  /** Categoría de los recargos de este paso en el desglose de precio. */
  priceKind?: BreakdownKind;
  fields: ConfiguratorField[];
}

export interface CompatibilityRule {
  id: string;
  stepId: string;
  when?: Condition;
  left: string;
  op: "lte" | "gte" | "lt" | "gt";
  /** Otro campo o un valor fijo. */
  right: string | number;
  offset?: number;
  message: string;
  severity: "error" | "warning";
}

export interface QuoteTrigger {
  id: string;
  when: Condition;
  reason: string;
}

export type PreviewKind = "curtain" | "tablecloth" | "bedding" | "furniture" | "cushion" | "upholstery";

export interface ConfiguratorSchema {
  id: ConfiguratorId;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  /** Producto base del catálogo que representa la confección en el carrito. */
  productId?: ID;
  fabricApplication: FabricApplicationId;
  previewKind: PreviewKind;
  measurementKind?: MeasurementKind;
  multiItem: boolean;
  steps: ConfiguratorStep[];
  rules: CompatibilityRule[];
  quoteTriggers: QuoteTrigger[];
  leadTime: Range;
  active: boolean;
  version: number;
  updatedAt: ISODateTime;
}

/** Valores de una configuración (campo → valor). */
export type ConfigValues = Record<string, unknown>;

export type ConfigurationStatus = "draft" | "saved" | "in_cart" | "quoted" | "ordered";

export interface ProductConfiguration {
  id: ID;
  configuratorId: ConfiguratorId;
  schemaVersion: number;
  customerId?: ID;
  name: string;
  items: ConfigValues[];
  shared: ConfigValues;
  stepIndex: number;
  status: ConfigurationStatus;
  price?: PriceBreakdown;
  measurementProfileId?: ID;
  quoteId?: ID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
