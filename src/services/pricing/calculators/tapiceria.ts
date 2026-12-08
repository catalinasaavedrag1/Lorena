import type { BreakdownLine, FabricConsumption } from "@/domain";
import { formatMeters } from "@/lib/format";
import { list, num, str } from "@/services/configurator/schema";
import type { RuleReader } from "../rules";
import { type Calculator, ceil10, fabricLine } from "../types";

const NOMINAL_WIDTH: Record<string, number> = {
  "sofa-2": 170,
  "sofa-3": 210,
  "sofa-4": 260,
  "sofa-seccional": 290,
  sillon: 85,
  sitial: 80,
  silla: 45,
  "respaldo-cama": 160,
  banqueta: 120,
  otro: 100,
};
export const FURNITURE_LABEL: Record<string, string> = {
  sofa: "Sofá",
  sillon: "Sillón",
  sitial: "Sitial",
  silla: "Silla",
  "respaldo-cama": "Respaldo de cama",
  banqueta: "Banqueta",
  otro: "Mueble",
};

export function upholsteryKey(values: Record<string, unknown>) {
  const furniture = str(values.furniture, "sofa");
  if (furniture !== "sofa") return furniture;
  const size = str(values.sofaSize, "3");
  return size === "seccional" ? "sofa-seccional" : `sofa-${size}`;
}

export const tapiceria: Calculator = ({ values, rules, fabric, prefix, taxRate }) => {
  const key = upholsteryKey(values);
  const qty = Math.max(1, Math.round(num(values.quantity, 1)));
  const width = num(values.totalWidth, NOMINAL_WIDTH[key] ?? 100);
  const scale = Math.min(1.35, Math.max(0.8, width / (NOMINAL_WIDTH[key] ?? width)));
  const works = list(values.works);
  const cushions = Math.max(0, Math.round(num(values.cushions)));
  const lines: BreakdownLine[] = [];
  const consumption: FabricConsumption[] = [];
  const warnings: string[] = [];
  const reviewReasons: string[] = [];
  const label = str(values.label) || `${FURNITURE_LABEL[str(values.furniture, "sofa")] ?? "Mueble"}${key.startsWith("sofa-") ? ` ${key === "sofa-seccional" ? "seccional" : `${key.slice(5)} cuerpos`}` : ""}`;
  const name = (s: string) => (qty > 1 ? `${s} (×${qty})` : s);
  const covers = works.some((w) => ["retapizado-completo", "retapizado-parcial", "restauracion-completa"].includes(w));

  const meters = covers ? ceil10(rules(`meters.${key}`, 6) * scale * (works.includes("retapizado-parcial") && !works.includes("retapizado-completo") ? 0.6 : 1) * qty) : 0;
  const mode = str(values.fabricMode, "elegir");
  if (covers && meters > 0) {
    if (mode === "propia") {
      lines.push({ id: `${prefix}fabric`, label: name(`Tela aportada por el cliente · ${label}`), detail: `Se requieren aprox. ${formatMeters(meters)}`, kind: "fabric", quantity: meters, unit: "m", unitPrice: 0, amount: 0 });
    } else {
      const rf = mode === "elegir" ? fabric("fabric") : null;
      if (rf) {
        lines.push(fabricLine(`${prefix}fabric`, name(`Tela · ${label}`), rf, meters));
        consumption.push({ fabricId: rf.fabric.id, variantId: rf.variant.id, meters, orientation: "vertical", seams: 0, wastePct: 10, notes: ["Consumo referencial; se confirma tras desarmar el mueble."] });
      } else {
        const net = Math.round(rules("default.fabricPerMeter", 24900) / (1 + taxRate));
        lines.push({ id: `${prefix}fabric`, label: name(`Tela referencial · ${label}`), detail: "Valor promedio: la tela se define con asesoría", kind: "fabric", quantity: meters, unit: "m", unitPrice: net, amount: Math.round(net * meters) });
      }
    }
  }

  const factor = works.includes("restauracion-completa") ? rules("work.restauracion-completa", 1.45) : works.includes("retapizado-completo") ? 1 : works.includes("retapizado-parcial") ? rules("work.retapizado-parcial", 0.55) : 0;
  if (factor > 0) {
    const labor = Math.round(rules(`labor.${key}`, 120000) * scale * factor);
    lines.push({ id: `${prefix}labor`, label: name(`Mano de obra · ${label}`), detail: works.includes("restauracion-completa") ? "Restauración completa" : works.includes("retapizado-completo") ? "Retapizado completo" : "Retapizado parcial", kind: "labor", quantity: qty, unit: "un", unitPrice: labor, amount: labor * qty });
  }
  const addon = (id: string, labelText: string, unitPrice: number, count: number) => {
    if (count <= 0) return;
    lines.push({ id: `${prefix}${id}`, label: name(labelText), kind: "other", quantity: count * qty, unit: "un", unitPrice, amount: unitPrice * count * qty });
  };
  const cushionCount = Math.max(1, cushions);
  if (works.includes("cambio-espuma")) addon("foam", "Cambio de espuma", rules("addon.foamPerCushion", 24000), cushionCount);
  if (works.includes("cambio-relleno")) addon("filling", "Renovación de relleno", rules("addon.fillingPerCushion", 18000), cushionCount);
  if (works.includes("renovacion-cojines")) addon("cushions", "Renovación de cojines", rules("addon.cushionRenewal", 15000), cushionCount);
  if (works.includes("reparacion-estructural")) addon("structure", "Reparación estructural", rules("addon.structural", 65000), 1);
  if (list(values.condition).includes("estructura") && !works.includes("reparacion-estructural") && !works.includes("restauracion-completa")) {
    warnings.push(`${label}: indicaste daño en la estructura; es probable que se requiera reparación.`);
    reviewReasons.push("Estructura con daño declarado.");
  }
  if (mode === "asesoria") warnings.push(`${label}: la tela se definirá con asesoría; el valor usa una tela promedio.`);

  return {
    lines,
    consumption,
    quantity: qty,
    warnings,
    reviewReasons,
    results: [{ label, value: covers ? `${formatMeters(meters)} de tela aprox.` : "Sin cambio de tapiz", hint: qty > 1 ? `${qty} unidades` : undefined }],
    metrics: { fixed: qty, fabricMeters: meters, linearM: 0, panels: 0, units: qty, m2: 0 },
  };
};

/** Recargos de la solicitud completa (logística). */
export function upholsteryRequestLines(shared: Record<string, unknown>, rules: RuleReader): BreakdownLine[] {
  const logistics = list(shared.logistics);
  const out: BreakdownLine[] = [];
  if (logistics.includes("retiro-domicilio")) out.push({ id: "log-pickup", label: "Retiro a domicilio", detail: "Referencial: depende de la comuna", kind: "transport", quantity: 1, unit: "servicio", unitPrice: rules("logistics.pickup", 22000), amount: rules("logistics.pickup", 22000) });
  if (logistics.includes("despacho-regreso")) out.push({ id: "log-return", label: "Despacho de regreso", detail: "Referencial: depende de la comuna", kind: "transport", quantity: 1, unit: "servicio", unitPrice: rules("logistics.return", 22000), amount: rules("logistics.return", 22000) });
  if (logistics.includes("visita-tecnica")) out.push({ id: "log-visit", label: "Visita técnica", kind: "service", quantity: 1, unit: "servicio", unitPrice: rules("logistics.visit", 14990), amount: rules("logistics.visit", 14990) });
  return out;
}
