import type { Address, ID, ISODateTime, MediaRef } from "./common";

export interface Customer {
  id: ID;
  name: string;
  email: string;
  phone: string;
  rut?: string;
  kind: "persona" | "empresa";
  companyId?: ID;
  addresses: Address[];
  preferences: { styles: string[]; colors: string[]; notes: string; newsletter: boolean };
  communications: Array<{ id: ID; at: ISODateTime; channel: "email" | "telefono" | "whatsapp" | "visita" | "web"; summary: string; by?: string }>;
  tags: string[];
  createdAt: ISODateTime;
}

export type MeasurementKind = "window" | "table" | "bed" | "furniture";

export interface WindowProfile {
  kind: "window";
  windowWidth: number;
  railWidth: number;
  /** Altura desde el riel hasta el piso. */
  railToFloor: number;
  /** Altura desde el riel hasta el alféizar. */
  railToSill?: number;
  panels: number;
  mount: "muro" | "cielo";
}

export interface TableProfile {
  kind: "table";
  shape: "rectangular" | "cuadrada" | "redonda" | "ovalada";
  length?: number;
  width?: number;
  diameter?: number;
  height: number;
  seats?: number;
}

export interface BedProfile {
  kind: "bed";
  preset: string;
  mattressWidth: number;
  mattressLength: number;
  mattressHeight: number;
}

export type FurnitureType =
  | "sofa-2"
  | "sofa-3"
  | "sofa-4"
  | "seccional-l"
  | "sofa-u"
  | "chaise-longue"
  | "sillon"
  | "sitial"
  | "silla"
  | "respaldo-cama"
  | "banqueta"
  | "otro";

export interface FurnitureProfile {
  kind: "furniture";
  furnitureType: FurnitureType;
  totalWidth: number;
  totalHeight: number;
  depth: number;
  seatWidth?: number;
  seatDepth?: number;
  backHeight?: number;
  armHeight?: number;
  armWidth?: number;
  cushions?: number;
  modules?: number;
}

export type MeasurementData = WindowProfile | TableProfile | BedProfile | FurnitureProfile;

export interface MeasurementProfile {
  id: ID;
  customerId: ID;
  name: string;
  room: string;
  kind: MeasurementKind;
  data: MeasurementData;
  photos: MediaRef[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type CompanyIndustry =
  | "hotel"
  | "restaurante"
  | "vina"
  | "eventos"
  | "arquitectura"
  | "diseno"
  | "decoracion"
  | "inmobiliaria"
  | "otro";

export interface Company {
  id: ID;
  name: string;
  rut: string;
  industry: CompanyIndustry;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  comuna: string;
  status: "pendiente" | "activa" | "suspendida";
  discountPct: number;
  customerIds: ID[];
  notes: string;
  createdAt: ISODateTime;
}

export interface ProjectItem {
  id: ID;
  kind: "product" | "fabric" | "service" | "configuration" | "measurement";
  refId: ID;
  variantId?: ID;
  quantity: number;
  notes?: string;
}

export interface ProjectRoom {
  id: ID;
  name: string;
  items: ProjectItem[];
}

export interface Project {
  id: ID;
  name: string;
  customerId: ID;
  companyId?: ID;
  rooms: ProjectRoom[];
  status: "borrador" | "cotizando" | "en_curso" | "terminado";
  quoteIds: ID[];
  files: Array<{ id: ID; name: string; mediaId?: MediaRef; size: number; addedAt: ISODateTime }>;
  notes: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type BoardItemKind = "room" | "product" | "fabric" | "color" | "configuration" | "note" | "photo";

export interface BoardItem {
  id: ID;
  kind: BoardItemKind;
  refId?: ID;
  variantId?: ID;
  hex?: string;
  label?: string;
  text?: string;
  mediaId?: MediaRef;
  addedAt: ISODateTime;
}

export interface InspirationBoard {
  id: ID;
  customerId?: ID;
  name: string;
  description: string;
  items: BoardItem[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type StaffRole = "admin" | "ventas" | "cotizador" | "produccion" | "logistica" | "atencion";

export interface StaffMember {
  id: ID;
  name: string;
  role: StaffRole;
  email: string;
}
