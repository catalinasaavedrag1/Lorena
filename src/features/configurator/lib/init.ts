/**
 * Estado inicial de un configurador a partir de la URL (config, editar, tela,
 * variante, medida, producto), del borrador local y de los valores por defecto.
 */
import type { CartItem, ConfigValues, ConfiguratorField, ConfiguratorSchema, Db } from "@/domain";
import { applyChange, defaultValues, stepVisible, visibleFields } from "@/services/configurator/schema";
import { fabricIncompatibility } from "@/services/configurator/validation";
import { measurementToValues } from "@/services/customers";
import { fabricById } from "@/services/fabrics";
import { readDraft } from "./drafts";

export interface ConfiguratorParams {
  config?: string | null;
  editar?: string | null;
  tela?: string | null;
  variante?: string | null;
  medida?: string | null;
  producto?: string | null;
}

export interface InitNotice {
  id: string;
  tone: "info" | "success" | "warning";
  title: string;
  text?: string;
  /** Ofrece descartar el borrador y comenzar de nuevo. */
  canRestart?: boolean;
}

export interface ConfiguratorInit {
  values: ConfigValues;
  stepId?: string;
  visited: string[];
  configurationId?: string;
  replaceItemId?: string;
  measurementProfileId?: string;
  source: "new" | "draft" | "config" | "cart";
  notices: InitNotice[];
}

/** Primer campo de tela visible (para preseleccionar telas desde la URL). */
export function firstFabricField(schema: ConfiguratorSchema, values: ConfigValues): ConfiguratorField | undefined {
  for (const step of schema.steps) {
    if (!stepVisible(step, values)) continue;
    const f = visibleFields(step, values).find((x) => x.kind === "fabric");
    if (f) return f;
  }
  return undefined;
}

/** Aplica una tela (y variante) al primer campo de tela si es compatible. */
export function applyFabricParam(db: Db, schema: ConfiguratorSchema, values: ConfigValues, fabricId: string, variantId?: string | null): { values: ConfigValues; notice?: InitNotice } {
  const fabric = fabricById(db, fabricId);
  const field = firstFabricField(schema, values);
  if (!fabric || !field) return { values, notice: { id: "fabric-missing", tone: "warning", title: "No encontramos la tela indicada", text: "Elige una tela compatible en el paso Tela." } };
  const problem = fabricIncompatibility(fabric, field.fabricApplication ?? schema.fabricApplication, { fabrics: db.fabrics, applications: db.fabricApplications });
  if (problem) return { values, notice: { id: "fabric-incompatible", tone: "warning", title: `${fabric.name} no es apta para esta confección`, text: `${problem} Te mostramos sólo telas compatibles.` } };
  const variant = fabric.variants.find((v) => v.id === variantId) ?? fabric.variants.find((v) => v.availability !== "out_of_stock") ?? fabric.variants[0];
  if (!variant) return { values };
  return {
    values: { ...values, [field.id]: { fabricId: fabric.id, variantId: variant.id } },
    notice: { id: "fabric", tone: "success", title: `Tela preseleccionada: ${fabric.name} · ${variant.name}`, text: "Puedes cambiarla en el paso Tela." },
  };
}

const summaryStepId = (schema: ConfiguratorSchema) => schema.steps.find((s) => s.component === "summary")?.id ?? schema.steps[schema.steps.length - 1]?.id;

export function resolveInit(db: Db, cart: CartItem[], schema: ConfiguratorSchema, params: ConfiguratorParams, opts: { useDraft?: boolean } = {}): ConfiguratorInit {
  const base = defaultValues(schema);
  const allIds = schema.steps.map((s) => s.id);
  const notices: InitNotice[] = [];
  let init: ConfiguratorInit = { values: base, visited: [], source: "new", notices };

  if (params.editar) {
    const item = cart.find((i) => i.id === params.editar);
    if (item && item.kind === "configured" && item.configuratorId === schema.id && item.configuration) {
      init = {
        values: { ...base, ...(item.configuration.items[0] ?? {}) },
        stepId: summaryStepId(schema),
        visited: allIds,
        configurationId: item.configurationId,
        replaceItemId: item.id,
        source: "cart",
        notices,
      };
      notices.push({ id: "editing", tone: "info", title: "Estás editando un producto de tu carro", text: "Al confirmar, reemplazaremos el ítem del carro con esta configuración." });
    } else {
      notices.push({ id: "editing-missing", tone: "warning", title: "No encontramos ese producto en tu carro", text: "Puedes configurarlo nuevamente desde aquí." });
    }
  } else if (params.config) {
    const config = db.configurations.find((c) => c.id === params.config);
    if (config && config.configuratorId === schema.id) {
      const editable = config.status === "draft" || config.status === "saved";
      const index = Math.min(Math.max(0, config.stepIndex), schema.steps.length - 1);
      init = {
        values: { ...base, ...(config.items[0] ?? {}) },
        stepId: schema.steps[index]?.id,
        visited: allIds.slice(0, index + 1),
        configurationId: editable ? config.id : undefined,
        measurementProfileId: config.measurementProfileId,
        source: "config",
        notices,
      };
      notices.push(
        editable
          ? { id: "config", tone: "success", title: `Retomaste «${config.name}»`, text: "Los cambios que guardes actualizarán esta configuración." }
          : { id: "config-copy", tone: "info", title: `Partes de «${config.name}»`, text: "Esa configuración ya fue enviada al carro o a cotización; si guardas, se creará una nueva." },
      );
    } else {
      notices.push({ id: "config-missing", tone: "warning", title: "No encontramos la configuración guardada", text: "Puede haberse eliminado o pertenecer a otro configurador." });
    }
  } else if (opts.useDraft !== false) {
    const draft = readDraft(schema.id);
    if (draft) {
      init = {
        values: { ...base, ...(draft.items[0] ?? {}) },
        stepId: draft.stepId,
        visited: draft.visited ?? [],
        configurationId: draft.configurationId,
        source: "draft",
        notices,
      };
      notices.push({ id: "draft", tone: "info", title: "Retomamos tu borrador", text: "Guardamos automáticamente tu avance en este navegador.", canRestart: true });
    }
  }

  // Medidas guardadas
  if (params.medida) {
    const profile = db.measurements.find((m) => m.id === params.medida);
    if (profile && (!schema.measurementKind || profile.kind === schema.measurementKind)) {
      let values = init.values;
      for (const [k, v] of Object.entries(measurementToValues(profile))) {
        if (schema.steps.some((s) => s.fields.some((f) => f.id === k))) values = applyChange(schema, values, k, v);
      }
      init = { ...init, values, measurementProfileId: profile.id };
      notices.push({ id: "measure", tone: "success", title: `Cargamos tus medidas «${profile.name}»`, text: "Revísalas en el paso de medidas antes de continuar." });
    } else {
      notices.push({ id: "measure-missing", tone: "warning", title: "No pudimos cargar esas medidas", text: profile ? "Corresponden a otro tipo de confección." : "El perfil de medidas no existe." });
    }
  }

  // Producto de referencia (tela y color)
  if (params.producto && !params.tela) {
    const product = db.products.find((p) => p.id === params.producto);
    const fabricId = product?.fabricId ?? product?.compatibleFabricIds[0];
    if (product && fabricId) {
      const fabric = fabricById(db, fabricId);
      const colorId = product.variants[0]?.colorId;
      const variantId = fabric?.variants.find((v) => v.colorId === colorId)?.id;
      const res = applyFabricParam(db, schema, init.values, fabricId, variantId);
      init = { ...init, values: res.values };
      if (res.notice) notices.push(res.notice.id === "fabric" ? { ...res.notice, title: `Partimos de «${product.name}»`, text: res.notice.title.replace("Tela preseleccionada: ", "Tela: ") } : res.notice);
    }
  }

  // Tela desde la URL
  if (params.tela) {
    const res = applyFabricParam(db, schema, init.values, params.tela, params.variante);
    init = { ...init, values: res.values };
    if (res.notice) notices.push(res.notice);
  }

  return init;
}
