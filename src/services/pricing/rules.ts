import type { ConfiguratorId, PricingRuleSet } from "@/domain";

/** Lector de parámetros de cálculo con valor de respaldo. */
export function ruleReader(sets: PricingRuleSet[], id: ConfiguratorId | "global") {
  const set = sets.find((s) => s.id === id);
  return (key: string, fallback: number): number => {
    const rule = set?.rules.find((r) => r.key === key);
    return rule && Number.isFinite(rule.value) ? rule.value : fallback;
  };
}
export type RuleReader = ReturnType<typeof ruleReader>;

/** Lee parámetros globales (IVA, abono, rango de estimación). */
export function globalRules(sets: PricingRuleSet[]) {
  const g = ruleReader(sets, "global");
  return {
    taxRate: g("taxRate", 19) / 100,
    depositPct: g("depositPct", 50) / 100,
    estimateRangePct: g("estimateRangePct", 15) / 100,
    reviewExtraDays: g("reviewExtraDays", 3),
  };
}
