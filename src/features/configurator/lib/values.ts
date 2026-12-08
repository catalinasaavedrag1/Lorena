/** Formato de valores, especificaciones y representación visual de una configuración. */
import type {
  ConfigValues,
  ConfiguratorField,
  ConfiguratorSchema,
  ConfiguratorStep,
  Db,
  FabricChoice,
  FurnitureType,
  ItemVisual,
  LabelValue,
  MeasurementData,
  PriceBreakdown,
  ProductRender,
} from "@/domain";
import { formatCm, formatNumber } from "@/lib/format";
import { findOption, list, num, str, visibleFields, stepVisible } from "@/services/configurator/schema";
import { asFabricChoice, asPhotos } from "@/services/configurator/validation";
import { configuratorRender } from "@/services/configurator/summary";
import { fabricVariant } from "@/services/fabrics";

/** Texto legible del valor de un campo (null si está vacío o no aplica). */
export function formatFieldValue(db: Db, field: ConfiguratorField, value: unknown): string | null {
  switch (field.kind) {
    case "measurement": {
      const n = num(value, NaN);
      if (!Number.isFinite(n)) return null;
      if (n === 0 && !field.required && (field.min ?? 0) === 0) return null;
      return field.unit === "un" ? formatNumber(n) : formatCm(n);
    }
    case "number": {
      const n = num(value, NaN);
      if (!Number.isFinite(n)) return null;
      return formatNumber(n);
    }
    case "choice":
    case "visual-choice": {
      const o = findOption(field, value);
      return o?.label ?? (str(value) || null);
    }
    case "multi-choice": {
      const labels = list(value).map((v) => findOption(field, v)?.label ?? v);
      return labels.length ? labels.join(", ") : null;
    }
    case "toggle":
      return value === true ? "Sí" : null;
    case "text":
    case "textarea": {
      const s = str(value).trim();
      return s || null;
    }
    case "fabric": {
      const choice = asFabricChoice(value);
      const fv = choice ? fabricVariant(db, choice.fabricId, choice.variantId) : undefined;
      return fv ? `${fv.fabric.name} · ${fv.variant.name}` : null;
    }
    case "photos": {
      const n = asPhotos(value).length;
      return n ? `${n} ${n === 1 ? "fotografía" : "fotografías"}` : null;
    }
    default:
      return null;
  }
}

/** Filas de resumen de un paso (sólo campos visibles con valor). */
export function stepSummary(db: Db, step: ConfiguratorStep, values: ConfigValues): LabelValue[] {
  if (!stepVisible(step, values)) return [];
  return visibleFields(step, values).flatMap((field) => {
    const value = formatFieldValue(db, field, values[field.id]);
    return value ? [{ label: field.kind === "toggle" ? field.label : field.label, value }] : [];
  });
}

/** Primera tela elegida (o null) entre los campos visibles. */
export function primaryFabric(schema: ConfiguratorSchema, values: ConfigValues): FabricChoice | null {
  for (const step of schema.steps) {
    if (!stepVisible(step, values)) continue;
    for (const field of visibleFields(step, values)) {
      if (field.kind !== "fabric") continue;
      const choice = asFabricChoice(values[field.id]);
      if (choice) return choice;
    }
  }
  return null;
}

/** Especificaciones para el carrito y las cotizaciones. */
export function specsFor(db: Db, schema: ConfiguratorSchema, values: ConfigValues, price?: PriceBreakdown, steps: ConfiguratorStep[] = schema.steps): LabelValue[] {
  const fabricSpecs: LabelValue[] = [];
  const other: LabelValue[] = [];
  for (const step of steps) {
    if (step.component || !stepVisible(step, values)) continue;
    for (const field of visibleFields(step, values)) {
      const value = formatFieldValue(db, field, values[field.id]);
      if (!value) continue;
      (field.kind === "fabric" ? fabricSpecs : other).push({ label: field.label, value });
    }
  }
  const results = (price?.results ?? []).map((r) => ({ label: r.label, value: r.value }));
  return [...fabricSpecs, ...results, ...other];
}

/** Render de catálogo que mejor representa la configuración. */
export function renderFor(schema: ConfiguratorSchema, values: ConfigValues): ProductRender {
  switch (schema.previewKind) {
    case "curtain":
      return str(values.style) === "visillo" ? "sheer" : "curtain";
    case "tablecloth":
      return ["redonda", "ovalada"].includes(str(values.shape)) ? "tablecloth-round" : "tablecloth";
    case "bedding":
      return str(values.setType) === "fundas" ? "pillowcase" : "bed-set";
    case "cushion": {
      const shape = str(values.shape);
      return shape === "redondo" ? "cushion-round" : shape === "cilindrico" ? "bolster" : shape === "rectangular" || shape === "personalizado" ? "cushion-rect" : "cushion";
    }
    case "furniture": {
      const furniture = str(values.furniture);
      const cover = str(values.coverType);
      if (cover.startsWith("protector") || cover === "cubretapiz") return "protector";
      if (furniture === "silla") return "chair-cover";
      if (furniture === "sillon" || furniture === "sitial") return "armchair-cover";
      return "sofa-cover";
    }
    case "upholstery":
      return upholsteryRender(str(values.furniture));
    default:
      return configuratorRender(schema);
  }
}

export function upholsteryRender(furniture: string): ProductRender {
  switch (furniture) {
    case "sofa":
      return "sofa";
    case "sillon":
      return "armchair";
    case "sitial":
      return "wingchair";
    case "silla":
      return "chair";
    case "respaldo-cama":
      return "headboard";
    case "banqueta":
      return "cushion-rect";
    default:
      return "armchair";
  }
}

export const NEUTRAL_LOOK = { hex: "#D8CDBB", texture: "lino", pattern: "liso" } as const;

/** Representación visual (render + tela) para el carrito. */
export function visualFor(db: Db, schema: ConfiguratorSchema, values: ConfigValues): ItemVisual {
  const choice = primaryFabric(schema, values);
  const fv = choice ? fabricVariant(db, choice.fabricId, choice.variantId) : undefined;
  return {
    render: renderFor(schema, values),
    hex: fv?.variant.hex ?? NEUTRAL_LOOK.hex,
    accentHex: fv?.variant.accentHex,
    pattern: fv?.fabric.pattern ?? "liso",
    texture: fv?.fabric.texture ?? "lino",
  };
}

/** Nombre corto del configurador ("Cortinas", "Manteles"…). */
export const shortName = (schema: Pick<ConfiguratorSchema, "name">) => schema.name.replace(/\s+a medida$/i, "").replace(/ y .*$/, "");

/** Nombre descriptivo para guardar la configuración. */
export function configurationName(db: Db, schema: ConfiguratorSchema, values: ConfigValues, price?: PriceBreakdown) {
  const custom = str(values.windowName).trim() || str(values.label).trim();
  const first = price?.results[0]?.value;
  return [custom || shortName(schema), first].filter(Boolean).join(" · ");
}

const FURNITURE_TYPES: FurnitureType[] = ["sofa-2", "sofa-3", "sofa-4", "seccional-l", "sofa-u", "chaise-longue", "sillon", "sitial", "silla", "respaldo-cama", "banqueta", "otro"];

/** Perfil de medidas a partir de los valores (para "Guardar medidas"). */
export function measurementFromValues(schema: ConfiguratorSchema, values: ConfigValues): MeasurementData | null {
  const opt = (k: string) => {
    const n = num(values[k], NaN);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  switch (schema.measurementKind) {
    case "window":
      return {
        kind: "window",
        windowWidth: num(values.windowWidth),
        railWidth: num(values.railWidth),
        railToFloor: num(values.railToFloor),
        railToSill: ["alfeizar", "bajo"].includes(str(values.length)) ? opt("railToSill") : undefined,
        panels: Math.max(1, Math.round(num(values.panels, 2))),
        mount: str(values.mount) === "cielo" ? "cielo" : "muro",
      };
    case "table": {
      const shape = str(values.shape, "rectangular") as "rectangular" | "cuadrada" | "redonda" | "ovalada";
      return {
        kind: "table",
        shape,
        length: shape === "cuadrada" ? opt("side") : shape === "redonda" ? undefined : opt("length"),
        width: shape === "cuadrada" ? opt("side") : shape === "redonda" ? undefined : opt("width"),
        diameter: shape === "redonda" ? opt("diameter") : undefined,
        height: num(values.height, 75),
      };
    }
    case "bed":
      return { kind: "bed", preset: str(values.preset, "personalizada"), mattressWidth: num(values.mattressWidth), mattressLength: num(values.mattressLength), mattressHeight: num(values.mattressHeight) };
    case "furniture": {
      const raw = str(values.furniture);
      const furnitureType: FurnitureType = FURNITURE_TYPES.includes(raw as FurnitureType)
        ? (raw as FurnitureType)
        : raw === "sofa"
          ? (`sofa-${["2", "3", "4"].includes(str(values.sofaSize)) ? str(values.sofaSize) : "3"}` as FurnitureType)
          : "otro";
      return {
        kind: "furniture",
        furnitureType,
        totalWidth: num(values.totalWidth),
        totalHeight: num(values.totalHeight),
        depth: num(values.depth),
        seatWidth: opt("seatWidth"),
        seatDepth: opt("seatDepth"),
        backHeight: opt("backHeight"),
        armHeight: opt("armHeight"),
        armWidth: opt("armWidth"),
        cushions: values.cushions != null ? Math.round(num(values.cushions)) : undefined,
        modules: opt("modules"),
      };
    }
    default:
      return null;
  }
}

/** Valores numéricos para las cotas del diagrama de medición. */
export function diagramValues(values: ConfigValues): Record<string, number> {
  const out: Record<string, number> = {};
  const map: Record<string, string> = { mattressWidth: "width", mattressLength: "length", mattressHeight: "height" };
  for (const [k, v] of Object.entries(values)) {
    const n = typeof v === "number" ? v : NaN;
    if (Number.isFinite(n)) out[map[k] ?? k] = n;
  }
  if (typeof values.side === "number") {
    out.length = values.side;
    out.width = values.side;
  }
  if (typeof values.bolsterLength === "number") out.length = values.bolsterLength;
  return out;
}
