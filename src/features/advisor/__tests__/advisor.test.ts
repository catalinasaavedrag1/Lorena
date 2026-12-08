/** Asesor demostrativo: reglas sobre el catálogo, sin IA ni análisis de fotos. */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { sendAdvisorMessage, startConversation } from "@/services/advisor";
import { getDb, replaceDb } from "@/store/db-store";
import { resetSession } from "@/store/session-store";
import { ADVISOR_NOTICE, composeAdvisorMessage, conversationsFor, extraTips, splitAdvisorMessage } from "../advisor-rules";

beforeEach(() => {
  replaceDb(buildSeedDb(new Date().toISOString()), { save: false });
  resetSession();
});

describe("asesor demostrativo", () => {
  it("mantiene el aviso permanente exacto", () => {
    expect(ADVISOR_NOTICE).toBe("Asesor demostrativo basado en reglas sobre el catálogo. No usa inteligencia artificial y no analiza fotografías.");
  });

  it("agrega mascotas y niños como línea de contexto visible", () => {
    const text = composeAdvisorMessage("Quiero renovar el living", { pets: true, kids: true });
    expect(text).toBe("Quiero renovar el living\nContexto: tengo mascotas · hay hijos pequeños en casa.");
    expect(splitAdvisorMessage(text)).toEqual({ body: "Quiero renovar el living", context: "tengo mascotas · hay hijos pequeños en casa." });
    expect(composeAdvisorMessage("", { pets: false, kids: false }, true)).toBe("Adjunto fotografías de mi espacio.");
    expect(extraTips(text)[0]).toMatch(/niños pequeños/);
    expect(extraTips("Quiero renovar el living")).toEqual([]);
  });

  it("responde con recomendaciones del catálogo según el contexto", async () => {
    const conv = startConversation({ room: "living", styles: ["Natural"], colors: [], budget: "100-300" }, "cus_valentina");
    await sendAdvisorMessage(conv.id, composeAdvisorMessage("Quiero renovar el living", { pets: true, kids: false }), [{ mediaId: "idb:foto-1", name: "living.jpg" }]);
    const saved = conversationsFor(getDb(), "cus_valentina").find((c) => c.id === conv.id)!;
    expect(saved.messages.map((m) => m.role)).toEqual(["assistant", "user", "assistant"]);
    const reply = saved.messages[2]!;
    expect(reply.demo).toBe(true);
    expect(reply.text).toMatch(/no analiza imágenes/);
    const rec = reply.recommendation!;
    expect(rec.title).toBe("Ideas para tu living");
    expect(rec.productIds.length).toBeGreaterThan(0);
    const db = getDb();
    for (const id of rec.productIds) expect(db.products.find((p) => p.id === id)!.roomTypes).toContain("living");
    expect(rec.fabrics.every((f) => {
      const fabric = db.fabrics.find((x) => x.id === f.fabricId)!;
      return fabric.petFriendly || fabric.stainResistant;
    })).toBe(true);
    expect(rec.tips.some((t) => /mascotas/i.test(t))).toBe(true);
    // Las conversaciones de invitado no se mezclan con las del cliente.
    expect(conversationsFor(db, undefined).some((c) => c.id === conv.id)).toBe(false);
  });
});
