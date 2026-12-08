import type { BreakdownLine, FabricConsumption } from "@/domain";
import { formatCm, formatMeters } from "@/lib/format";
import { bool, num, str } from "@/services/configurator/schema";
import { type Calculator, ceil10, cutPlan, fabricLine } from "../types";

/** Medidas terminadas del mantel: mesa + 2 × caída (180 × 90 con caída 25 → 230 × 140). */
export function tableclothFinished(values: Record<string, unknown>) {
  const shape = str(values.shape, "rectangular");
  const drop = num(values.drop, 25);
  if (shape === "redonda") {
    const d = num(values.diameter, 120) + 2 * drop;
    return { shape, length: d, width: d, drop };
  }
  if (shape === "cuadrada") {
    const s = num(values.side, 90) + 2 * drop;
    return { shape, length: s, width: s, drop };
  }
  return { shape, length: num(values.length, 180) + 2 * drop, width: num(values.width, 90) + 2 * drop, drop };
}

export function perimeterCm(shape: string, length: number, width: number) {
  if (shape === "redonda") return Math.PI * length;
  if (shape === "ovalada") {
    const a = length / 2;
    const b = width / 2;
    return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  }
  return 2 * (length + width);
}

export const manteles: Calculator = ({ values, rules, fabric, prefix }) => {
  const fin = tableclothFinished(values);
  const qty = Math.max(1, Math.round(num(values.quantity, 1)));
  const edge = str(values.edge, "dobladillo-doble");
  const hem = edge === "flecos" ? rules("hem.fringeCm", 1.5) : rules("hem.perSideCm", 5);
  const cutL = fin.length + 2 * hem;
  const cutW = fin.width + 2 * hem;
  const selvage = rules("fabric.selvageCm", 1.5);
  const waste = rules("fabric.wastePct", 4) / 100;
  const lines: BreakdownLine[] = [];
  const consumption: FabricConsumption[] = [];
  const warnings: string[] = [];
  const reviewReasons: string[] = [];
  const perimeter = perimeterCm(fin.shape, fin.length, fin.width);

  const rf = fabric("fabric");
  let meters = 0;
  let seams = 0;
  if (rf) {
    const p = cutPlan({ pieceWidthCm: Math.min(cutL, cutW), pieceLengthCm: Math.max(cutL, cutW), rollWidthCm: rf.fabric.rollWidthCm, selvageCm: selvage, wastePct: waste, repeatCm: rf.fabric.patternRepeat?.verticalCm, railroadable: rf.fabric.railroadable, count: qty });
    meters = p.meters;
    seams = p.seams;
    lines.push(fabricLine(`${prefix}fabric`, qty > 1 ? `Tela para ${qty} manteles` : "Tela del mantel", rf, meters));
    consumption.push({
      fabricId: rf.fabric.id,
      variantId: rf.variant.id,
      meters,
      orientation: p.orientation,
      widths: p.widths,
      cutLengthCm: p.cutLengthCm,
      seams,
      wastePct: waste * 100,
      notes: [
        `Corte por mantel: ${Math.round(cutL)} × ${Math.round(cutW)} cm (incluye ${hem} cm de margen por lado).`,
        seams > 0 ? "Requiere unión de paños: se ubica un paño central y dos laterales para que la costura no quede al centro." : "Sin uniones.",
      ],
    });
    if (seams > 0) warnings.push("El mantel supera el ancho útil del rollo y lleva uniones laterales.");
  }

  const base = rules("labor.base", 8900);
  lines.push({ id: `${prefix}labor`, label: "Confección del mantel", kind: "labor", quantity: qty, unit: "un", unitPrice: base, amount: base * qty });
  const perimM = (perimeter / 100) * qty;
  const perimRate = rules("labor.perimeterPerMeter", 900);
  lines.push({ id: `${prefix}perimeter`, label: "Remate perimetral", kind: "labor", quantity: Math.round(perimM * 10) / 10, unit: "m", unitPrice: perimRate, amount: Math.round(perimM * perimRate) });
  if (seams > 0) {
    const seamRate = rules("labor.seam", 3500);
    lines.push({ id: `${prefix}seams`, label: "Unión de paños", kind: "labor", quantity: seams, unit: "costuras", unitPrice: seamRate, amount: seams * seamRate });
  }

  // Complementos
  const usable = rf ? rf.fabric.rollWidthCm - 2 * selvage : 140;
  const extraMeters: number[] = [];
  const napkins = Math.max(0, Math.round(num(values.napkins)));
  if (napkins > 0) {
    const size = num(values.napkinSize, 45) + 2 * 2;
    const perRow = Math.max(1, Math.floor(usable / size));
    const m = ceil10(((Math.ceil(napkins / perRow) * size) / 100) * (1 + waste));
    extraMeters.push(m);
    const rate = rules("napkin.labor", 1900);
    lines.push({ id: `${prefix}napkins`, label: `Servilletas ${num(values.napkinSize, 45)} × ${num(values.napkinSize, 45)} cm`, detail: `${formatMeters(m)} de tela`, kind: "accessory", quantity: napkins, unit: "un", unitPrice: rate, amount: napkins * rate + (rf ? Math.round(rf.netPerMeter * m) : 0) });
  }
  if (bool(values.runner)) {
    const tableLength = fin.length - 2 * fin.drop;
    const runnerLen = tableLength + 2 * rules("runner.overhangCm", 20) + 2 * hem;
    const m = ceil10((runnerLen / 100) * (1 + waste));
    extraMeters.push(m);
    const rate = rules("runner.labor", 6900);
    lines.push({ id: `${prefix}runner`, label: `Camino de mesa ${rules("runner.widthCm", 40)} × ${Math.round(runnerLen - 2 * hem)} cm`, detail: `${formatMeters(m)} de tela`, kind: "accessory", quantity: 1, unit: "un", unitPrice: rate, amount: rate + (rf ? Math.round(rf.netPerMeter * m) : 0) });
  }
  const placemats = Math.max(0, Math.round(num(values.placemats)));
  if (placemats > 0) {
    const w = 50 + 4;
    const perRow = Math.max(1, Math.floor(usable / w));
    const m = ceil10(((Math.ceil(placemats / perRow) * (35 + 4)) / 100) * (1 + waste));
    extraMeters.push(m);
    const rate = rules("placemat.labor", 2400);
    lines.push({ id: `${prefix}placemats`, label: "Individuales 35 × 50 cm", detail: `${formatMeters(m)} de tela`, kind: "accessory", quantity: placemats, unit: "un", unitPrice: rate, amount: placemats * rate + (rf ? Math.round(rf.netPerMeter * m) : 0) });
  }
  const totalMeters = ceil10(meters + extraMeters.reduce((a, b) => a + b, 0));
  if (rf && extraMeters.length && consumption[0]) {
    consumption[0].meters = totalMeters;
    consumption[0].notes.push(`Incluye ${formatMeters(totalMeters - meters)} para complementos.`);
  }
  if (Math.max(fin.length, fin.width) > rules("limits.maxFinishedCm", 420)) reviewReasons.push("Mantel de gran formato: se revisa el corte.");

  const shapeLabel = fin.shape === "redonda" ? `Ø ${formatCm(fin.length)}` : `${formatCm(fin.length)} × ${formatCm(fin.width)}`;
  return {
    lines,
    consumption,
    quantity: qty,
    warnings,
    reviewReasons,
    results: [
      { label: "Medida terminada", value: shapeLabel, hint: `Mesa + 2 × caída de ${fin.drop} cm` },
      { label: "Medida de corte", value: `${Math.round(cutL)} × ${Math.round(cutW)} cm`, hint: "Incluye márgenes de dobladillo" },
      { label: "Consumo de tela", value: formatMeters(totalMeters), hint: qty > 1 ? `Para ${qty} manteles${extraMeters.length ? " y complementos" : ""}` : extraMeters.length ? "Incluye complementos" : undefined },
    ],
    metrics: { fixed: qty, fabricMeters: meters, linearM: perimM, panels: 0, units: qty, m2: ((fin.length * fin.width) / 10000) * qty },
  };
};
