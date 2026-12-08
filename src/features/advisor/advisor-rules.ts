import type { AdvisorContext, AdvisorConversation, Db } from "@/domain";
import { normalize } from "@/lib/text";

/** Aviso permanente (texto exacto exigido). */
export const ADVISOR_NOTICE = "Asesor demostrativo basado en reglas sobre el catálogo. No usa inteligencia artificial y no analiza fotografías.";

export const EMPTY_CONTEXT: AdvisorContext = { styles: [], colors: [] };

/** Datos del hogar que el motor de reglas solo lee desde el texto del mensaje. */
export interface HomeFlags {
  pets: boolean;
  kids: boolean;
}

const CONTEXT_PREFIX = "Contexto:";

/**
 * Compone el texto que se envía al motor de reglas. Mascotas y niños no forman
 * parte de `AdvisorContext`, así que se agregan como una línea visible al final
 * del mensaje (evitando la palabra «niños», que el motor interpreta como
 * habitación infantil).
 */
export function composeAdvisorMessage(text: string, flags: HomeFlags, hasPhotos = false): string {
  const body = text.trim() || (hasPhotos ? "Adjunto fotografías de mi espacio." : "");
  const extras = [flags.pets && "tengo mascotas", flags.kids && "hay hijos pequeños en casa"].filter(Boolean);
  if (!extras.length) return body;
  return `${body}\n${CONTEXT_PREFIX} ${extras.join(" · ")}.`;
}

/** Separa el texto escrito por la persona de la línea de contexto agregada. */
export function splitAdvisorMessage(text: string): { body: string; context?: string } {
  const lines = text.split("\n");
  const last = lines.at(-1) ?? "";
  if (lines.length > 1 && last.startsWith(CONTEXT_PREFIX)) return { body: lines.slice(0, -1).join("\n"), context: last.slice(CONTEXT_PREFIX.length).trim() };
  return { body: text };
}

/** Consejos adicionales (reglas de la interfaz) que el motor no cubre. */
export function extraTips(userText: string): string[] {
  const t = normalize(userText);
  const tips: string[] = [];
  if (/hijos|nin[oa]s?\b|guagua|bebe/.test(t)) tips.push("Con niños pequeños, elige telas lavables o antimanchas y cortinas sin cordones colgantes (o con tensor de seguridad).");
  return tips;
}

/** Conversaciones visibles: las del cliente o, sin sesión, las de invitado de este navegador. */
export function conversationsFor(db: Db, customerId?: string): AdvisorConversation[] {
  return db.conversations.filter((c) => (customerId ? c.customerId === customerId : !c.customerId)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export const SUGGESTED_PROMPTS = [
  "Quiero oscurecer el dormitorio para dormir mejor",
  "Busco renovar el living; tengo un perro",
  "Necesito un mantel para una mesa de comedor",
  "Quiero retapizar un sillón desgastado",
] as const;
