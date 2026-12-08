/** Restablecimiento de la demostración (datos, sesión e imágenes locales). */
import { APP } from "@/config/app";
import { clearMedia } from "@/lib/idb";
import { resetDb } from "@/store/db-store";
import { removePersisted } from "@/store/persistence";
import { resetSession } from "@/store/session-store";

export async function resetDemo({ keepStaff = true } = {}) {
  resetDb();
  resetSession({ keepStaff });
  removePersisted(APP.storageKeys.drafts);
  try {
    await clearMedia();
  } catch {
    /* IndexedDB no disponible */
  }
}
