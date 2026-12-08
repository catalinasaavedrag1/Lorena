/** Configuraciones guardadas (borradores para retomar, enviadas a carrito o cotización). */
import type { ConfigValues, ConfiguratorId, ConfigurationStatus, Db, PriceBreakdown, ProductConfiguration } from "@/domain";
import { uid } from "@/lib/ids";
import { entity, getDb, upsertEntity } from "@/store/db-store";

export const configurationById = (db: Db, id: string | undefined) => db.configurations.find((c) => c.id === id);
export const configurationsOf = (db: Db, customerId: string | undefined) =>
  db.configurations.filter((c) => (customerId ? c.customerId === customerId : !c.customerId)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export function saveConfiguration(input: {
  id?: string;
  configuratorId: ConfiguratorId;
  name: string;
  items: ConfigValues[];
  shared: ConfigValues;
  stepIndex: number;
  status?: ConfigurationStatus;
  price?: PriceBreakdown;
  customerId?: string;
  measurementProfileId?: string;
}): ProductConfiguration {
  const db = getDb();
  const now = new Date().toISOString();
  const existing = input.id ? configurationById(db, input.id) : undefined;
  const schema = db.configurators.find((s) => s.id === input.configuratorId);
  const config: ProductConfiguration = {
    id: existing?.id ?? input.id ?? uid("cfg"),
    configuratorId: input.configuratorId,
    schemaVersion: schema?.version ?? 1,
    customerId: input.customerId ?? existing?.customerId,
    name: input.name,
    items: structuredClone(input.items),
    shared: structuredClone(input.shared),
    stepIndex: input.stepIndex,
    status: input.status ?? existing?.status ?? "draft",
    price: input.price,
    measurementProfileId: input.measurementProfileId ?? existing?.measurementProfileId,
    quoteId: existing?.quoteId,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  upsertEntity("configurations", config);
  return config;
}

export function setConfigurationStatus(id: string, status: ConfigurationStatus) {
  entity("configurations").patch(id, { status, updatedAt: new Date().toISOString() });
}

export function deleteConfiguration(id: string) {
  entity("configurations").remove(id);
}
