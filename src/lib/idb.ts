/**
 * Almacenamiento local de imágenes (fotografías de muebles, avances de
 * producción, imágenes de contenido) en IndexedDB. Las referencias se guardan
 * como `idb:<id>` dentro de las entidades.
 */
import { APP } from "@/config/app";
import { uid } from "./ids";

export interface StoredMedia {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  size: number;
  createdAt: string;
}

const hasIdb = () => typeof indexedDB !== "undefined";
let dbPromise: Promise<IDBDatabase> | null = null;
/** Respaldo en memoria cuando IndexedDB no está disponible (p. ej. pruebas). */
const memory = new Map<string, StoredMedia>();

function open(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(APP.idb.name, APP.idb.version);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(APP.idb.store)) req.result.createObjectStore(APP.idb.store, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(APP.idb.store, mode);
        const req = run(t.objectStore(APP.idb.store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export const isMediaRef = (ref: string | undefined): ref is string => !!ref && ref.startsWith("idb:");
export const mediaIdOf = (ref: string) => ref.replace(/^idb:/, "");

export async function putMedia(file: Blob, name = "imagen"): Promise<string> {
  const id = uid("med");
  const item: StoredMedia = { id, blob: file, name, type: file.type, size: file.size, createdAt: new Date().toISOString() };
  if (!hasIdb()) memory.set(id, item);
  else await tx("readwrite", (s) => s.put(item));
  return `idb:${id}`;
}

export async function getMedia(ref: string): Promise<StoredMedia | undefined> {
  const id = mediaIdOf(ref);
  if (!hasIdb()) return memory.get(id);
  try {
    return await tx<StoredMedia | undefined>("readonly", (s) => s.get(id) as IDBRequest<StoredMedia | undefined>);
  } catch {
    return undefined;
  }
}

export async function deleteMedia(ref: string) {
  const id = mediaIdOf(ref);
  if (!hasIdb()) {
    memory.delete(id);
    return;
  }
  await tx("readwrite", (s) => s.delete(id));
}

export async function clearMedia() {
  memory.clear();
  if (!hasIdb()) return;
  await tx("readwrite", (s) => s.clear());
}

/** Reduce una imagen antes de guardarla para no exceder el almacenamiento local. */
export async function downscaleImage(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  if (typeof createImageBitmap === "undefined" || !file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 900_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", quality));
  } catch {
    return file;
  }
}
