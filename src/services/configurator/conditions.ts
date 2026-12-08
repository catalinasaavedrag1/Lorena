import type { Condition, ConfigValues } from "@/domain";

const asNumber = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

/** Evalúa una condición declarativa sobre los valores de una configuración. */
export function evaluate(condition: Condition | undefined, values: ConfigValues): boolean {
  if (!condition) return true;
  if ("all" in condition) return condition.all.every((c) => evaluate(c, values));
  if ("any" in condition) return condition.any.some((c) => evaluate(c, values));
  const actual = values[condition.field];
  const expected = condition.value;
  switch (condition.op) {
    case "eq":
      return actual === expected || (actual != null && expected != null && String(actual) === String(expected));
    case "neq":
      return !(actual === expected || (actual != null && expected != null && String(actual) === String(expected)));
    case "in":
      return Array.isArray(expected) && expected.map(String).includes(String(actual));
    case "nin":
      return !Array.isArray(expected) || !expected.map(String).includes(String(actual));
    case "truthy":
      return Array.isArray(actual) ? actual.length > 0 : Boolean(actual);
    case "falsy":
      return Array.isArray(actual) ? actual.length === 0 : !actual;
    case "includes":
      return Array.isArray(actual) && actual.map(String).includes(String(expected));
    case "gt":
      return asNumber(actual) > asNumber(expected);
    case "gte":
      return asNumber(actual) >= asNumber(expected);
    case "lt":
      return asNumber(actual) < asNumber(expected);
    case "lte":
      return asNumber(actual) <= asNumber(expected);
    default:
      return false;
  }
}
