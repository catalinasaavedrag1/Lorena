/**
 * Cotizaciones cliente ↔ administración: solicitud, revisión, versiones con
 * alternativas, envío, aprobación con copia histórica, rechazo, cambios y abono.
 */
import type {
  AdminNotification,
  Db,
  ID,
  Quote,
  QuoteAlternative,
  QuoteEvent,
  QuoteKind,
  QuoteLine,
  QuoteRequest,
  QuoteRequestItem,
  QuoteStatus,
  QuoteVersion,
  WorkKind,
  WorkOrder,
} from "@/domain";
import { addDays, isoDay } from "@/lib/dates";
import { uid } from "@/lib/ids";
import { simulateLatency } from "@/lib/delay";
import { entity, getDb, updateDb, upsertEntity } from "@/store/db-store";
import { findOrCreateCustomer, signIn } from "./customers";
import { computeQuoteTotals } from "./pricing/totals";

// ——— Consultas

export const quoteById = (db: Db, id: string | undefined) => db.quotes.find((q) => q.id === id);

/** Estado efectivo: un presupuesto enviado cuya vigencia terminó se considera vencido. */
export function effectiveStatus(quote: Quote, now = new Date()): QuoteStatus {
  if (quote.status === "enviado") {
    const v = latestSentVersion(quote);
    if (v && new Date(v.validUntil) < now) return "vencido";
  }
  return quote.status;
}

export const latestVersion = (q: Quote): QuoteVersion | undefined => q.versions[q.versions.length - 1];
export const latestSentVersion = (q: Quote): QuoteVersion | undefined => [...q.versions].reverse().find((v) => v.sentAt);

export const versionTotals = (db: Db, version: QuoteVersion, alt: QuoteAlternative) => computeQuoteTotals(alt, version.depositPct, db.settings.taxRate);

export const quotesOf = (db: Db, customerId: string | undefined) => db.quotes.filter((q) => q.customerId === customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const publicEvents = (q: Quote) => q.events.filter((e) => e.public).sort((a, b) => a.at.localeCompare(b.at));

/** Puede el cliente aprobar/rechazar: hay una versión enviada vigente. */
export function canRespond(q: Quote, now = new Date()) {
  return effectiveStatus(q, now) === "enviado" && !!latestSentVersion(q);
}

// ——— Utilidades internas

function event(type: QuoteEvent["type"], by: QuoteEvent["by"], message: string, opts: { status?: QuoteStatus; isPublic?: boolean; byName?: string } = {}): QuoteEvent {
  return { id: uid("qe"), at: new Date().toISOString(), type, by, byName: opts.byName, message, status: opts.status, public: opts.isPublic ?? true };
}

function notify(title: string, body: string, href: string) {
  const n: AdminNotification = { id: uid("ntf"), at: new Date().toISOString(), title, body, href, read: false };
  updateDb((db) => ({ notifications: [n, ...db.notifications].slice(0, 60) }));
}

function nextQuoteNumber() {
  const db = getDb();
  const n = db.settings.counters.quote + 1;
  updateDb((d) => ({ settings: { ...d.settings, counters: { ...d.settings.counters, quote: n } } }));
  return { n, number: `COT-${new Date().getFullYear()}-${String(n).padStart(4, "0")}`, id: `quo_${String(n).padStart(4, "0")}` };
}

function mutateQuote(id: string, recipe: (q: Quote) => Partial<Quote>) {
  entity("quotes").update(id, (q) => ({ ...recipe(q), updatedAt: new Date().toISOString() }));
}

// ——— Acciones del cliente

export interface QuoteRequestInput {
  kind: QuoteKind;
  channel?: QuoteRequest["channel"];
  items: QuoteRequestItem[];
  contact: QuoteRequest["contact"];
  logistics?: string[];
  comments?: string;
  preferences?: string;
  companyId?: ID;
  projectId?: ID;
  configurationId?: ID;
  customerId?: ID;
}

export async function createQuoteRequest(input: QuoteRequestInput): Promise<Quote> {
  await simulateLatency("slow");
  const customer = input.customerId ? getDb().customers.find((c) => c.id === input.customerId) : undefined;
  const owner = customer ?? findOrCreateCustomer({ name: input.contact.name, email: input.contact.email, phone: input.contact.phone, region: input.contact.region, comuna: input.contact.comuna, companyId: input.companyId });
  if (!customer) signIn(owner.id);
  const { number, id } = nextQuoteNumber();
  const now = new Date().toISOString();
  const quote: Quote = {
    id,
    number,
    customerId: owner.id,
    companyId: input.companyId ?? owner.companyId,
    kind: input.kind,
    status: "recibida",
    priority: input.items.some((i) => i.estimate?.requiresReview && i.estimate.total > 800000) ? "alta" : "normal",
    request: {
      channel: input.channel ?? (input.companyId ? "empresas" : "web"),
      kind: input.kind,
      items: input.items,
      contact: input.contact,
      logistics: input.logistics ?? [],
      comments: input.comments ?? "",
      preferences: input.preferences,
      companyId: input.companyId,
      projectId: input.projectId,
    },
    versions: [],
    events: [event("status", "cliente", "Solicitud enviada desde la web.", { status: "recibida", byName: owner.name })],
    workOrderIds: [],
    createdAt: now,
    updatedAt: now,
  };
  upsertEntity("quotes", quote);
  if (input.configurationId) entity("configurations").patch(input.configurationId, { status: "quoted", quoteId: id, updatedAt: now });
  if (input.projectId) entity("projects").update(input.projectId, (p) => ({ quoteIds: [...p.quoteIds, id], status: "cotizando" as const }));
  notify(`Nueva solicitud: ${input.kind}`, `${number} · ${owner.name} · ${input.items.length} ${input.items.length === 1 ? "ítem" : "ítems"}`, `/admin/cotizaciones/${id}`);
  return getDb().quotes.find((q) => q.id === id)!;
}

export async function approveQuote(quoteId: string, alternativeId: string) {
  await simulateLatency("normal");
  const db = getDb();
  const quote = quoteById(db, quoteId);
  if (!quote) throw new Error("Cotización no encontrada");
  if (!canRespond(quote)) throw new Error("Este presupuesto no está disponible para aprobación.");
  const version = latestSentVersion(quote)!;
  const alternative = version.alternatives.find((a) => a.id === alternativeId);
  if (!alternative) throw new Error("Alternativa no encontrada");
  const totals = versionTotals(db, version, alternative);
  const customer = db.customers.find((c) => c.id === quote.customerId);
  mutateQuote(quoteId, (q) => ({
    status: "aprobado",
    approval: {
      versionId: version.id,
      alternativeId,
      approvedAt: new Date().toISOString(),
      snapshot: { version: structuredClone(version), alternative: structuredClone(alternative), totals, request: structuredClone(q.request) },
    },
    events: [...q.events, event("status", "cliente", `Aprobaste la alternativa ${alternative.label}: ${alternative.title}.`, { status: "aprobado", byName: customer?.name })],
  }));
  notify("Presupuesto aprobado", `${quote.number} · alternativa ${alternative.label} · abono pendiente`, `/admin/cotizaciones/${quoteId}`);
}

export async function rejectQuote(quoteId: string, reason: string) {
  await simulateLatency("normal");
  mutateQuote(quoteId, (q) => ({ status: "rechazado", events: [...q.events, event("status", "cliente", reason || "El cliente rechazó el presupuesto.", { status: "rechazado" })] }));
  notify("Presupuesto rechazado", `${quoteById(getDb(), quoteId)?.number} · ${reason || "sin comentario"}`, `/admin/cotizaciones/${quoteId}`);
}

export async function requestQuoteChanges(quoteId: string, message: string) {
  await simulateLatency("normal");
  mutateQuote(quoteId, (q) => ({ status: "modificacion", events: [...q.events, event("client_response", "cliente", message, { status: "modificacion" })] }));
  notify("Solicitud de modificación", `${quoteById(getDb(), quoteId)?.number}: ${message.slice(0, 80)}`, `/admin/cotizaciones/${quoteId}`);
}

/** Respuesta del cliente a una solicitud de información (puede adjuntar fotos). */
export async function respondToInfoRequest(quoteId: string, message: string, photos: QuoteRequestItem["photos"] = []) {
  await simulateLatency("normal");
  mutateQuote(quoteId, (q) => ({
    status: q.status === "info_pendiente" ? "en_revision" : q.status,
    request: photos.length && q.request.items[0] ? { ...q.request, items: q.request.items.map((it, i) => (i === 0 ? { ...it, photos: [...it.photos, ...photos] } : it)) } : q.request,
    events: [...q.events, event("client_response", "cliente", message + (photos.length ? ` (${photos.length} foto${photos.length > 1 ? "s" : ""} adjunta${photos.length > 1 ? "s" : ""})` : ""), { status: q.status === "info_pendiente" ? "en_revision" : undefined })],
  }));
  notify("Respuesta del cliente", `${quoteById(getDb(), quoteId)?.number}: ${message.slice(0, 80)}`, `/admin/cotizaciones/${quoteId}`);
}

export function addQuoteComment(quoteId: string, by: QuoteEvent["by"], message: string, isPublic = true, byName?: string) {
  mutateQuote(quoteId, (q) => ({ events: [...q.events, event("comment", by, message, { isPublic, byName })] }));
}

export async function cancelQuoteByClient(quoteId: string) {
  await simulateLatency("fast");
  mutateQuote(quoteId, (q) => ({ status: "cancelado", events: [...q.events, event("status", "cliente", "Solicitud cancelada por el cliente.", { status: "cancelado" })] }));
}

// ——— Acciones de administración

export function setQuoteStatus(quoteId: string, status: QuoteStatus, message?: string, byName?: string) {
  mutateQuote(quoteId, (q) => ({ status, events: [...q.events, event("status", "equipo", message ?? `Estado actualizado.`, { status, byName })] }));
}

export function assignQuote(quoteId: string, assigneeId: string | undefined) {
  mutateQuote(quoteId, () => ({ assigneeId }));
}

export function setQuotePriority(quoteId: string, priority: Quote["priority"]) {
  mutateQuote(quoteId, () => ({ priority }));
}

export function requestInfo(quoteId: string, message: string, byName?: string) {
  mutateQuote(quoteId, (q) => ({ status: "info_pendiente", events: [...q.events, event("info_request", "equipo", message, { status: "info_pendiente", byName })] }));
}

export const emptyLine = (kind: QuoteLine["kind"] = "labor"): QuoteLine => ({ id: uid("ql"), kind, description: "", quantity: 1, unit: kind === "fabric" ? "m" : "servicio", unitPrice: 0 });

export function draftVersion(db: Db, quote: Quote, createdBy?: string): QuoteVersion {
  const previous = latestVersion(quote);
  const now = new Date();
  if (previous) {
    return {
      ...structuredClone(previous),
      id: uid("ver"),
      number: previous.number + 1,
      createdAt: now.toISOString(),
      createdBy,
      validUntil: addDays(now, 20).toISOString(),
      sentAt: undefined,
      alternatives: previous.alternatives.map((a) => ({ ...structuredClone(a), id: uid("alt"), lines: a.lines.map((l) => ({ ...l, id: uid("ql") })) })),
    };
  }
  return {
    id: uid("ver"),
    number: 1,
    createdAt: now.toISOString(),
    createdBy,
    validUntil: addDays(now, 20).toISOString(),
    alternatives: [{ id: uid("alt"), label: "A", title: "Propuesta", lines: [emptyLine("fabric"), emptyLine("labor")], discountPct: 0, recommended: true }],
    leadTime: { min: 10, max: 15 },
    depositPct: db.settings.payments.depositPct,
    notes: "",
    terms: "Abono del 50 % para iniciar el trabajo y saldo contra entrega. Valores demostrativos con IVA incluido en el total.",
  };
}

/** Guarda una versión (nueva o borrador existente sin enviar). */
export function saveQuoteVersion(quoteId: string, version: QuoteVersion) {
  mutateQuote(quoteId, (q) => {
    const exists = q.versions.some((v) => v.id === version.id);
    const versions = exists ? q.versions.map((v) => (v.id === version.id ? version : v)) : [...q.versions, version];
    return {
      versions,
      status: q.status === "recibida" ? "en_revision" : q.status,
      events: exists ? q.events : [...q.events, event("version", "equipo", `Versión ${version.number} en preparación.`, { isPublic: false })],
    };
  });
}

export async function sendQuoteVersion(quoteId: string, versionId: string, byName?: string) {
  await simulateLatency("normal");
  mutateQuote(quoteId, (q) => {
    const now = new Date();
    const version = q.versions.find((v) => v.id === versionId);
    return {
      status: "enviado",
      versions: q.versions.map((v) => (v.id === versionId ? { ...v, sentAt: now.toISOString(), validUntil: v.validUntil > now.toISOString() ? v.validUntil : addDays(now, 20).toISOString() } : v)),
      events: [...q.events, event("version", "equipo", `Te enviamos el presupuesto (versión ${version?.number ?? ""}) con ${version?.alternatives.length ?? 1} alternativa(s).`, { status: "enviado", byName })],
    };
  });
}

export function deleteDraftVersion(quoteId: string, versionId: string) {
  mutateQuote(quoteId, (q) => ({ versions: q.versions.filter((v) => v.id !== versionId || v.sentAt) }));
}

// ——— Órdenes de trabajo a partir de cotizaciones aprobadas

const KIND_TO_WORK: Record<QuoteKind, WorkKind> = { tapiceria: "tapiceria", confeccion: "confeccion", instalacion: "instalacion", empresa: "confeccion", asesoria: "confeccion" };

export function workKindForItem(quote: Quote, item: QuoteRequestItem): WorkKind {
  if (item.configuratorId === "tapiceria") return "tapiceria";
  if (quote.kind === "instalacion") return "instalacion";
  return KIND_TO_WORK[quote.kind];
}

/** Crea órdenes de trabajo para cada ítem del presupuesto aprobado (si no existen). */
export function createWorkOrdersForQuote(quoteId: string, orderId?: string, stage = "abono"): string[] {
  const db = getDb();
  const quote = quoteById(db, quoteId);
  if (!quote?.approval || quote.workOrderIds.length) return quote?.workOrderIds ?? [];
  const { totals, alternative, version } = quote.approval.snapshot;
  const fabricLine = alternative.lines.find((l) => l.kind === "fabric" && l.fabricId);
  let counter = db.settings.counters.workOrder;
  const today = new Date();
  const created: WorkOrder[] = quote.request.items.map((item, index) => {
    counter += 1;
    const kind = workKindForItem(quote, item);
    const stages = db.settings.pipelines[kind];
    const stageId = stages.some((s) => s.id === stage) ? stage : stages[0]!.id;
    const id = uid("wo");
    const share = 1 / quote.request.items.length;
    return {
      id,
      number: `OT-${String(counter).padStart(4, "0")}`,
      kind,
      customerId: quote.customerId,
      quoteId,
      orderId,
      title: item.title,
      subject: item.summary.find((s) => s.label === "Mueble" || s.label === "Tipo")?.value ?? item.title,
      dimensions: item.summary.find((s) => s.label === "Medidas")?.value ?? "",
      fabricId: index === 0 ? fabricLine?.fabricId : undefined,
      fabricVariantId: index === 0 ? fabricLine?.variantId : undefined,
      fabricMeters: index === 0 ? fabricLine?.quantity : undefined,
      materials: alternative.lines.filter((l) => l.kind === "material").map((l) => l.description),
      finishes: [],
      photos: item.photos.map((p) => p.mediaId),
      progress: [],
      startDate: isoDay(today),
      dueDate: isoDay(addDays(today, version.leadTime.max)),
      stage: stageId,
      stageHistory: stages.slice(0, stages.findIndex((s) => s.id === stageId) + 1).map((s) => ({ stage: s.id, at: today.toISOString(), by: "Sistema" })),
      notes: quote.request.comments,
      quality: [
        { id: "q1", label: "Medidas verificadas", done: false },
        { id: "q2", label: "Costuras y terminaciones", done: false },
        { id: "q3", label: "Limpieza y embalaje", done: false },
      ],
      total: Math.round(totals.total * share),
      balanceDue: Math.round(totals.balance * share),
      priority: quote.priority,
      tasks: [],
      createdAt: today.toISOString(),
    };
  });
  updateDb((d) => ({
    workOrders: [...created, ...d.workOrders],
    settings: { ...d.settings, counters: { ...d.settings.counters, workOrder: counter } },
    reservations: [
      ...d.reservations,
      ...created
        .filter((w) => w.fabricVariantId && w.fabricMeters)
        .map((w) => ({ id: uid("res"), fabricId: w.fabricId!, variantId: w.fabricVariantId!, meters: w.fabricMeters!, workOrderId: w.id, quoteId, createdAt: today.toISOString(), note: `Reserva para ${w.number}` })),
    ],
    quotes: d.quotes.map((q) =>
      q.id === quoteId ? { ...q, workOrderIds: created.map((w) => w.id), events: [...q.events, event("work_order", "sistema", `Se ${created.length > 1 ? "crearon las órdenes" : "creó la orden"} de trabajo ${created.map((w) => w.number).join(", ")}.`)] } : q,
    ),
  }));
  return created.map((w) => w.id);
}
