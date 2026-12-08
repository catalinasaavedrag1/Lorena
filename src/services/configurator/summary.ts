/** Resúmenes de configuradores para listados (precio "desde" con valores por defecto). */
import type { ConfiguratorId, ConfiguratorSchema, Db, ProductRender } from "@/domain";
import { priceSingle } from "@/services/pricing/engine";
import { defaultValues } from "./schema";

const PREVIEW_RENDER: Record<ConfiguratorSchema["previewKind"], ProductRender> = {
  curtain: "curtain",
  tablecloth: "tablecloth",
  bedding: "bed-set",
  furniture: "sofa-cover",
  cushion: "cushion",
  upholstery: "wingchair",
};

export const configuratorRender = (schema: Pick<ConfiguratorSchema, "previewKind">): ProductRender => PREVIEW_RENDER[schema.previewKind];

/** Precio de referencia con los valores por defecto del esquema (cache por instancia de Db). */
const cache = new WeakMap<Db, Map<ConfiguratorId, { amount: number; mode: string; isEstimate: boolean }>>();
export function configuratorFromPrice(db: Db, schema: ConfiguratorSchema) {
  let map = cache.get(db);
  if (!map) cache.set(db, (map = new Map()));
  const hit = map.get(schema.id);
  if (hit) return hit;
  const breakdown = priceSingle(schema, defaultValues(schema, schema.multiItem ? "item" : "all"), { fabrics: db.fabrics, pricing: db.pricing, applications: db.fabricApplications });
  const result = { amount: breakdown.range?.min ?? breakdown.unitTotal, mode: breakdown.mode, isEstimate: breakdown.isEstimate };
  map.set(schema.id, result);
  return result;
}
