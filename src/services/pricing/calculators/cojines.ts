import type { BreakdownLine, FabricConsumption } from "@/domain";
import { formatCm, formatMeters } from "@/lib/format";
import { bool, num, str } from "@/services/configurator/schema";
import { type Calculator, type ResolvedFabric, ceil10, cutPlan, fabricLine } from "../types";

export function cushionDims(values: Record<string, unknown>) {
  const shape = str(values.shape, "cuadrado");
  const L = num(values.length, 45);
  if (shape === "cuadrado") return { shape, a: L, b: L, perimeter: 4 * L, area: L * L };
  if (shape === "redondo") {
    const d = num(values.diameter, 40);
    return { shape, a: d, b: d, perimeter: Math.PI * d, area: (Math.PI * d * d) / 4 };
  }
  if (shape === "cilindrico") {
    const d = num(values.diameter, 20);
    const len = num(values.bolsterLength, 50);
    return { shape, a: len, b: d, perimeter: Math.PI * d * 2, area: Math.PI * d * len };
  }
  const W = num(values.width, 30);
  return { shape, a: L, b: W, perimeter: 2 * (L + W), area: L * W };
}

export const cojines: Calculator = ({ values, rules, fabric, prefix }) => {
  const q = Math.max(1, Math.round(num(values.quantity, 2)));
  const dims = cushionDims(values);
  const seam = rules("seamCm", 1.5);
  const selvage = rules("fabric.selvageCm", 2);
  const waste = rules("fabric.wastePct", 8) / 100;
  const thickness = dims.shape === "cilindrico" ? 0 : num(values.thickness);
  const sameBack = values.sameBack === undefined ? true : bool(values.sameBack);
  const lines: BreakdownLine[] = [];
  const consumption: FabricConsumption[] = [];
  const reviewReasons: string[] = [];

  // Piezas a cortar por cojín
  const faceW = dims.shape === "cilindrico" ? Math.PI * dims.b + 2 * seam : dims.b + 2 * seam;
  const faceL = dims.a + 2 * seam;
  const gussetLen = dims.shape === "cilindrico" ? 0 : dims.perimeter + 2 * seam;
  const gussetW = thickness > 0 ? thickness + 2 * seam : 0;

  const metersFor = (rf: ResolvedFabric, faces: number, withGusset: boolean) => {
    let m = cutPlan({ pieceWidthCm: Math.min(faceW, faceL), pieceLengthCm: Math.max(faceW, faceL), rollWidthCm: rf.fabric.rollWidthCm, selvageCm: selvage, wastePct: waste, repeatCm: rf.fabric.patternRepeat?.verticalCm, count: faces }).meters;
    if (withGusset && gussetW > 0) m += cutPlan({ pieceWidthCm: gussetW, pieceLengthCm: Math.min(gussetLen, rf.fabric.rollWidthCm - 2 * selvage), rollWidthCm: rf.fabric.rollWidthCm, selvageCm: selvage, wastePct: waste, count: q * Math.ceil(gussetLen / (rf.fabric.rollWidthCm - 2 * selvage)) }).meters;
    if (dims.shape === "cilindrico") m += cutPlan({ pieceWidthCm: dims.b + 2 * seam, pieceLengthCm: dims.b + 2 * seam, rollWidthCm: rf.fabric.rollWidthCm, selvageCm: selvage, wastePct: waste, count: q * 2 }).meters;
    return ceil10(m);
  };

  const front = fabric("frontFabric");
  let frontMeters = 0;
  if (front) {
    const faces = dims.shape === "cilindrico" ? q : sameBack ? q * 2 : q;
    frontMeters = metersFor(front, faces, true);
    lines.push(fabricLine(`${prefix}front`, sameBack ? "Tela (frente y reverso)" : "Tela frontal", front, frontMeters));
    consumption.push({ fabricId: front.fabric.id, variantId: front.variant.id, meters: frontMeters, orientation: "vertical", seams: 0, wastePct: waste * 100, notes: [`Corte por cara: ${Math.round(faceL)} × ${Math.round(faceW)} cm.`, ...(gussetW ? [`Fuelle de ${thickness} cm.`] : [])] });
  }
  if (!sameBack && dims.shape !== "cilindrico") {
    const back = fabric("backFabric");
    if (back) {
      const m = metersFor(back, q, false);
      lines.push(fabricLine(`${prefix}back`, "Tela del reverso", back, m));
      consumption.push({ fabricId: back.fabric.id, variantId: back.variant.id, meters: m, orientation: "vertical", seams: 0, wastePct: waste * 100, notes: ["Reverso."] });
    }
  }
  if (str(values.piping) === "contraste") {
    const piping = fabric("pipingFabric");
    if (piping) {
      const needed = ((dims.perimeter * (thickness > 0 ? 2 : 1) * q) / 100) * 1.1;
      const usable = (piping.fabric.rollWidthCm - 2 * selvage) / 100;
      const m = Math.max(0.3, ceil10((Math.ceil(needed / usable) * 5) / 100));
      lines.push(fabricLine(`${prefix}piping`, "Tela del vivo (al bies)", piping, m));
      consumption.push({ fabricId: piping.fabric.id, variantId: piping.variant.id, meters: m, orientation: "horizontal", seams: 0, wastePct: 10, notes: ["Tiras al bies de 5 cm."] });
    }
  }
  const base = rules("labor.base", 5900);
  lines.push({ id: `${prefix}labor`, label: "Confección", kind: "labor", quantity: q, unit: "un", unitPrice: base, amount: base * q });
  if (gussetW > 0) {
    const rate = rules("labor.gussetPerMeter", 2400);
    const m = (dims.perimeter / 100) * q;
    lines.push({ id: `${prefix}gusset`, label: "Fuelle", kind: "labor", quantity: Math.round(m * 10) / 10, unit: "m", unitPrice: rate, amount: Math.round(m * rate) });
  }
  if (dims.shape === "cilindrico") {
    const rate = rules("labor.bolster", 3900);
    lines.push({ id: `${prefix}bolster`, label: "Armado cilíndrico", kind: "labor", quantity: q, unit: "un", unitPrice: rate, amount: rate * q });
  }
  const sizeLabel = dims.shape === "redondo" ? `Ø ${formatCm(dims.a)}` : dims.shape === "cilindrico" ? `Ø ${formatCm(dims.b)} × ${formatCm(dims.a)}` : `${formatCm(dims.a)} × ${formatCm(dims.b)}`;
  return {
    lines,
    consumption,
    quantity: q,
    warnings: [],
    reviewReasons,
    results: [
      { label: "Medida terminada", value: sizeLabel, hint: thickness > 0 ? `Fuelle ${formatCm(thickness)}` : undefined },
      { label: "Cantidad", value: `${q} ${q === 1 ? "cojín" : "cojines"}` },
      { label: "Consumo de tela", value: front ? formatMeters(frontMeters) : "—" },
    ],
    metrics: { fixed: q, fabricMeters: frontMeters, linearM: (dims.perimeter / 100) * q, panels: 0, units: q, m2: (dims.area / 10000) * q },
  };
};
