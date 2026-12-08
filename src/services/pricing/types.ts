import type { BreakdownLine, ConfigValues, ConfiguratorSchema, Fabric, FabricConsumption, FabricVariant } from "@/domain";
import type { RuleReader } from "./rules";

export interface ResolvedFabric {
  fabric: Fabric;
  variant: FabricVariant;
  /** true si no se eligió tela y se usa la más económica compatible como referencia. */
  isReference: boolean;
  /** Precio neto por metro. */
  netPerMeter: number;
}

export interface CalcInput {
  schema: ConfiguratorSchema;
  values: ConfigValues;
  rules: RuleReader;
  taxRate: number;
  fabric: (fieldId: string, application?: string) => ResolvedFabric | null;
  /** Prefijo para identificadores de línea (multi-ítem). */
  prefix: string;
}

export interface CalcMetrics {
  /** Multiplicador de recargos "fijo" (piezas o ventanas). */
  fixed: number;
  fabricMeters: number;
  linearM: number;
  panels: number;
  units: number;
  m2: number;
}

export interface CalcResult {
  lines: BreakdownLine[];
  consumption: FabricConsumption[];
  results: Array<{ label: string; value: string; hint?: string }>;
  metrics: CalcMetrics;
  quantity: number;
  warnings: string[];
  reviewReasons: string[];
}

export type Calculator = (input: CalcInput) => CalcResult;

export const ceil10 = (m: number) => Math.ceil(m * 10 - 1e-9) / 10;
export const emptyMetrics = (): CalcMetrics => ({ fixed: 1, fabricMeters: 0, linearM: 0, panels: 0, units: 0, m2: 0 });

/** Línea de tela con su consumo. */
export function fabricLine(id: string, label: string, rf: ResolvedFabric, meters: number): BreakdownLine {
  return {
    id,
    label,
    detail: `${rf.fabric.name} · ${rf.variant.name}${rf.isReference ? " (referencial)" : ""}`,
    kind: "fabric",
    quantity: meters,
    unit: "m",
    unitPrice: Math.round(rf.netPerMeter),
    amount: Math.round(rf.netPerMeter * meters),
  };
}

/**
 * Calcula cuántos cortes (anchos de tela) se necesitan para una pieza y el
 * consumo resultante, considerando orillo, repetición de diseño, giro de la
 * tela (railroading) y desperdicio.
 */
export function cutPlan(opts: {
  pieceWidthCm: number;
  pieceLengthCm: number;
  rollWidthCm: number;
  selvageCm: number;
  wastePct: number;
  repeatCm?: number;
  railroadable?: boolean;
  count?: number;
}) {
  const usable = Math.max(10, opts.rollWidthCm - 2 * opts.selvageCm);
  const count = Math.max(1, opts.count ?? 1);
  const repeat = opts.repeatCm && opts.repeatCm > 0 ? opts.repeatCm : 0;
  const roundRepeat = (len: number) => (repeat ? Math.ceil(len / repeat) * repeat : len);
  // Cabe a lo ancho del rollo.
  if (opts.pieceWidthCm <= usable) {
    const perRow = Math.max(1, Math.floor(usable / opts.pieceWidthCm));
    const rows = Math.ceil(count / perRow);
    const cm = rows * roundRepeat(opts.pieceLengthCm);
    return { orientation: "vertical" as const, widths: rows, seams: 0, cutLengthCm: roundRepeat(opts.pieceLengthCm), meters: ceil10((cm / 100) * (1 + opts.wastePct)), usable };
  }
  // Tela girada: el largo de la pieza va a lo ancho del rollo.
  if (opts.railroadable && opts.pieceLengthCm <= usable) {
    const cm = count * opts.pieceWidthCm;
    return { orientation: "horizontal" as const, widths: count, seams: 0, cutLengthCm: opts.pieceWidthCm, meters: ceil10((cm / 100) * (1 + opts.wastePct)), usable };
  }
  // Unión de paños.
  const widthsPerPiece = Math.ceil(opts.pieceWidthCm / usable);
  const cutLength = roundRepeat(opts.pieceLengthCm);
  const widths = widthsPerPiece * count;
  return { orientation: "vertical" as const, widths, seams: (widthsPerPiece - 1) * count, cutLengthCm: cutLength, meters: ceil10(((widths * cutLength) / 100) * (1 + opts.wastePct)), usable };
}

export type { ConfigValues };
