/** Borradores locales de configuradores (autoguardado en el navegador). */
import type { ConfigValues, ConfiguratorId } from "@/domain";
import { APP } from "@/config/app";
import { readPersisted, writePersisted } from "@/store/persistence";

const VERSION = 1;

export interface ConfiguratorDraft {
  items: ConfigValues[];
  shared: ConfigValues;
  stepId?: string;
  visited?: string[];
  configurationId?: string;
  /** Ítem activo (configuradores multi-ítem). */
  activeItem?: number;
  /** Datos propios de cada asistente (p. ej. comentarios y fechas en tapicería). */
  extra?: Record<string, unknown>;
  savedAt: string;
}

type DraftMap = Partial<Record<ConfiguratorId, ConfiguratorDraft>>;

const readAll = (): DraftMap => readPersisted<DraftMap>(APP.storageKeys.drafts, VERSION) ?? {};

export function readDraft(id: ConfiguratorId): ConfiguratorDraft | null {
  const draft = readAll()[id];
  return draft && Array.isArray(draft.items) ? draft : null;
}

export function writeDraft(id: ConfiguratorId, draft: Omit<ConfiguratorDraft, "savedAt">) {
  const all = readAll();
  all[id] = { ...draft, savedAt: new Date().toISOString() };
  writePersisted(APP.storageKeys.drafts, VERSION, all);
}

export function clearDraft(id: ConfiguratorId) {
  const all = readAll();
  if (!all[id]) return;
  delete all[id];
  writePersisted(APP.storageKeys.drafts, VERSION, all);
}
