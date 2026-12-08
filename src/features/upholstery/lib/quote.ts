/**
 * Lógica del cotizador de tapicería multi-ítem: estado inicial (borrador, URL),
 * títulos y resúmenes por mueble, validación por ítem y armado de la solicitud.
 */
import type { ConfigValues, ConfiguratorSchema, Db, LabelValue, PriceBreakdown, QuoteRequestItem } from "@/domain";
import { LOGISTICS_OPTIONS } from "@/data/vocabulary";
import { formatDate } from "@/lib/format";
import { uid } from "@/lib/ids";
import { applyChange, defaultValues, effectiveValues, itemSteps, list, num, requestSteps, str } from "@/services/configurator/schema";
import { asPhotos, validateStep, type ValidationContext } from "@/services/configurator/validation";
import { measurementToValues } from "@/services/customers";
import { FURNITURE_LABEL } from "@/services/pricing/calculators/tapiceria";
import { readDraft } from "@/features/configurator/lib/drafts";
import { applyFabricParam, type InitNotice } from "@/features/configurator/lib/init";
import { stepSummary } from "@/features/configurator/lib/values";

/** Etapa de los muebles (agrupa los pasos de ítem del esquema). */
export const ITEMS_STAGE = "muebles";

export interface UpholsteryItem {
  /** Clave estable para React y los ids del DOM. */
  key: string;
  values: ConfigValues;
  /** Servicio del catálogo desde el que se inició (si aplica). */
  productId?: string;
}

export interface UpholsteryParams {
  producto?: string | null;
  tela?: string | null;
  variante?: string | null;
  medida?: string | null;
}

export interface UpholsteryExtra {
  comments: string;
  dates: string[];
  timeBand: string;
  paramsKey?: string;
}

export interface UpholsteryInit {
  items: UpholsteryItem[];
  shared: ConfigValues;
  stage: string;
  /** Mueble abierto en el editor y su paso. */
  editing: { key: string; stepId: string } | null;
  extra: UpholsteryExtra;
  nextKey: number;
  source: "new" | "draft";
  notices: InitNotice[];
}

export const TIME_BANDS = [
  { value: "indiferente", label: "Indiferente" },
  { value: "manana", label: "Mañana (9 a 13 h)" },
  { value: "tarde", label: "Tarde (14 a 18 h)" },
] as const;

/** Opciones de logística que requieren una dirección. */
export const NEEDS_ADDRESS = ["retiro-domicilio", "visita-tecnica", "despacho-regreso"];

/** Tipo de mueble del catálogo o de una medida guardada → valores del esquema. */
export function furnitureValues(type: string | undefined): ConfigValues {
  switch (type) {
    case "sofa-2":
    case "sofa-3":
    case "sofa-4":
      return { furniture: "sofa", sofaSize: type.slice(5) };
    case "seccional-l":
    case "sofa-u":
    case "chaise-longue":
      return { furniture: "sofa", sofaSize: "seccional" };
    case "sofa":
    case "sillon":
    case "sitial":
    case "silla":
    case "respaldo-cama":
    case "banqueta":
    case "otro":
      return { furniture: type };
    default:
      return {};
  }
}

/** Nombre del mueble: el que indicó el cliente o el tipo (con tamaño si es sofá). */
export function itemTitle(values: ConfigValues): string {
  const custom = str(values.label).trim();
  if (custom) return custom;
  const furniture = str(values.furniture, "sofa");
  const base = FURNITURE_LABEL[furniture] ?? "Mueble";
  if (furniture !== "sofa") return base;
  const size = str(values.sofaSize, "3");
  return size === "seccional" ? `${base} seccional` : `${base} ${size} cuerpos`;
}

/** Ancho × alto × fondo del mueble. */
export function itemDims(values: ConfigValues): string | null {
  const dims = [values.totalWidth, values.totalHeight, values.depth].map((v) => num(v, NaN)).filter((n) => Number.isFinite(n) && n > 0);
  return dims.length ? `${dims.join(" × ")} cm` : null;
}

/** Valores visibles de un mueble (sin campos ocultos por condiciones). */
export const itemEffective = (schema: ConfiguratorSchema, values: ConfigValues) => effectiveValues(schema, values, itemSteps(schema));

/** Resumen legible de un mueble (todos sus pasos, sin el nombre). */
export function itemSummary(db: Db, schema: ConfiguratorSchema, values: ConfigValues, price?: PriceBreakdown): LabelValue[] {
  // Sin el nombre (ya es el título) ni "Quiero elegir una tela" cuando la tela está indicada.
  const skip = (id: string) => id === "label" || (id === "fabricMode" && str(values.fabricMode, "elegir") === "elegir");
  const rows = itemSteps(schema).flatMap((step) => stepSummary(db, { ...step, fields: step.fields.filter((f) => !skip(f.id)) }, values));
  const results = (price?.results ?? []).map((r) => ({ label: "Tela estimada", value: r.value }));
  return [...rows, ...results];
}

export interface ItemProblem {
  index: number;
  key: string;
  stepId: string;
  errors: Record<string, string>;
}

/** Errores por mueble: primer paso inválido de cada uno. */
export function itemProblems(schema: ConfiguratorSchema, items: UpholsteryItem[], ctx: ValidationContext): ItemProblem[] {
  const steps = itemSteps(schema);
  const out: ItemProblem[] = [];
  items.forEach((item, index) => {
    for (const step of steps) {
      const res = validateStep(schema, step, item.values, ctx);
      if (!res.valid) {
        out.push({ index, key: item.key, stepId: step.id, errors: res.errors });
        break;
      }
    }
  });
  return out;
}

/** Valores por defecto de un mueble nuevo. */
export const newItemValues = (schema: ConfiguratorSchema): ConfigValues => defaultValues(schema, "item");

/** Fecha `AAAA-MM-DD` legible (al mediodía para no cambiar de día por zona horaria). */
export const formatDay = (day: string) => formatDate(`${day}T12:00:00`);

/** Texto de preferencias de coordinación para la solicitud. */
export function preferencesText(extra: Pick<UpholsteryExtra, "dates" | "timeBand">): string | undefined {
  const dates = extra.dates.filter(Boolean);
  const band = TIME_BANDS.find((b) => b.value === extra.timeBand);
  const parts = [dates.length ? `Fechas preferidas: ${dates.map(formatDay).join(", ")}` : "", band && band.value !== "indiferente" ? `Horario: ${band.label}` : ""].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

export const logisticsLabel = (value: string) => LOGISTICS_OPTIONS.find((o) => o.value === value)?.label ?? value;

/** Ítems de la solicitud de cotización (uno por mueble, con su estimación). */
export function buildRequestItems(db: Db, schema: ConfiguratorSchema, items: UpholsteryItem[], prices: PriceBreakdown[]): QuoteRequestItem[] {
  return items.map((item, i) => {
    const values = itemEffective(schema, item.values);
    return {
      id: uid("qri"),
      configuratorId: schema.id,
      productId: item.productId,
      title: itemTitle(values),
      quantity: Math.max(1, Math.round(num(values.quantity, 1))),
      summary: itemSummary(db, schema, values, prices[i]),
      values,
      photos: asPhotos(values.photos),
      estimate: prices[i],
    };
  });
}

const pristine = (schema: ConfiguratorSchema, item: UpholsteryItem) => !item.productId && JSON.stringify(item.values) === JSON.stringify(newItemValues(schema));

/** Valores de un mueble a partir de los parámetros de la URL. */
function itemFromParams(db: Db, schema: ConfiguratorSchema, params: UpholsteryParams, customerId: string | undefined, notices: InitNotice[]): { values: ConfigValues; productId?: string } | null {
  if (!params.producto && !params.tela && !params.medida) return null;
  let values = newItemValues(schema);
  let productId: string | undefined;
  const fieldIds = new Set(itemSteps(schema).flatMap((s) => s.fields.map((f) => f.id)));
  if (params.producto) {
    const product = db.products.find((p) => p.id === params.producto || p.slug === params.producto);
    if (product?.service) {
      productId = product.id;
      values = { ...values, ...furnitureValues(product.service.furniture), works: [product.service.work] };
      notices.push({ id: "product", tone: "info", title: `Cotizas: ${product.name}`, text: "Completamos el tipo de mueble y el trabajo. Puedes ajustarlos." });
    } else notices.push({ id: "product-missing", tone: "warning", title: "No encontramos el servicio indicado", text: "Completa los datos de tu mueble." });
  }
  if (params.medida) {
    const profile = db.measurements.find((m) => m.id === params.medida);
    if (profile && profile.kind === "furniture" && profile.customerId === customerId) {
      const { furniture, ...rest } = measurementToValues(profile);
      values = { ...values, ...Object.fromEntries(Object.entries(rest).filter(([k]) => fieldIds.has(k))), ...furnitureValues(str(furniture)), label: profile.name };
      notices.push({ id: "measure", tone: "success", title: `Usamos tus medidas: ${profile.name}`, text: "Revísalas en el paso Medidas." });
    } else notices.push({ id: "measure-missing", tone: "warning", title: "No encontramos esas medidas", text: "Ingresa las medidas del mueble." });
  }
  if (params.tela) {
    values = applyChange(schema, values, "fabricMode", "elegir");
    const res = applyFabricParam(db, schema, values, params.tela, params.variante);
    values = res.values;
    if (res.notice) notices.push(res.notice);
  }
  return { values, productId };
}

/** Estado inicial: borrador local + parámetros de la URL (producto, tela, medida). */
export function resolveUpholsteryInit(db: Db, schema: ConfiguratorSchema, params: UpholsteryParams, opts: { useDraft?: boolean; customerId?: string } = {}): UpholsteryInit {
  const notices: InitNotice[] = [];
  const firstItemStep = itemSteps(schema)[0]?.id ?? "";
  const stageIds = [ITEMS_STAGE, ...requestSteps(schema).map((s) => s.id)];
  const paramsKey = [params.producto, params.tela, params.variante, params.medida].map((v) => v ?? "").join("|");
  const fromParams = itemFromParams(db, schema, params, opts.customerId, notices);
  const draft = opts.useDraft ? readDraft(schema.id) : null;

  if (draft && draft.items.length) {
    const extra = (draft.extra ?? {}) as Partial<UpholsteryExtra> & { productIds?: Array<string | undefined>; editingStep?: string };
    let items: UpholsteryItem[] = draft.items.map((values, i) => ({ key: `m${i + 1}`, values: { ...newItemValues(schema), ...values }, productId: extra.productIds?.[i] }));
    let stage = draft.stepId && stageIds.includes(draft.stepId) ? draft.stepId : ITEMS_STAGE;
    let editing: UpholsteryInit["editing"] = draft.activeItem != null && items[draft.activeItem] ? { key: items[draft.activeItem]!.key, stepId: extra.editingStep ?? firstItemStep } : null;
    let nextKey = items.length + 1;
    if (fromParams && extra.paramsKey !== paramsKey) {
      const added: UpholsteryItem = { key: `m${nextKey++}`, ...fromParams };
      const replace = items.length === 1 && pristine(schema, items[0]!);
      items = replace ? [added] : [...items, added];
      stage = ITEMS_STAGE;
      editing = { key: added.key, stepId: firstItemStep };
      if (!replace) notices.unshift({ id: "added", tone: "info", title: `Agregamos ${itemTitle(added.values).toLowerCase()} a tu solicitud en curso`, text: `Ahora tiene ${items.length} muebles. Revisa cada uno antes de enviar.`, canRestart: true });
    } else {
      notices.unshift({ id: "draft", tone: "info", title: "Recuperamos tu solicitud en curso", text: `${items.length} ${items.length === 1 ? "mueble guardado" : "muebles guardados"} en este navegador.`, canRestart: true });
    }
    return {
      items,
      shared: { ...defaultValues(schema, "request"), ...draft.shared },
      stage,
      editing,
      extra: { comments: str(extra.comments), dates: list(extra.dates), timeBand: str(extra.timeBand, "indiferente"), paramsKey: fromParams ? paramsKey : extra.paramsKey },
      nextKey,
      source: "draft",
      notices,
    };
  }

  const first: UpholsteryItem = { key: "m1", values: fromParams?.values ?? newItemValues(schema), productId: fromParams?.productId };
  return {
    items: [first],
    shared: defaultValues(schema, "request"),
    stage: ITEMS_STAGE,
    editing: { key: first.key, stepId: firstItemStep },
    extra: { comments: "", dates: [], timeBand: "indiferente", paramsKey: fromParams ? paramsKey : undefined },
    nextKey: 2,
    source: "new",
    notices,
  };
}

/** Datos para el borrador local. */
export function draftPayload(items: UpholsteryItem[], shared: ConfigValues, stage: string, editing: UpholsteryInit["editing"], extra: UpholsteryExtra) {
  const active = editing ? items.findIndex((i) => i.key === editing.key) : -1;
  return {
    items: items.map((i) => i.values),
    shared,
    stepId: stage,
    activeItem: active >= 0 ? active : undefined,
    extra: { ...extra, productIds: items.map((i) => i.productId), editingStep: editing?.stepId },
  };
}

/** La logística elegida requiere una dirección (retiro, visita o despacho). */
export function addressRequired(shared: ConfigValues) {
  return list(shared.logistics).some((l) => NEEDS_ADDRESS.includes(l));
}

/** Fecha local de hoy en formato `AAAA-MM-DD` (usar sólo en manejadores de eventos). */
export function localToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Errores de las fechas preferidas (deben ser posteriores a hoy y distintas). */
export function dateProblems(dates: string[], today: string | null): Record<number, string> {
  const out: Record<number, string> = {};
  dates.forEach((d, i) => {
    if (!d) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) out[i] = "Ingresa una fecha válida.";
    else if (today && d <= today) out[i] = "Elige una fecha a partir de mañana.";
  });
  if (dates[0] && dates[1] && dates[0] === dates[1] && !out[1]) out[1] = "Elige una fecha distinta de la preferida.";
  return out;
}

/** Solicitud sin cambios respecto de los valores por defecto (no se guarda borrador). */
export function isPristine(schema: ConfiguratorSchema, items: UpholsteryItem[], shared: ConfigValues, extra: UpholsteryExtra) {
  return items.length === 1 && pristine(schema, items[0]!) && JSON.stringify(shared) === JSON.stringify(defaultValues(schema, "request")) && !extra.comments.trim() && !extra.dates.some(Boolean);
}
