import type { BreakdownLine, FabricConsumption } from "@/domain";
import { formatMeters } from "@/lib/format";
import { num, str } from "@/services/configurator/schema";
import { type Calculator, ceil10, fabricLine } from "../types";

/** Superficie aproximada a cubrir (m²) a partir de las medidas del mueble. */
export function furnitureSurfaceM2(values: Record<string, unknown>) {
  const W = num(values.totalWidth, 200) / 100;
  const H = num(values.totalHeight, 85) / 100;
  const D = num(values.depth, 90) / 100;
  const seatD = num(values.seatDepth, 55) / 100;
  const armH = num(values.armHeight, 60) / 100;
  const armW = num(values.armWidth, 18) / 100;
  const shape = str(values.armShape, "rectos");
  const outer = W * H * 2 + D * armH * 2;
  const seat = W * seatD;
  const arms = shape === "sin-brazos" ? 0 : (armW + armH) * D * 2;
  const cushions = Math.max(0, num(values.cushions));
  const cw = num(values.cushionWidth, 57) / 100;
  const cd = num(values.cushionDepth, 58) / 100;
  const ct = num(values.cushionThickness, 14) / 100;
  const cushionArea = cushions * (2 * cw * cd + 2 * (cw + cd) * ct);
  let area = outer + seat + arms + cushionArea;
  const furniture = str(values.furniture, "sofa-3");
  if (furniture === "seccional-l") area *= 1.35;
  if (furniture === "sofa-u") area *= 1.65;
  return area;
}

export const fundas: Calculator = ({ values, rules, fabric, prefix }) => {
  const furniture = str(values.furniture, "sofa-3");
  const coverType = str(values.coverType, "holgada");
  const modules = ["seccional-l", "sofa-u"].includes(furniture) ? Math.max(2, num(values.modules, 3)) : rules(`modules.${furniture}`, 2);
  const factor = rules(`factor.${coverType}`, 1);
  const waste = rules("fabric.wastePct", 15) / 100;
  const area = furnitureSurfaceM2(values);
  const lines: BreakdownLine[] = [];
  const consumption: FabricConsumption[] = [];
  const warnings: string[] = [];
  const reviewReasons: string[] = [];
  const rf = fabric("fabric");
  let meters = 0;
  if (rf) {
    const usableM = (rf.fabric.rollWidthCm - 4) / 100;
    meters = ceil10((area / usableM) * factor * (1 + waste));
    const repeat = rf.fabric.patternRepeat?.verticalCm ?? 0;
    if (repeat > 0) meters = ceil10(meters * (1 + Math.min(0.25, repeat / 200)));
    lines.push(fabricLine(`${prefix}fabric`, "Tela", rf, meters));
    consumption.push({ fabricId: rf.fabric.id, variantId: rf.variant.id, meters, orientation: "vertical", seams: 0, wastePct: waste * 100, notes: [`Superficie estimada ${area.toFixed(1).replace(".", ",")} m² × factor ${factor.toLocaleString("es-CL")} (${coverType}).`, ...(repeat ? ["Incluye ajuste por calce del diseño."] : [])] });
    if (repeat > 30) warnings.push("Diseños con repetición amplia aumentan el consumo y se calzan en el taller.");
  }
  const W = num(values.totalWidth, 200);
  const D = num(values.depth, 90);
  return {
    lines,
    consumption,
    quantity: 1,
    warnings,
    reviewReasons,
    results: [
      { label: "Superficie a cubrir", value: `${area.toFixed(1).replace(".", ",")} m²`, hint: "Estimación según medidas" },
      { label: "Módulos de confección", value: modules.toLocaleString("es-CL") },
      { label: "Consumo de tela", value: rf ? formatMeters(meters) : "—", hint: "Aproximado: se confirma en el patronaje" },
    ],
    metrics: { fixed: 1, fabricMeters: meters, linearM: (2 * W + 2 * D) / 100, panels: 0, units: modules, m2: area },
  };
};
