import type { BreakdownLine, FabricConsumption } from "@/domain";
import { formatCm, formatMeters } from "@/lib/format";
import { bool, num, str } from "@/services/configurator/schema";
import { type Calculator, type ResolvedFabric, ceil10, cutPlan, fabricLine } from "../types";

/** Alto terminado de la cortina según el tipo de largo elegido. */
export function curtainFinishedHeight(values: Record<string, unknown>, belowSillCm = 15): number {
  const override = num(values.finalHeight);
  if (override > 0) return override;
  const railToFloor = num(values.railToFloor, 250);
  const railToSill = num(values.railToSill, 150);
  switch (str(values.length, "piso")) {
    case "alfeizar":
      return railToSill - 1;
    case "bajo":
      return railToSill + belowSillCm;
    case "caida":
      return railToFloor + num(values.puddle, 8);
    default:
      return railToFloor - num(values.floorGap, 1);
  }
}

export const cortinas: Calculator = ({ values, rules, fabric, prefix }) => {
  const rail = num(values.railWidth, 200);
  const panels = Math.max(1, Math.round(num(values.panels, 2)));
  const windows = Math.max(1, Math.round(num(values.windows, 1)));
  const style = str(values.style, "onda");
  const fullness = rules(`fullness.${str(values.fullness, "estandar")}`, 2.2);
  const height = Math.round(curtainFinishedHeight(values, rules("height.belowSillCm", 15)));
  const top = rules("hem.topCm", 15);
  const bottom = rules("hem.bottomCm", 20);
  const side = rules("hem.sideCm", 6);
  const selvage = rules("fabric.selvageCm", 2);
  const waste = rules("fabric.wastePct", 5) / 100;
  const warnings: string[] = [];
  const reviewReasons: string[] = [];
  const lines: BreakdownLine[] = [];
  const consumption: FabricConsumption[] = [];

  const plan = (rf: ResolvedFabric, factor: number) => {
    const panelWidth = (rail * factor) / panels + 2 * side;
    const p = cutPlan({
      pieceWidthCm: panelWidth,
      pieceLengthCm: height + top + bottom,
      rollWidthCm: rf.fabric.rollWidthCm,
      selvageCm: selvage,
      wastePct: waste,
      repeatCm: rf.fabric.patternRepeat?.verticalCm,
      railroadable: rf.fabric.railroadable,
      count: panels,
    });
    // En tela girada el consumo es el ancho total fruncido.
    return { ...p, meters: ceil10(p.meters * windows), panelWidth };
  };

  const main = fabric("fabric");
  let mainMeters = 0;
  let widths = 0;
  if (main) {
    const p = plan(main, fullness);
    mainMeters = p.meters;
    widths = p.widths * windows;
    lines.push(fabricLine(`${prefix}fabric`, "Tela principal", main, mainMeters));
    consumption.push({
      fabricId: main.fabric.id,
      variantId: main.variant.id,
      meters: mainMeters,
      orientation: p.orientation,
      widths,
      cutLengthCm: p.cutLengthCm,
      seams: p.seams * windows,
      wastePct: waste * 100,
      notes: [
        p.orientation === "horizontal" ? "Tela girada: sin uniones verticales." : `${p.widths} ancho(s) de tela por ventana.`,
        ...(main.fabric.patternRepeat ? [`Repetición de diseño de ${main.fabric.patternRepeat.verticalCm} cm considerada en el corte.`] : []),
      ],
    });
    if ((main.fabric.patternRepeat?.verticalCm ?? 0) > rules("limits.maxRepeatCm", 40)) reviewReasons.push("Repetición de diseño amplia: se revisa el calce de paños.");
    if (style === "visillo" && !["translucido", "semitransparente"].includes(main.fabric.transparency)) warnings.push("Para un visillo recomendamos telas translúcidas.");
    if (style === "blackout" && main.fabric.transparency === "translucido") warnings.push("La tela es translúcida: el efecto blackout lo da el forro incluido.");
  }

  if (style === "doble") {
    const sheer = fabric("sheerFabric", "visillos");
    if (sheer) {
      const p = plan(sheer, rules("sheer.fullness", 2.5));
      lines.push(fabricLine(`${prefix}sheer`, "Visillo", sheer, p.meters));
      consumption.push({ fabricId: sheer.fabric.id, variantId: sheer.variant.id, meters: p.meters, orientation: p.orientation, widths: p.widths * windows, cutLengthCm: p.cutLengthCm, seams: p.seams * windows, wastePct: waste * 100, notes: ["Capa de visillo."] });
      widths += p.widths * windows;
    }
  }

  const perWidth = rules("labor.perWidth", 6500);
  const perPanel = rules("labor.perPanel", 4500);
  lines.push({ id: `${prefix}labor-widths`, label: "Costura y unión de anchos", kind: "labor", quantity: widths, unit: "anchos", unitPrice: perWidth, amount: Math.round(widths * perWidth) });
  lines.push({ id: `${prefix}labor-panels`, label: "Armado de paños", kind: "labor", quantity: panels * windows, unit: "paños", unitPrice: perPanel, amount: Math.round(panels * windows * perPanel) });

  if (rail > 450) reviewReasons.push("Ventana sobre 4,5 m.");
  if (bool(values.blackoutLayer) && style === "visillo") warnings.push("El visillo no admite capa blackout.");

  return {
    lines,
    consumption,
    quantity: windows,
    warnings,
    reviewReasons,
    results: [
      { label: "Alto terminado", value: formatCm(height) },
      { label: "Ancho terminado por paño", value: formatCm(Math.round((rail * fullness) / panels)), hint: `Fruncido ×${fullness.toLocaleString("es-CL")}` },
      { label: "Paños", value: `${panels} por ventana` },
      { label: "Consumo de tela", value: formatMeters(mainMeters), hint: windows > 1 ? `Total para ${windows} ventanas` : undefined },
    ],
    metrics: { fixed: windows, fabricMeters: mainMeters, linearM: (rail / 100) * windows, panels: panels * windows, units: windows, m2: ((rail * height) / 10000) * windows },
  };
};
