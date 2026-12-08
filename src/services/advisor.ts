/**
 * Asesor de decoración SIMULADO. No usa inteligencia artificial ni analiza
 * fotografías: responde con reglas sobre el catálogo local. Implementa el
 * contrato `AdvisorEngine` para facilitar una integración futura.
 */
import type { AdvisorContext, AdvisorConversation, AdvisorEngine, AdvisorMessage, AdvisorRecommendation, ConfiguratorId, Db, RoomType } from "@/domain";
import { ROOM_TYPE_LABELS } from "@/data/vocabulary";
import { uid } from "@/lib/ids";
import { normalize } from "@/lib/text";
import { simulateLatency } from "@/lib/delay";
import { entity, getDb, upsertEntity } from "@/store/db-store";
import { minPrice } from "./catalog";

const BUDGET_MAX: Record<NonNullable<AdvisorContext["budget"]>, number> = { "hasta-100": 100000, "100-300": 300000, "300-600": 600000, "600-mas": Number.POSITIVE_INFINITY };
export const BUDGET_LABELS: Record<NonNullable<AdvisorContext["budget"]>, string> = { "hasta-100": "Hasta $100.000", "100-300": "$100.000 – $300.000", "300-600": "$300.000 – $600.000", "600-mas": "Más de $600.000" };

const ROOM_KEYWORDS: Array<[RoomType, string[]]> = [
  ["dormitorio", ["dormitorio", "pieza", "cama", "habitacion"]],
  ["living", ["living", "sala", "sofa", "estar"]],
  ["comedor", ["comedor", "mesa", "cena"]],
  ["terraza", ["terraza", "exterior", "jardin", "quincho"]],
  ["infantil", ["nino", "nina", "infantil", "bebe", "guagua"]],
  ["comercial", ["hotel", "restaurante", "local", "oficina", "empresa"]],
];
const NEED_KEYWORDS: Array<[ConfiguratorId, string[]]> = [
  ["cortinas", ["cortina", "luz", "ventana", "privacidad", "oscuro", "blackout"]],
  ["manteles", ["mantel", "mesa"]],
  ["fundas", ["funda", "proteger", "mascota", "perro", "gato"]],
  ["tapiceria", ["retapizar", "tapiz", "renovar", "sitial", "sillon viejo", "desgastado"]],
  ["cojines", ["cojin", "color", "acento"]],
  ["sabanas", ["sabana", "cama", "colchon"]],
];

function detect(text: string, ctx: AdvisorContext) {
  const t = normalize(text);
  const room = ROOM_KEYWORDS.find(([, words]) => words.some((w) => t.includes(w)))?.[0] ?? ctx.room;
  const needs = NEED_KEYWORDS.filter(([, words]) => words.some((w) => t.includes(w))).map(([id]) => id);
  const pets = /mascota|perro|gato/.test(t);
  const light = /luz|oscur|blackout|dormir/.test(t);
  return { room, needs, pets, light };
}

export function recommend(db: Db, ctx: AdvisorContext, text: string): AdvisorRecommendation {
  const { room, needs, pets, light } = detect(text, ctx);
  const max = ctx.budget ? BUDGET_MAX[ctx.budget] : Number.POSITIVE_INFINITY;
  const styles = ctx.styles.map(normalize);
  const products = db.products
    .filter((p) => p.active && p.commerceMode === "direct" && (!room || p.roomTypes.includes(room)) && minPrice(p) <= max)
    .map((p) => {
      let score = p.salesCount / 100;
      const collectionNames = p.collectionIds.map((id) => normalize(db.collections.find((c) => c.id === id)?.name ?? ""));
      if (styles.some((s) => collectionNames.some((c) => c.includes(s) || s.includes(c)))) score += 5;
      const fabric = db.fabrics.find((f) => f.id === p.fabricId);
      if (pets && fabric?.petFriendly) score += 4;
      if (ctx.colors.length && p.variants.some((v) => ctx.colors.some((c) => v.colorId?.includes(normalize(c).replace(/\s+/g, "-"))))) score += 3;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.p.id);
  const fabrics = db.fabrics
    .filter((f) => f.active && (!pets || f.petFriendly || f.stainResistant) && (!light || needs.includes("cortinas") === false || f.applications.includes("cortinas")))
    .sort((a, b) => Number(b.featured) - Number(a.featured) + (pets ? Number(b.petFriendly) - Number(a.petFriendly) : 0))
    .slice(0, 3)
    .map((f) => ({ fabricId: f.id, variantId: f.variants[0]!.id }));
  const collection = db.collections.find((c) => styles.some((s) => normalize(c.name).includes(s))) ?? db.collections.find((c) => c.featured);
  const configuratorIds = (needs.length ? needs : room === "comedor" ? ["manteles"] : room === "dormitorio" ? ["cortinas", "sabanas"] : ["cortinas", "cojines"]) as ConfiguratorId[];
  const tips: string[] = [];
  if (pets) tips.push("Con mascotas, prioriza telas antimanchas o de trama cerrada (más de 30.000 ciclos Martindale) y evita bouclé de rizo abierto.");
  if (light) tips.push("Para oscurecer, combina una cortina blackout con un visillo: controlas la luz de día y la oscuridad de noche.");
  if (room === "comedor") tips.push("La caída ideal de un mantel es de 20 a 30 cm; para eventos formales, hasta el piso.");
  if (room === "living") tips.push("Mezcla 2 o 3 texturas en cojines (lino, terciopelo, bouclé) dentro de una misma paleta.");
  if (room === "dormitorio") tips.push("En dormitorios, las fibras naturales como el lino y el percal regulan mejor la temperatura.");
  if (!tips.length) tips.push("Parte por la pieza más grande (cortinas o sofá) y elige los complementos a partir de su color.");
  return {
    title: room ? `Ideas para tu ${ROOM_TYPE_LABELS[room].toLowerCase()}` : "Ideas para tu espacio",
    productIds: products,
    fabrics,
    palettes: collection ? [{ name: `Colección ${collection.name}`, colors: collection.palette }] : [],
    configuratorIds: [...new Set(configuratorIds)].slice(0, 2),
    tips,
  };
}

/** Motor demostrativo basado en reglas (sin IA). */
export const demoAdvisorEngine: AdvisorEngine = {
  async reply({ conversation, message }) {
    await simulateLatency("slow");
    const db = getDb();
    const rec = recommend(db, conversation.context, message.text);
    const hasPhotos = (message.attachments?.length ?? 0) > 0;
    const intro = hasPhotos
      ? "Recibí tus fotografías. Esta demostración no analiza imágenes: un asesor las revisaría en una versión real. Mientras tanto, te dejo ideas según lo que me contaste."
      : "Según lo que me cuentas, estas son algunas ideas para empezar.";
    return { id: uid("msg"), role: "assistant", text: intro, at: new Date().toISOString(), recommendation: rec, demo: true };
  },
};

export function startConversation(context: AdvisorContext, customerId?: string): AdvisorConversation {
  const now = new Date().toISOString();
  const conv: AdvisorConversation = {
    id: uid("adv"),
    customerId,
    title: context.room ? `Asesoría ${ROOM_TYPE_LABELS[context.room].toLowerCase()}` : "Asesoría de decoración",
    context,
    messages: [
      { id: uid("msg"), role: "assistant", text: "Hola. Cuéntame qué espacio quieres renovar, qué te gustaría lograr y si tienes mascotas o niños. Responderé con sugerencias del catálogo.", at: now, demo: true },
    ],
    createdAt: now,
    updatedAt: now,
  };
  upsertEntity("conversations", conv);
  return conv;
}

export async function sendAdvisorMessage(conversationId: string, text: string, attachments: AdvisorMessage["attachments"] = []) {
  const conv = getDb().conversations.find((c) => c.id === conversationId);
  if (!conv) return;
  const message: AdvisorMessage = { id: uid("msg"), role: "user", text, at: new Date().toISOString(), attachments, demo: false };
  entity("conversations").update(conversationId, (c) => ({ messages: [...c.messages, message], updatedAt: message.at }));
  const reply = await demoAdvisorEngine.reply({ conversation: { ...conv, messages: [...conv.messages, message] }, message });
  entity("conversations").update(conversationId, (c) => ({ messages: [...c.messages, reply], updatedAt: reply.at }));
}

export function updateAdvisorContext(conversationId: string, context: AdvisorContext) {
  entity("conversations").patch(conversationId, { context });
}
