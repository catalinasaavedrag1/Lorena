import type { BrandIdentity } from "@/config/brand";
import type { BrandColorKey } from "@/design-system/tokens";
import type { CLP, ID, ISODateTime, Range } from "./common";
import type { Coupon } from "./order";
import type { StaffRole } from "./customer";
import type { WorkKind, WorkStageDef } from "./production";

export interface ShippingZone {
  id: ID;
  name: string;
  regions: string[];
  cost: CLP;
  days: Range;
  installation: boolean;
}

export type AdminSection =
  | "dashboard"
  | "productos"
  | "categorias"
  | "atributos"
  | "telas"
  | "configuradores"
  | "precios"
  | "cotizaciones"
  | "pedidos"
  | "produccion"
  | "inventario"
  | "agenda"
  | "clientes"
  | "empresas"
  | "colecciones"
  | "contenido"
  | "reportes"
  | "configuracion";

export interface RoleProfile {
  id: StaffRole;
  name: string;
  description: string;
  sections: AdminSection[];
}

export interface ServiceType {
  id: ID;
  name: string;
  description: string;
  basePrice: CLP;
  active: boolean;
}

export interface AdminNotification {
  id: ID;
  at: ISODateTime;
  title: string;
  body: string;
  href: string;
  read: boolean;
}

export interface Settings {
  brand: BrandIdentity;
  brandColors: Partial<Record<BrandColorKey, string>>;
  business: {
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    city: string;
    hours: Array<{ days: string; hours: string }>;
    social: Array<{ network: "instagram" | "pinterest" | "facebook"; handle: string }>;
  };
  announcements: string[];
  shipping: { freeThreshold: CLP; zones: ShippingZone[]; pickupAddress: string };
  samples: { unitPrice: CLP; freeCount: number; maxPerRequest: number; shippingCost: CLP };
  payments: { depositPct: number };
  taxRate: number;
  coupons: Coupon[];
  serviceTypes: ServiceType[];
  roles: RoleProfile[];
  /** Flujos de estados por tipo de trabajo (etiquetas editables). */
  pipelines: Record<WorkKind, WorkStageDef[]>;
  counters: { order: number; quote: number; workOrder: number };
}
