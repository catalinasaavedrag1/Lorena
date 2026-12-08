/**
 * Portal Empresas (B2B) SIMULADO: consultas por empresa, solicitud de cotización
 * de proyectos, equipo, proyectos y recompra. Todo ocurre en el navegador.
 * Las restricciones de acceso del portal son solo visuales (frontend): no son
 * seguridad real. El ingreso es simulado y no usa contraseñas.
 */
import type { Company, CompanyIndustry, Customer, Db, Order, PhotoRef, Project, ProjectItem, Quote, QuoteContact, QuoteRequestItem } from "@/domain";
import { uid } from "@/lib/ids";
import { cleanRut, formatRut } from "@/lib/rut";
import { entity, getDb, upsertEntity } from "@/store/db-store";
import { getSession } from "@/store/session-store";
import { isOrderActive, quoteNeedsAction } from "./account";
import { customerByEmail, findOrCreateCustomer, signIn } from "./customers";
import { createQuoteRequest, effectiveStatus } from "./quotes";

/** Cuenta empresa demostrativa principal (Hotel Bosque Nativo · Paula Méndez). */
export const B2B_DEMO_COMPANY_ID = "cmp_bosque-nativo";
export const B2B_DEMO_CUSTOMER_ID = "cus_paula";

export const COMPANY_STATUS: Record<Company["status"], { label: string; tone: "success" | "warning" | "danger" }> = {
  activa: { label: "Cuenta activa", tone: "success" },
  pendiente: { label: "En revisión", tone: "warning" },
  suspendida: { label: "Suspendida", tone: "danger" },
};

export const PROJECT_STATUS: Record<Project["status"], { label: string; tone: "neutral" | "info" | "olive" | "success" }> = {
  borrador: { label: "Borrador", tone: "neutral" },
  cotizando: { label: "Cotizando", tone: "info" },
  en_curso: { label: "En curso", tone: "olive" },
  terminado: { label: "Terminado", tone: "success" },
};

export const PROJECT_TYPES = [
  { value: "hotel", label: "Hotel u hospedaje", industry: "hotel" },
  { value: "restaurante", label: "Restaurante o cafetería", industry: "restaurante" },
  { value: "eventos", label: "Centro de eventos o viña", industry: "eventos" },
  { value: "oficina", label: "Oficinas", industry: "otro" },
  { value: "residencial", label: "Proyecto residencial (arquitectura o diseño)", industry: "arquitectura" },
  { value: "otro", label: "Otro", industry: "otro" },
] as const satisfies ReadonlyArray<{ value: string; label: string; industry: CompanyIndustry }>;
export type ProjectType = (typeof PROJECT_TYPES)[number]["value"];

/** Necesidades por espacio (se traducen a ítems de la solicitud). */
export const PROJECT_NEEDS = [
  { value: "cortinas", label: "Cortinas y visillos", configuratorId: "cortinas" },
  { value: "manteles", label: "Mantelería", configuratorId: "manteles" },
  { value: "sabanas", label: "Ropa de cama", configuratorId: "sabanas" },
  { value: "tapiceria", label: "Tapicería de muebles", configuratorId: "tapiceria" },
  { value: "fundas", label: "Fundas de muebles", configuratorId: "fundas" },
  { value: "cojines", label: "Cojines", configuratorId: "cojines" },
  { value: "otro", label: "Otro", configuratorId: undefined },
] as const;
export type ProjectNeed = (typeof PROJECT_NEEDS)[number]["value"];

export const PROJECT_TIMELINES = [
  { value: "urgente", label: "Lo antes posible" },
  { value: "1-2", label: "En 1 a 2 meses" },
  { value: "3-6", label: "En 3 a 6 meses" },
  { value: "etapas", label: "Por etapas / sin fecha definida" },
] as const;

// ——— Consultas

export const companyById = (db: Db, id: string | undefined) => db.companies.find((c) => c.id === id);
export const companyOfCustomer = (db: Db, customer: Pick<Customer, "companyId"> | undefined) => companyById(db, customer?.companyId);
export const companyByRut = (db: Db, rut: string) => db.companies.find((c) => cleanRut(c.rut) === cleanRut(rut));

export const companyMembers = (db: Db, company: Pick<Company, "customerIds">): Customer[] =>
  company.customerIds.map((id) => db.customers.find((c) => c.id === id)).filter((c): c is Customer => !!c);

export const companyQuotes = (db: Db, companyId: string): Quote[] => db.quotes.filter((q) => q.companyId === companyId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Pedidos de los integrantes de la empresa o ligados a cotizaciones de la empresa. */
export function companyOrders(db: Db, companyId: string): Order[] {
  const company = companyById(db, companyId);
  const quoteIds = new Set(companyQuotes(db, companyId).map((q) => q.id));
  const members = new Set(company?.customerIds ?? []);
  return db.orders.filter((o) => (o.customerId && members.has(o.customerId)) || o.quoteIds.some((id) => quoteIds.has(id))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const companyProjects = (db: Db, companyId: string): Project[] => db.projects.filter((p) => p.companyId === companyId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

/** Cuentas empresa demostrativas disponibles para el ingreso simulado. */
export function demoCompanyAccounts(db: Db) {
  return db.companies
    .filter((c) => c.status === "activa")
    .map((company) => ({ company, customer: companyMembers(db, company)[0] }))
    .filter((x): x is { company: Company; customer: Customer } => !!x.customer);
}

export function companyOverview(db: Db, companyId: string, now?: Date) {
  const quotes = companyQuotes(db, companyId);
  const status = (q: Quote) => (now ? effectiveStatus(q, now) : q.status);
  const orders = companyOrders(db, companyId);
  const projects = companyProjects(db, companyId);
  return {
    quotes,
    needsAction: quotes.filter((q) => quoteNeedsAction(q, now)),
    inProgress: quotes.filter((q) => ["recibida", "en_revision", "modificacion", "borrador"].includes(status(q))),
    approvedTotal: quotes.reduce((s, q) => s + (q.approval?.snapshot.totals.total ?? 0), 0),
    orders,
    activeOrders: orders.filter(isOrderActive),
    projects,
    activeProjects: projects.filter((p) => p.status !== "terminado"),
  };
}

/** Nombre legible de un ítem de proyecto. */
export function projectItemLabel(db: Db, item: ProjectItem): string {
  if (item.kind === "product" || item.kind === "service") return db.products.find((p) => p.id === item.refId)?.name ?? "Producto";
  if (item.kind === "fabric") {
    const f = db.fabrics.find((x) => x.id === item.refId);
    const v = f?.variants.find((x) => x.id === item.variantId);
    return f ? `${f.name}${v ? ` · ${v.name}` : ""}` : "Tela";
  }
  if (item.kind === "measurement") return db.measurements.find((m) => m.id === item.refId)?.name ?? "Medidas";
  return db.configurations.find((c) => c.id === item.refId)?.name ?? "Configuración";
}

// ——— Ingreso simulado

/** Ingreso simulado como integrante de una empresa (sin contraseñas). */
export function signInCompanyDemo(customerId = B2B_DEMO_CUSTOMER_ID): boolean {
  const c = getDb().customers.find((x) => x.id === customerId);
  if (!c?.companyId) return false;
  signIn(c.id);
  return true;
}

// ——— Solicitud de cotización de empresa

export interface CompanyRequestInput {
  company: { name: string; rut: string; industry: CompanyIndustry; region: string; comuna: string; address?: string };
  contact: { name: string; role?: string; email: string; phone: string };
  project: { type: ProjectType; name: string; timeline: string; startDate?: string; budget?: string };
  rooms: Array<{ space: string; need: ProjectNeed; quantity: number; notes?: string }>;
  fabricIds: string[];
  photos: PhotoRef[];
  comments?: string;
  projectId?: string;
}

/** Crea una empresa "pendiente" de revisión (registro simulado). */
function createPendingCompany(input: CompanyRequestInput): Company {
  const company: Company = {
    id: uid("cmp"),
    name: input.company.name.trim(),
    rut: formatRut(input.company.rut),
    industry: input.company.industry,
    contactName: input.contact.name.trim(),
    email: input.contact.email.trim().toLowerCase(),
    phone: input.contact.phone.trim(),
    address: input.company.address?.trim() || "Sin dirección informada",
    comuna: input.company.comuna,
    status: "pendiente",
    discountPct: 0,
    customerIds: [],
    notes: `Registro desde la solicitud de cotización de empresas (${input.project.name.trim()}).`,
    createdAt: new Date().toISOString(),
  };
  upsertEntity("companies", company);
  return company;
}

/** Convierte espacios y cantidades en ítems de la solicitud. */
export function companyRequestItems(db: Db, input: Pick<CompanyRequestInput, "rooms" | "fabricIds" | "photos">): QuoteRequestItem[] {
  const fabrics = input.fabricIds.map((id) => db.fabrics.find((f) => f.id === id)?.name).filter(Boolean).join(", ");
  return input.rooms.map((r, i) => {
    const need = PROJECT_NEEDS.find((n) => n.value === r.need)!;
    return {
      id: uid("qi"),
      configuratorId: need.configuratorId,
      title: `${r.space.trim()} · ${need.label}`,
      quantity: r.quantity,
      summary: [
        { label: "Espacio", value: r.space.trim() },
        { label: "Necesidad", value: need.label },
        { label: "Cantidad", value: String(r.quantity) },
        ...(r.notes?.trim() ? [{ label: "Detalle", value: r.notes.trim() }] : []),
        ...(fabrics ? [{ label: "Telas de interés", value: fabrics }] : []),
      ],
      photos: i === 0 ? input.photos : [],
    };
  });
}

/**
 * Envía la solicitud de cotización de una empresa. Si la empresa no existe se
 * registra como "pendiente". Si el RUT corresponde a una empresa registrada y la
 * persona no es integrante, la solicitud NO se vincula a esa empresa (queda para
 * verificación del equipo).
 */
export async function submitCompanyRequest(input: CompanyRequestInput) {
  const db = getDb();
  const sessionId = getSession().customerId;
  const sessionCustomer = db.customers.find((c) => c.id === sessionId);
  const byEmail = customerByEmail(db, input.contact.email);
  const requester = sessionCustomer ?? byEmail;
  const existing = companyByRut(db, input.company.rut);
  const member = !!existing && !!requester && existing.customerIds.includes(requester.id);
  let company: Company | undefined;
  let created = false;
  let verification = false;
  if (existing && member) company = existing;
  else if (existing) verification = true;
  else {
    company = createPendingCompany(input);
    created = true;
  }

  // Si la persona no tiene cuenta, se crea ya asociada a la nueva empresa.
  const owner = sessionCustomer ?? findOrCreateCustomer({ name: input.contact.name, email: input.contact.email, phone: input.contact.phone, rut: undefined, region: input.company.region, comuna: input.company.comuna, companyId: company?.id });
  if (company && !company.customerIds.includes(owner.id) && (created || owner.companyId === company.id)) {
    entity("companies").update(company.id, (c) => ({ customerIds: [...c.customerIds, owner.id] }));
  }
  if (created && company && !owner.companyId) entity("customers").patch(owner.id, { companyId: company.id, kind: "empresa" });

  const type = PROJECT_TYPES.find((t) => t.value === input.project.type)?.label ?? input.project.type;
  const timeline = PROJECT_TIMELINES.find((t) => t.value === input.project.timeline)?.label ?? input.project.timeline;
  const contact: QuoteContact = { name: input.contact.name.trim(), email: input.contact.email.trim().toLowerCase(), phone: input.contact.phone.trim(), region: input.company.region, comuna: input.company.comuna, address: input.company.address?.trim() || undefined };
  const lines = [
    `Empresa: ${input.company.name.trim()} (RUT ${formatRut(input.company.rut)})`,
    input.contact.role?.trim() && `Cargo del contacto: ${input.contact.role.trim()}`,
    `Proyecto: ${input.project.name.trim()} · ${type}`,
    `Plazo: ${timeline}${input.project.startDate ? ` · fecha objetivo ${input.project.startDate}` : ""}`,
    input.project.budget?.trim() && `Presupuesto referencial: ${input.project.budget.trim()}`,
    verification && "El RUT corresponde a una empresa registrada y quien solicita no figura en su equipo: requiere verificación.",
    input.comments?.trim(),
  ].filter(Boolean);

  const quote = await createQuoteRequest({
    kind: "empresa",
    channel: "empresas",
    items: companyRequestItems(db, input),
    contact,
    comments: lines.join("\n"),
    preferences: input.fabricIds.length ? `Telas de interés: ${input.fabricIds.map((id) => db.fabrics.find((f) => f.id === id)?.name).filter(Boolean).join(", ")}` : undefined,
    companyId: company?.id,
    projectId: input.projectId && company && db.projects.some((p) => p.id === input.projectId && p.companyId === company!.id) ? input.projectId : undefined,
    customerId: owner.id,
  });
  if (!sessionCustomer) signIn(owner.id);
  return { quote, company, createdCompany: created, needsVerification: verification };
}

// ——— Proyectos

export function createProject(input: { name: string; notes?: string; rooms: string[]; companyId: string; customerId: string }): Project {
  const now = new Date().toISOString();
  const project: Project = {
    id: uid("prj"),
    name: input.name.trim(),
    customerId: input.customerId,
    companyId: input.companyId,
    rooms: input.rooms.map((r) => r.trim()).filter(Boolean).map((name) => ({ id: uid("pr"), name, items: [] })),
    status: "borrador",
    quoteIds: [],
    files: [],
    notes: input.notes?.trim() ?? "",
    createdAt: now,
    updatedAt: now,
  };
  upsertEntity("projects", project);
  return project;
}

// ——— Equipo (permisos solo visuales)

export function addCompanyMember(companyId: string, input: { name: string; email: string; phone: string }): { ok: true; customer: Customer } | { ok: false; error: string } {
  const db = getDb();
  const company = companyById(db, companyId);
  if (!company) return { ok: false, error: "No encontramos la empresa." };
  const existing = customerByEmail(db, input.email);
  if (existing && company.customerIds.includes(existing.id)) return { ok: false, error: "Esa persona ya integra el equipo." };
  if (existing) return { ok: false, error: "Ya existe una cuenta con ese correo. En una versión real se le enviaría una invitación para unirse." };
  const customer = findOrCreateCustomer({ name: input.name, email: input.email, phone: input.phone, companyId });
  entity("companies").update(companyId, (c) => ({ customerIds: [...c.customerIds, customer.id] }));
  return { ok: true, customer };
}

export function removeCompanyMember(companyId: string, customerId: string): { ok: boolean; error?: string } {
  const company = companyById(getDb(), companyId);
  if (!company) return { ok: false, error: "No encontramos la empresa." };
  if (company.customerIds.length <= 1) return { ok: false, error: "La cuenta debe tener al menos una persona." };
  entity("companies").update(companyId, (c) => ({ customerIds: c.customerIds.filter((id) => id !== customerId) }));
  entity("customers").patch(customerId, { companyId: undefined, kind: "persona" });
  return { ok: true };
}

// ——— Recompra

export interface ReorderLine {
  key: string;
  title: string;
  quantity: number;
  summary: QuoteRequestItem["summary"];
  configuratorId?: QuoteRequestItem["configuratorId"];
  productId?: string;
}

/** Ítems que se pueden volver a pedir desde una cotización aprobada o un pedido. */
export function reorderSources(db: Db, companyId: string) {
  const fromQuotes = companyQuotes(db, companyId)
    .filter((q) => q.approval)
    .map((q) => ({
      id: q.id,
      label: `Cotización ${q.number}`,
      ref: q.number,
      date: q.approval!.approvedAt,
      lines: q.request.items.map<ReorderLine>((i) => ({ key: i.id, title: i.title, quantity: i.quantity, summary: i.summary, configuratorId: i.configuratorId, productId: i.productId })),
    }));
  const fromOrders = companyOrders(db, companyId)
    .map((o) => ({
      id: o.id,
      label: `Pedido ${o.number}`,
      ref: o.number,
      date: o.createdAt,
      lines: o.items
        .filter((i) => i.kind !== "quote_deposit" && i.kind !== "sample")
        .map<ReorderLine>((i) => ({ key: i.id, title: i.title, quantity: i.quantity, summary: i.specs, configuratorId: i.configuratorId, productId: i.productId })),
    }))
    .filter((s) => s.lines.length > 0);
  return [...fromQuotes, ...fromOrders];
}

/** Solicitud de recompra: genera una nueva solicitud de cotización con los ítems elegidos. */
export async function submitReorderRequest(input: { companyId: string; customerId: string; sourceRef: string; lines: Array<ReorderLine & { quantity: number }>; comments?: string; deliveryBy?: string }) {
  const db = getDb();
  const customer = db.customers.find((c) => c.id === input.customerId);
  const company = companyById(db, input.companyId);
  if (!customer || !company) throw new Error("Cuenta no encontrada");
  const address = customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0];
  const items: QuoteRequestItem[] = input.lines
    .filter((l) => l.quantity > 0)
    .map((l) => ({ id: uid("qi"), title: l.title, quantity: l.quantity, configuratorId: l.configuratorId, productId: l.productId, summary: [{ label: "Recompra de", value: input.sourceRef }, ...l.summary], photos: [] }));
  if (!items.length) throw new Error("Sin ítems");
  return createQuoteRequest({
    kind: "empresa",
    channel: "empresas",
    items,
    contact: { name: customer.name, email: customer.email, phone: customer.phone, region: address?.region ?? "Región Metropolitana", comuna: address?.comuna ?? company.comuna, address: address ? `${address.street} ${address.number}`.trim() : undefined },
    comments: [`Recompra basada en ${input.sourceRef}.`, input.deliveryBy && `Fecha deseada: ${input.deliveryBy}.`, input.comments?.trim()].filter(Boolean).join("\n"),
    companyId: company.id,
    customerId: customer.id,
  });
}
