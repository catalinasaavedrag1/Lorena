import type { CLP, ID, Range } from "./common";
import type { PriceMode } from "./catalog";
import type { ConfiguratorId } from "./configurator";

export type PricingUnit = "CLP" | "CLP/m" | "CLP/m²" | "%" | "cm" | "factor" | "días" | "un";

/** Parámetro editable de una regla de cálculo. */
export interface PricingRule {
  key: string;
  label: string;
  value: number;
  unit: PricingUnit;
  group: string;
  help?: string;
}

export interface PricingRuleSet {
  id: ConfiguratorId | "global";
  name: string;
  description: string;
  rules: PricingRule[];
  updatedAt: string;
}

export type BreakdownKind =
  | "fabric"
  | "lining"
  | "labor"
  | "finish"
  | "accessory"
  | "filling"
  | "service"
  | "transport"
  | "installation"
  | "discount"
  | "other";

export interface BreakdownLine {
  id: string;
  label: string;
  detail?: string;
  kind: BreakdownKind;
  quantity?: number;
  unit?: string;
  unitPrice?: CLP;
  amount: CLP;
}

export interface FabricConsumption {
  fabricId: ID;
  variantId: ID;
  meters: number;
  orientation: "vertical" | "horizontal";
  widths?: number;
  cutLengthCm?: number;
  seams: number;
  wastePct: number;
  notes: string[];
}

export interface PriceBreakdown {
  mode: PriceMode;
  lines: BreakdownLine[];
  /** Neto (sin IVA). */
  net: CLP;
  tax: CLP;
  taxRate: number;
  /** Total con IVA por la cantidad indicada. */
  total: CLP;
  /** Total por unidad (con IVA). */
  unitTotal: CLP;
  quantity: number;
  isEstimate: boolean;
  requiresReview: boolean;
  reviewReasons: string[];
  warnings: string[];
  consumption: FabricConsumption[];
  /** Medidas terminadas u otros resultados técnicos. */
  results: Array<{ label: string; value: string; hint?: string }>;
  leadTime: Range;
  depositPct: number;
  deposit: CLP;
  /** Rango referencial cuando el precio es una estimación. */
  range?: { min: CLP; max: CLP };
}
