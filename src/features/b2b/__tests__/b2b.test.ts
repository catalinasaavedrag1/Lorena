/**
 * Portal Empresas (simulado): solicitud de cotización de empresa, ingreso demo,
 * consultas por empresa, equipo y recompra.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { signInDemo } from "@/services/customers";
import {
  B2B_DEMO_COMPANY_ID,
  B2B_DEMO_CUSTOMER_ID,
  addCompanyMember,
  companyByRut,
  companyOrders,
  companyQuotes,
  removeCompanyMember,
  reorderSources,
  signInCompanyDemo,
  submitCompanyRequest,
  submitReorderRequest,
  type CompanyRequestInput,
} from "@/services/b2b";
import { getDb, replaceDb } from "@/store/db-store";
import { getSession, resetSession } from "@/store/session-store";

const request = (over: Partial<CompanyRequestInput> = {}): CompanyRequestInput => ({
  company: { name: "Café Prueba SpA", rut: "77123456-9", industry: "restaurante", region: "Región Metropolitana", comuna: "Providencia" },
  contact: { name: "Ana Prueba", email: "ana.prueba@ejemplo.cl", phone: "+56 9 5555 1234", role: "Administradora" },
  project: { type: "restaurante", name: "Salón principal", timeline: "1-2" },
  rooms: [
    { space: "Salón", need: "manteles", quantity: 18 },
    { space: "Terraza", need: "tapiceria", quantity: 30, notes: "Sillas de fierro" },
  ],
  fabricIds: [],
  photos: [],
  ...over,
});

beforeEach(() => {
  replaceDb(buildSeedDb(new Date().toISOString()), { save: false });
  resetSession();
});

describe("solicitud de cotización de empresa", () => {
  it("registra una empresa nueva en revisión, crea la cuenta (sin contraseña) y la cotización", async () => {
    const r = await submitCompanyRequest(request());
    expect(r.createdCompany).toBe(true);
    expect(r.company).toMatchObject({ status: "pendiente", rut: "77.123.456-9", discountPct: 0 });
    const db = getDb();
    const owner = db.customers.find((c) => c.id === r.quote.customerId)!;
    expect(owner).toMatchObject({ email: "ana.prueba@ejemplo.cl", kind: "empresa", companyId: r.company!.id });
    expect(companyByRut(db, "77.123.456-9")!.customerIds).toContain(owner.id);
    expect(getSession().customerId).toBe(owner.id);
    expect(r.quote).toMatchObject({ kind: "empresa", status: "recibida", companyId: r.company!.id });
    expect(r.quote.request.channel).toBe("empresas");
    expect(r.quote.request.items.map((i) => [i.title, i.quantity])).toEqual([
      ["Salón · Mantelería", 18],
      ["Terraza · Tapicería de muebles", 30],
    ]);
    expect(r.quote.request.comments).toMatch(/Proyecto: Salón principal/);
    expect(companyQuotes(db, r.company!.id).map((q) => q.id)).toEqual([r.quote.id]);
  });

  it("no vincula la solicitud a una empresa registrada si quien solicita no es parte de ella", async () => {
    signInDemo(); // persona sin empresa
    const existing = getDb().companies.find((c) => c.id === B2B_DEMO_COMPANY_ID)!;
    const before = companyQuotes(getDb(), existing.id).length;
    const r = await submitCompanyRequest(request({ company: { ...request().company, rut: existing.rut } }));
    expect(r.needsVerification).toBe(true);
    expect(r.quote.companyId).toBeUndefined();
    expect(companyQuotes(getDb(), existing.id)).toHaveLength(before);
  });

  it("una integrante puede vincular la solicitud a un proyecto de su empresa", async () => {
    expect(signInCompanyDemo()).toBe(true);
    expect(getSession().customerId).toBe(B2B_DEMO_CUSTOMER_ID);
    const company = getDb().companies.find((c) => c.id === B2B_DEMO_COMPANY_ID)!;
    const r = await submitCompanyRequest(request({ company: { ...request().company, name: company.name, rut: company.rut }, projectId: "prj_hotel" }));
    expect(r.quote.companyId).toBe(B2B_DEMO_COMPANY_ID);
    expect(getDb().projects.find((p) => p.id === "prj_hotel")!.quoteIds).toContain(r.quote.id);
  });
});

describe("portal: consultas, equipo y recompra", () => {
  it("lista cotizaciones y pedidos de la empresa", () => {
    const db = getDb();
    expect(companyQuotes(db, B2B_DEMO_COMPANY_ID).map((q) => q.id)).toContain("quo_0094");
    expect(companyOrders(db, B2B_DEMO_COMPANY_ID).some((o) => o.quoteIds.includes("quo_0094"))).toBe(true);
    // Una persona sin empresa no entra al portal demo.
    expect(signInCompanyDemo("cus_valentina")).toBe(false);
  });

  it("agrega y quita integrantes sin tomar cuentas ajenas", () => {
    const added = addCompanyMember(B2B_DEMO_COMPANY_ID, { name: "Tomás Prueba", email: "tomas.prueba@ejemplo.cl", phone: "+56 9 4444 1234" });
    expect(added.ok).toBe(true);
    const taken = addCompanyMember(B2B_DEMO_COMPANY_ID, { name: "Otra", email: "valentina.rojas@ejemplo.cl", phone: "+56 9 4444 1234" });
    expect(taken.ok).toBe(false);
    if (!added.ok) return;
    expect(getDb().companies.find((c) => c.id === B2B_DEMO_COMPANY_ID)!.customerIds).toContain(added.customer.id);
    expect(removeCompanyMember(B2B_DEMO_COMPANY_ID, added.customer.id).ok).toBe(true);
    expect(getDb().customers.find((c) => c.id === added.customer.id)!.companyId).toBeUndefined();
  });

  it("solicita una recompra a partir de una cotización aprobada", async () => {
    const source = reorderSources(getDb(), B2B_DEMO_COMPANY_ID).find((s) => s.id === "quo_0094")!;
    expect(source.lines.length).toBeGreaterThan(0);
    const q = await submitReorderRequest({ companyId: B2B_DEMO_COMPANY_ID, customerId: B2B_DEMO_CUSTOMER_ID, sourceRef: source.label, lines: source.lines.map((l, i) => ({ ...l, quantity: i === 0 ? 2 : 0 })) });
    expect(q).toMatchObject({ kind: "empresa", companyId: B2B_DEMO_COMPANY_ID, customerId: B2B_DEMO_CUSTOMER_ID });
    expect(q.request.items).toHaveLength(1);
    expect(q.request.items[0]!.quantity).toBe(2);
    expect(q.request.comments).toMatch(/Recompra basada en Cotización/);
    await expect(submitReorderRequest({ companyId: B2B_DEMO_COMPANY_ID, customerId: B2B_DEMO_CUSTOMER_ID, sourceRef: "x", lines: source.lines.map((l) => ({ ...l, quantity: 0 })) })).rejects.toThrow();
  });
});
