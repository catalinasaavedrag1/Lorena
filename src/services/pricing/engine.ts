/**
 * Motor central de precios para configuraciones a medida y solicitudes de
 * servicio. Combina:
 *  1. una calculadora específica por configurador (consumo de tela, mano de obra),
 *  2. recargos declarados en el esquema (opciones con `priceDelta` y `priceUnit`),
 *  3. parámetros editables (reglas de precio) e IVA.
 * Las estimaciones complejas nunca se presentan como precio final.
 */
import type {
  BreakdownLine,
  ConfigValues,
  ConfiguratorId,
  ConfiguratorSchema,
  ConfiguratorStep,
  Fabric,
  FabricApplication,
  PriceBreakdown,
  PricingRuleSet,
} from "@/domain";
import { formatCLP, formatNumber } from "@/lib/format";
import { findOption, isItemStep, list, mergeValues, stepVisible, visibleFields } from "@/services/configurator/schema";
import { asFabricChoice, fabricIncompatibility, quoteReasons } from "@/services/configurator/validation";
import { cojines } from "./calculators/cojines";
import { cortinas } from "./calculators/cortinas";
import { fundas } from "./calculators/fundas";
import { manteles } from "./calculators/manteles";
import { sabanas } from "./calculators/sabanas";
import { tapiceria, upholsteryRequestLines } from "./calculators/tapiceria";
import { globalRules, ruleReader } from "./rules";
import type { CalcMetrics, CalcResult, Calculator, ResolvedFabric } from "./types";

const CALCULATORS: Record<ConfiguratorId, Calculator> = { cortinas, manteles, sabanas, fundas, cojines, tapiceria };

export interface PricingData {
  fabrics: Fabric[];
  pricing: PricingRuleSet[];
  applications: FabricApplication[];
}

const UNIT_TEXT: Record<string, string> = { por_metro: "m de tela", por_metro_lineal: "m lineal", por_pano: "paño(s)", por_unidad: "un", por_m2: "m²", fijo: "un" };

function metricFor(unit: string | undefined, m: CalcMetrics) {
  switch (unit) {
    case "por_metro":
      return m.fabricMeters;
    case "por_metro_lineal":
      return m.linearM;
    case "por_pano":
      return m.panels;
    case "por_unidad":
      return m.units;
    case "por_m2":
      return m.m2;
    default:
      return m.fixed;
  }
}

/** Recargos declarados en las opciones de los pasos indicados. */
function surcharges(steps: ConfiguratorStep[], values: ConfigValues, metrics: CalcMetrics, prefix: string): BreakdownLine[] {
  const out: BreakdownLine[] = [];
  for (const step of steps) {
    if (!stepVisible(step, values)) continue;
    for (const field of visibleFields(step, values)) {
      const add = (label: string, delta: number | undefined, unit: string | undefined, key: string) => {
        if (!delta) return;
        const qty = metricFor(unit, metrics);
        if (qty <= 0) return;
        const amount = Math.round(delta * qty);
        out.push({
          id: `${prefix}${field.id}-${key}`,
          label,
          detail: unit && unit !== "fijo" ? `${formatNumber(qty, 2)} ${UNIT_TEXT[unit]} × ${formatCLP(delta)}` : qty > 1 ? `${qty} × ${formatCLP(delta)}` : undefined,
          kind: step.priceKind ?? "finish",
          quantity: Math.round(qty * 100) / 100,
          unit: UNIT_TEXT[unit ?? "fijo"],
          unitPrice: delta,
          amount,
        });
      };
      const v = values[field.id];
      if (field.kind === "toggle") {
        if (v === true) add(field.label, field.priceDelta, field.priceUnit, "on");
      } else if (field.kind === "multi-choice") {
        for (const value of list(v)) {
          const o = findOption(field, value);
          if (o) add(`${field.label}: ${o.label}`, o.priceDelta, o.priceUnit, o.value);
        }
      } else if (field.kind === "choice" || field.kind === "visual-choice") {
        const o = findOption(field, v);
        if (o) add(`${field.label}: ${o.label}`, o.priceDelta, o.priceUnit, o.value);
      }
    }
  }
  return out;
}

/** La tela compatible más económica, usada como referencia antes de elegir. */
export function referenceFabric(data: PricingData, application: string): Fabric | undefined {
  const ctx = { fabrics: data.fabrics, applications: data.applications };
  return data.fabrics
    .filter((f) => f.active && !fabricIncompatibility(f, application, ctx))
    .sort((a, b) => a.pricePerMeter - b.pricePerMeter)[0];
}

export function priceConfiguration(schema: ConfiguratorSchema, items: ConfigValues[], shared: ConfigValues, data: PricingData): PriceBreakdown {
  const g = globalRules(data.pricing);
  const rules = ruleReader(data.pricing, schema.id);
  const calc = CALCULATORS[schema.id];
  const lines: BreakdownLine[] = [];
  const consumption: PriceBreakdown["consumption"] = [];
  const results: PriceBreakdown["results"] = [];
  const warnings: string[] = [];
  const reviewReasons: string[] = [];
  let usedReference = false;
  let restockDays = 0;
  let quantity = 0;

  const itemList = schema.multiItem ? items : [items[0] ?? {}];
  const itemStepList = schema.multiItem ? schema.steps.filter((s) => isItemStep(schema, s)) : schema.steps;

  itemList.forEach((item, index) => {
    const values = mergeValues(shared, item);
    const prefix = schema.multiItem ? `i${index}-` : "";
    const resolve = (fieldId: string, application?: string): ResolvedFabric | null => {
      const field = schema.steps.flatMap((s) => s.fields).find((f) => f.id === fieldId);
      const app = application ?? field?.fabricApplication ?? schema.fabricApplication;
      const choice = asFabricChoice(values[fieldId]);
      let fabric = choice ? data.fabrics.find((f) => f.id === choice.fabricId) : undefined;
      let variant = fabric?.variants.find((v) => v.id === choice?.variantId);
      let isReference = false;
      if (!fabric || !variant) {
        fabric = referenceFabric(data, app);
        variant = fabric?.variants.find((v) => v.availability !== "out_of_stock") ?? fabric?.variants[0];
        isReference = true;
        if (fabric) usedReference = true;
      }
      if (!fabric || !variant) return null;
      if (!isReference && variant.availability === "out_of_stock") restockDays = Math.max(restockDays, fabric.restockDays);
      return { fabric, variant, isReference, netPerMeter: fabric.pricePerMeter / (1 + g.taxRate) };
    };
    const res: CalcResult = calc({ schema, values, rules, taxRate: g.taxRate, fabric: resolve, prefix });
    lines.push(...res.lines, ...surcharges(itemStepList, values, res.metrics, prefix));
    consumption.push(...res.consumption);
    results.push(...res.results);
    warnings.push(...res.warnings);
    reviewReasons.push(...res.reviewReasons, ...quoteReasons(schema, values));
    quantity += res.quantity;
  });

  if (schema.multiItem) {
    const reqSteps = schema.steps.filter((s) => !isItemStep(schema, s));
    lines.push(...surcharges(reqSteps, shared, { fixed: 1, fabricMeters: 0, linearM: 0, panels: 0, units: 1, m2: 0 }, "req-"));
    if (schema.id === "tapiceria") lines.push(...upholsteryRequestLines(shared, rules));
  }

  const net = Math.round(lines.reduce((sum, l) => sum + l.amount, 0));
  const tax = Math.round(net * g.taxRate);
  const total = net + tax;
  const uniqueReasons = [...new Set(reviewReasons)];
  const requiresReview = uniqueReasons.length > 0;
  const mode = schema.id === "tapiceria" || requiresReview ? "reference" : "calculated";
  if (usedReference && schema.id !== "tapiceria") warnings.unshift("Precio calculado con la tela compatible más económica. Elige tu tela para ver el valor exacto.");
  const extraDays = (requiresReview ? g.reviewExtraDays : 0) + restockDays;
  const rangePct = schema.id === "tapiceria" ? rules("rangePct", 20) / 100 : g.estimateRangePct;
  const round1000 = (n: number) => Math.round(n / 1000) * 1000;
  return {
    mode,
    lines,
    net,
    tax,
    taxRate: g.taxRate,
    total,
    unitTotal: quantity > 0 ? Math.round(total / quantity) : total,
    quantity: Math.max(1, quantity),
    isEstimate: mode !== "calculated" || usedReference,
    requiresReview,
    reviewReasons: uniqueReasons,
    warnings: [...new Set(warnings)],
    consumption,
    results,
    leadTime: { min: schema.leadTime.min + extraDays, max: schema.leadTime.max + extraDays },
    depositPct: g.depositPct,
    deposit: Math.round(total * g.depositPct),
    range: mode === "reference" ? { min: round1000(total * (1 - rangePct)), max: round1000(total * (1 + rangePct)) } : undefined,
  };
}

/** Atajo para configuradores de un solo ítem. */
export function priceSingle(schema: ConfiguratorSchema, values: ConfigValues, data: PricingData) {
  return priceConfiguration(schema, [values], {}, data);
}
