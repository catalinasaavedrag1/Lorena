/**
 * Persistencia local del estado simulado. Solo se ejecuta en el navegador.
 * Los datos se guardan en localStorage; las imágenes, en IndexedDB (lib/idb).
 */
export interface Persisted<T> {
  version: number;
  savedAt: string;
  data: T;
}

export function readPersisted<T>(key: string, version: number): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Persisted<T>;
    if (!parsed || parsed.version !== version) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function writePersisted<T>(key: string, version: number, data: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    const payload: Persisted<T> = { version, savedAt: new Date().toISOString(), data };
    window.localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch (error) {
    // Cuota excedida u otro error de almacenamiento: la demo sigue en memoria.
    if (process.env.NODE_ENV !== "production") console.warn("[persistencia] no se pudo guardar", key, error);
    return false;
  }
}

export function removePersisted(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* sin acceso a almacenamiento */
  }
}

/** Ejecuta `fn` con retardo, cancelando invocaciones previas pendientes. */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pendingArgs: A | undefined;
  const run = (...args: A) => {
    if (timer) clearTimeout(timer);
    pendingArgs = args;
    timer = setTimeout(() => {
      timer = undefined;
      pendingArgs = undefined;
      fn(...args);
    }, ms);
  };
  run.flush = (...args: A) => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    pendingArgs = undefined;
    fn(...args);
  };
  /** Ejecuta de inmediato la escritura pendiente, si la hay. */
  run.flushPending = () => {
    if (!timer || !pendingArgs) return;
    run.flush(...pendingArgs);
  };
  return run;
}

/**
 * Guarda de inmediato las escrituras pendientes cuando la página se oculta o
 * se descarga (recarga, cierre de pestaña o navegación completa), para no
 * perder los últimos cambios.
 */
export function flushOnPageHide(flush: () => void) {
  if (typeof window === "undefined") return;
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}
