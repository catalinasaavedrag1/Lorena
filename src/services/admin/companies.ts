/**
 * Gestión de cuentas de empresa (B2B) desde el panel: estado de la cuenta,
 * condiciones comerciales demostrativas y equipo. Las consultas de lectura
 * (integrantes, cotizaciones, pedidos, proyectos) viven en `services/b2b`.
 */
import type { Company, Db } from "@/domain";
import { companyOrders, companyQuotes } from "@/services/b2b";
import { entity, getDb } from "@/store/db-store";

export type CompanyResult = { ok: true } | { ok: false; error: string };

/** Descuento máximo permitido en condiciones comerciales (demostrativo). */
export const MAX_COMPANY_DISCOUNT = 30;

/** Cambia el estado de la cuenta. Aprobar requiere al menos una persona en el equipo. */
export function setCompanyStatus(companyId: string, status: Company["status"]): CompanyResult {
  const company = getDb().companies.find((c) => c.id === companyId);
  if (!company) return { ok: false, error: "No encontramos la empresa." };
  if (company.status === status) return { ok: false, error: "La cuenta ya tiene ese estado." };
  if (status === "activa" && !company.customerIds.length) return { ok: false, error: "Agrega al menos una persona de contacto antes de activar la cuenta." };
  entity("companies").patch(companyId, { status });
  // Los integrantes quedan marcados como clientes empresa mientras la cuenta exista.
  if (status === "activa") for (const id of company.customerIds) entity("customers").patch(id, { companyId, kind: "empresa" });
  return { ok: true };
}

/** Actualiza descuento y notas comerciales (condiciones demostrativas). */
export function updateCompanyTerms(companyId: string, input: { discountPct: number; notes: string }): CompanyResult {
  if (!Number.isFinite(input.discountPct) || input.discountPct < 0 || input.discountPct > MAX_COMPANY_DISCOUNT) return { ok: false, error: `El descuento debe estar entre 0 y ${MAX_COMPANY_DISCOUNT} %.` };
  if (input.notes.length > 1000) return { ok: false, error: "Máximo 1.000 caracteres en las notas." };
  entity("companies").patch(companyId, { discountPct: Math.round(input.discountPct * 10) / 10, notes: input.notes.trim() });
  return { ok: true };
}

export interface CompanyProfilePatch {
  name: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  comuna: string;
}

export function updateCompanyProfile(companyId: string, patch: CompanyProfilePatch): { ok: true } | { ok: false; errors: Partial<Record<keyof CompanyProfilePatch, string>> } {
  const errors: Partial<Record<keyof CompanyProfilePatch, string>> = {};
  if (patch.name.trim().length < 2) errors.name = "Ingresa la razón social o nombre.";
  if (patch.contactName.trim().length < 2) errors.contactName = "Ingresa el contacto principal.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patch.email.trim())) errors.email = "Correo no válido.";
  if (patch.phone.replace(/\D/g, "").length < 8) errors.phone = "Teléfono incompleto.";
  if (!patch.comuna.trim()) errors.comuna = "Indica la comuna.";
  if (Object.keys(errors).length) return { ok: false, errors };
  entity("companies").patch(companyId, {
    name: patch.name.trim(),
    contactName: patch.contactName.trim(),
    email: patch.email.trim().toLowerCase(),
    phone: patch.phone.trim(),
    address: patch.address.trim(),
    comuna: patch.comuna.trim(),
  });
  return { ok: true };
}

/** Vincula un cliente existente al equipo de la empresa. */
export function linkCompanyMember(companyId: string, customerId: string): CompanyResult {
  const db = getDb();
  const company = db.companies.find((c) => c.id === companyId);
  const customer = db.customers.find((c) => c.id === customerId);
  if (!company || !customer) return { ok: false, error: "Empresa o cliente no encontrado." };
  if (company.customerIds.includes(customerId)) return { ok: false, error: "Esa persona ya integra el equipo." };
  if (customer.companyId && customer.companyId !== companyId) return { ok: false, error: "Esa persona pertenece a otra empresa. Quítala primero de esa cuenta." };
  entity("companies").update(companyId, (c) => ({ customerIds: [...c.customerIds, customerId] }));
  entity("customers").patch(customerId, { companyId, kind: "empresa" });
  return { ok: true };
}

/** Resumen para listas: integrantes, cotizaciones abiertas y montos. */
export function companyStats(db: Db, company: Company) {
  const quotes = companyQuotes(db, company.id);
  const orders = companyOrders(db, company.id).filter((o) => o.status !== "cancelado");
  return {
    members: company.customerIds.length,
    quotes: quotes.length,
    openQuotes: quotes.filter((q) => !["aprobado", "rechazado", "cancelado", "vencido"].includes(q.status)).length,
    approvedTotal: quotes.reduce((s, q) => s + (q.approval?.snapshot.totals.total ?? 0), 0),
    orders: orders.length,
    ordersTotal: orders.reduce((s, o) => s + o.totals.total, 0),
    projects: db.projects.filter((p) => p.companyId === company.id).length,
  };
}
