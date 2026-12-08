/**
 * Clientes, sesión simulada y medidas guardadas.
 * El inicio de sesión es una simulación: no hay contraseñas ni autenticación real.
 */
import type { Address, Customer, Db, MeasurementData, MeasurementKind, MeasurementProfile, StaffMember } from "@/domain";
import { uid } from "@/lib/ids";
import { normalize } from "@/lib/text";
import { DEMO_CUSTOMER_ID } from "@/data/seed";
import { entity, getDb, removeEntity, upsertEntity } from "@/store/db-store";
import { getSession, updateSession } from "@/store/session-store";

export { DEMO_CUSTOMER_ID };

export const customerById = (db: Db, id: string | undefined) => db.customers.find((c) => c.id === id);
export const customerByEmail = (db: Db, email: string) => db.customers.find((c) => normalize(c.email) === normalize(email));

export interface ContactInput {
  name: string;
  email: string;
  phone: string;
  rut?: string;
  region?: string;
  comuna?: string;
  street?: string;
  number?: string;
  companyId?: string;
}

/** Busca un cliente por correo o lo crea (compras como invitado y solicitudes). */
export function findOrCreateCustomer(input: ContactInput): Customer {
  const db = getDb();
  const existing = customerByEmail(db, input.email);
  if (existing) return existing;
  const now = new Date().toISOString();
  const customer: Customer = {
    id: uid("cus"),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    rut: input.rut,
    kind: input.companyId ? "empresa" : "persona",
    companyId: input.companyId,
    addresses:
      input.region && input.comuna
        ? [{ id: uid("adr"), label: "Principal", recipient: input.name, phone: input.phone, street: input.street ?? "", number: input.number ?? "", region: input.region, comuna: input.comuna, isDefault: true }]
        : [],
    preferences: { styles: [], colors: [], notes: "", newsletter: false },
    communications: [{ id: uid("com"), at: now, channel: "web", summary: "Cliente creado desde la tienda." }],
    tags: [],
    createdAt: now,
  };
  upsertEntity("customers", customer);
  return customer;
}

export function signIn(customerId: string) {
  updateSession(() => ({ customerId }));
}

/** Ingreso simulado con la cuenta demostrativa. */
export function signInDemo() {
  signIn(DEMO_CUSTOMER_ID);
}

export function signInWithEmail(email: string): { ok: boolean; message?: string } {
  const c = customerByEmail(getDb(), email);
  if (!c) return { ok: false, message: "No encontramos una cuenta con ese correo en los datos demostrativos. Puedes crear una o ingresar con la cuenta demo." };
  signIn(c.id);
  return { ok: true };
}

export function signUp(input: ContactInput) {
  const c = findOrCreateCustomer(input);
  signIn(c.id);
  return c;
}

export function signOut() {
  updateSession(() => ({ customerId: undefined }));
}

export const currentCustomerId = () => getSession().customerId;

export function updateCustomer(id: string, patch: Partial<Customer>) {
  entity("customers").patch(id, patch);
}

export function saveAddress(customerId: string, address: Omit<Address, "id"> & { id?: string }) {
  entity("customers").update(customerId, (c) => {
    const id = address.id ?? uid("adr");
    const next = { ...address, id } as Address;
    let addresses = c.addresses.some((a) => a.id === id) ? c.addresses.map((a) => (a.id === id ? next : a)) : [...c.addresses, next];
    if (next.isDefault || addresses.length === 1) addresses = addresses.map((a) => ({ ...a, isDefault: a.id === id }));
    return { addresses };
  });
}

export function deleteAddress(customerId: string, addressId: string) {
  entity("customers").update(customerId, (c) => ({ addresses: c.addresses.filter((a) => a.id !== addressId) }));
}

// ——— Medidas guardadas

export const measurementsOf = (db: Db, customerId: string | undefined, kind?: MeasurementKind) =>
  db.measurements.filter((m) => m.customerId === customerId && (!kind || m.kind === kind)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export function saveMeasurement(input: { id?: string; customerId: string; name: string; room: string; data: MeasurementData; photos?: string[] }) {
  const now = new Date().toISOString();
  const existing = input.id ? getDb().measurements.find((m) => m.id === input.id) : undefined;
  const profile: MeasurementProfile = {
    id: existing?.id ?? uid("msr"),
    customerId: input.customerId,
    name: input.name,
    room: input.room,
    kind: input.data.kind,
    data: input.data,
    photos: input.photos ?? existing?.photos ?? [],
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  upsertEntity("measurements", profile);
  return profile;
}

export function deleteMeasurement(id: string) {
  removeEntity("measurements", id);
}

/** Valores de configurador a partir de un perfil de medidas guardado. */
export function measurementToValues(profile: MeasurementProfile): Record<string, unknown> {
  const d = profile.data;
  switch (d.kind) {
    case "window":
      return { windowWidth: d.windowWidth, railWidth: d.railWidth, railToFloor: d.railToFloor, ...(d.railToSill ? { railToSill: d.railToSill } : {}), panels: String(d.panels), mount: d.mount, windowName: profile.name };
    case "table":
      return { shape: d.shape, ...(d.shape === "redonda" ? { diameter: d.diameter ?? d.length } : d.shape === "cuadrada" ? { side: d.length } : { length: d.length, width: d.width }), height: d.height };
    case "bed":
      return { preset: d.preset || "personalizada", mattressWidth: d.mattressWidth, mattressLength: d.mattressLength, mattressHeight: d.mattressHeight };
    case "furniture":
      return {
        furniture: d.furnitureType,
        totalWidth: d.totalWidth,
        totalHeight: d.totalHeight,
        depth: d.depth,
        ...(d.seatWidth ? { seatWidth: d.seatWidth } : {}),
        ...(d.seatDepth ? { seatDepth: d.seatDepth } : {}),
        ...(d.backHeight ? { backHeight: d.backHeight } : {}),
        ...(d.armHeight ? { armHeight: d.armHeight } : {}),
        ...(d.armWidth ? { armWidth: d.armWidth } : {}),
        ...(d.cushions != null ? { cushions: d.cushions } : {}),
        ...(d.modules ? { modules: d.modules } : {}),
      };
    default:
      return {};
  }
}

// ——— Equipo (roles simulados del panel)

export function signInStaff(member: StaffMember) {
  updateSession(() => ({ staffId: member.id, staffRole: member.role }));
}
export function signOutStaff() {
  updateSession(() => ({ staffId: undefined, staffRole: undefined }));
}
