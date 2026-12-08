import type { BreakdownLine, FabricConsumption } from "@/domain";
import { formatCm, formatMeters } from "@/lib/format";
import { num, str } from "@/services/configurator/schema";
import { type Calculator, ceil10, cutPlan, fabricLine } from "../types";

export const sabanas: Calculator = ({ values, rules, fabric, prefix }) => {
  const W = num(values.mattressWidth, 150);
  const L = num(values.mattressLength, 200);
  const H = num(values.mattressHeight, 28);
  const setType = str(values.setType, "juego");
  const sets = Math.max(1, Math.round(num(values.quantity, 1)));
  const fitted = rules("tuck.fittedCm", 15);
  const flat = rules("tuck.flatCm", 25);
  const turn = rules("turnDownCm", 30);
  const selvage = rules("fabric.selvageCm", 2);
  const waste = rules("fabric.wastePct", 4) / 100;
  const hasFitted = setType === "juego" || setType === "ajustable";
  const hasFlat = setType === "juego" || setType === "superior";
  const pillows = setType === "juego" || setType === "fundas" ? Math.max(0, Math.round(num(values.pillowcases, 2))) : 0;
  const [pw, pl] = str(values.pillowSize, "50x70").split("x").map(Number) as [number, number];

  const pieces: Array<{ key: string; label: string; w: number; l: number; count: number; finished: string }> = [];
  if (hasFitted) pieces.push({ key: "fitted", label: "Sábana ajustable", w: W + 2 * H + 2 * fitted, l: L + 2 * H + 2 * fitted, count: sets, finished: `${W} × ${L} × ${H} cm` });
  if (hasFlat) pieces.push({ key: "flat", label: "Sábana superior", w: W + 2 * H + 2 * flat, l: L + H + flat + turn, count: sets, finished: `${Math.round(W + 2 * H + 2 * flat - 8)} × ${Math.round(L + H + flat + turn - 10)} cm` });
  if (pillows > 0) pieces.push({ key: "pillow", label: `Funda de almohada ${pw} × ${pl}`, w: pw * 2 + 4, l: pl + 18, count: pillows * sets, finished: `${pw} × ${pl} cm` });

  const lines: BreakdownLine[] = [];
  const consumption: FabricConsumption[] = [];
  const reviewReasons: string[] = [];
  const warnings: string[] = [];
  const rf = fabric("fabric");
  let meters = 0;
  let seams = 0;
  if (rf) {
    for (const piece of pieces) {
      const p = cutPlan({ pieceWidthCm: Math.min(piece.w, piece.l), pieceLengthCm: Math.max(piece.w, piece.l), rollWidthCm: rf.fabric.rollWidthCm, selvageCm: selvage, wastePct: waste, repeatCm: rf.fabric.patternRepeat?.verticalCm, railroadable: rf.fabric.railroadable, count: piece.count });
      meters += p.meters;
      seams += p.seams;
    }
    meters = ceil10(meters);
    lines.push(fabricLine(`${prefix}fabric`, "Tela", rf, meters));
    consumption.push({
      fabricId: rf.fabric.id,
      variantId: rf.variant.id,
      meters,
      orientation: "vertical",
      seams,
      wastePct: waste * 100,
      notes: [...pieces.map((p) => `${p.label}: corte ${Math.round(p.w)} × ${Math.round(p.l)} cm × ${p.count}`), ...(seams > 0 ? ["La tela es más angosta que la sábana: lleva unión de paños."] : [])],
    });
    if (seams > 0) warnings.push(`El ancho útil de ${rf.fabric.name} obliga a unir paños. Para sábanas recomendamos telas de 280 cm.`);
  }

  for (const piece of pieces) {
    const rate = piece.key === "fitted" ? rules("labor.fitted", 8900) : piece.key === "flat" ? rules("labor.flat", 6500) : rules("labor.pillowcase", 2500);
    lines.push({ id: `${prefix}labor-${piece.key}`, label: `Confección ${piece.label.toLowerCase()}`, kind: "labor", quantity: piece.count, unit: "un", unitPrice: rate, amount: rate * piece.count });
  }
  if (hasFitted && H > 32) {
    const rate = rules("labor.deepPocket", 3900);
    lines.push({ id: `${prefix}deep`, label: "Bolsillo profundo", detail: `Colchón de ${H} cm`, kind: "labor", quantity: sets, unit: "un", unitPrice: rate, amount: rate * sets });
  }
  if (W > 220) reviewReasons.push("Ancho sobre 220 cm.");
  const units = pieces.reduce((a, p) => a + p.count, 0);
  return {
    lines,
    consumption,
    quantity: sets,
    warnings,
    reviewReasons,
    results: [
      { label: "Colchón", value: `${formatCm(W)} × ${formatCm(L)}`, hint: `Altura ${formatCm(H)}` },
      ...pieces.map((p) => ({ label: p.label, value: p.finished, hint: `× ${p.count}` })),
      { label: "Consumo de tela", value: rf ? formatMeters(meters) : "—" },
    ],
    metrics: { fixed: sets, fabricMeters: meters, linearM: 0, panels: 0, units, m2: ((W * L) / 10000) * sets },
  };
};
