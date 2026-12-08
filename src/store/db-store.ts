/**
 * Base de datos simulada (única fuente de verdad del frontend).
 *
 * - En el servidor y en el primer render del cliente se usa el seed con la
 *   fecha de referencia fija (`APP.seedAnchor`) para evitar diferencias de
 *   hidratación.
 * - Tras montar, `hydrateDb()` carga el estado persistido o genera un seed
 *   fresco con la fecha actual (primera visita).
 * - Los componentes no importan datos de prueba: leen el estado a través de
 *   hooks y servicios.
 */
import { create } from "zustand";
import type { Db, DbCollectionKey } from "@/domain";
import { APP } from "@/config/app";
import { buildSeedDb } from "@/data/seed";
import { migrateDb } from "./migrations";
import { debounce, flushOnPageHide, readPersisted, removePersisted, writePersisted } from "./persistence";

type Entity<K extends DbCollectionKey> = Db[K][number];

interface DbState {
  db: Db;
  hydrated: boolean;
  /** Contador de revisiones, útil para depuración y pruebas. */
  revision: number;
}

let serverSeed: Db | null = null;
/** Seed determinista con fecha fija (SSR / primer render). */
export function getAnchorSeed(): Db {
  serverSeed ??= buildSeedDb(APP.seedAnchor);
  return serverSeed;
}

export const useDbStore = create<DbState>(() => ({ db: getAnchorSeed(), hydrated: false, revision: 0 }));

const persist = debounce((db: Db) => writePersisted(APP.storageKeys.db, APP.dbVersion, db), 250);

function commit(next: Db) {
  useDbStore.setState((s) => ({ db: next, revision: s.revision + 1 }));
  persist(next);
}

/** Lectura imperativa (para acciones fuera de React). */
export const getDb = () => useDbStore.getState().db;

/** Reemplaza el estado completo (restablecer demo, sincronización entre pestañas). */
export function replaceDb(db: Db, { save = true } = {}) {
  useDbStore.setState((s) => ({ db, revision: s.revision + 1 }));
  if (save) persist.flush(db);
}

/** Aplica una actualización inmutable sobre la base. */
export function updateDb(recipe: (db: Db) => Partial<Db>) {
  const current = getDb();
  const patch = recipe(current);
  commit({ ...current, ...patch });
}

export function upsertEntity<K extends DbCollectionKey>(key: K, entity: Entity<K> & { id: string }) {
  updateDb((db) => {
    const list = db[key] as Array<Entity<K> & { id: string }>;
    const index = list.findIndex((x) => x.id === entity.id);
    const next = index === -1 ? [entity, ...list] : list.map((x, i) => (i === index ? entity : x));
    return { [key]: next } as Partial<Db>;
  });
}

export function patchEntity<K extends DbCollectionKey>(key: K, id: string, patch: Partial<Entity<K>>) {
  updateEntity(key, id, () => patch);
}

/**
 * Actualiza una entidad a partir de su valor actual.
 * Se expone en forma "curried" para que TypeScript resuelva el tipo de la
 * colección antes de revisar la función (tipado contextual de literales).
 */
export function updateEntity<K extends DbCollectionKey>(key: K, id: string, recipe: (current: Entity<K>) => Partial<Entity<K>>) {
  updateDb((db) => {
    const list = db[key] as Array<Entity<K> & { id: string }>;
    return { [key]: list.map((x) => (x.id === id ? { ...x, ...recipe(x) } : x)) } as Partial<Db>;
  });
}

export const entity = <K extends DbCollectionKey>(key: K) => ({
  update: (id: string, recipe: (current: Entity<K>) => Partial<Entity<K>>) => updateEntity(key, id, recipe),
  patch: (id: string, patch: Partial<Entity<K>>) => updateEntity(key, id, () => patch),
  upsert: (value: Entity<K> & { id: string }) => upsertEntity(key, value),
  remove: (id: string) => removeEntity(key, id),
});

export function removeEntity<K extends DbCollectionKey>(key: K, id: string) {
  updateDb((db) => ({ [key]: (db[key] as Array<{ id: string }>).filter((x) => x.id !== id) }) as Partial<Db>);
}

let listening = false;
/** Carga el estado persistido (o un seed nuevo con la fecha de hoy) tras el montaje. */
export function hydrateDb() {
  if (useDbStore.getState().hydrated) return;
  const stored = readPersisted<Db>(APP.storageKeys.db, APP.dbVersion);
  const db = stored ? migrateDb(stored) : buildSeedDb(new Date().toISOString());
  useDbStore.setState((s) => ({ db, hydrated: true, revision: s.revision + 1 }));
  if (db !== stored) writePersisted(APP.storageKeys.db, APP.dbVersion, db);
  if (!listening && typeof window !== "undefined") {
    listening = true;
    flushOnPageHide(persist.flushPending);
    window.addEventListener("storage", (event) => {
      if (event.key !== APP.storageKeys.db) return;
      const fresh = readPersisted<Db>(APP.storageKeys.db, APP.dbVersion);
      if (fresh) useDbStore.setState((s) => ({ db: migrateDb(fresh), revision: s.revision + 1 }));
    });
  }
}

/** Restablece todos los datos demostrativos a su estado inicial. */
export function resetDb() {
  removePersisted(APP.storageKeys.db);
  replaceDb(buildSeedDb(new Date().toISOString()));
}
