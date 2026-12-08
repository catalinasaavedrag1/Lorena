import type { CLP, ID, ISODateTime, LabelValue, PhotoRef, Range } from "./common";
import type { ConfigValues, ConfiguratorId } from "./configurator";
import type { PriceBreakdown } from "./pricing";

export type QuoteStatus =
  | "borrador"
  | "recibida"
  | "en_revision"
  | "info_pendiente"
  | "enviado"
  | "modificacion"
  | "aprobado"
  | "rechazado"
  | "vencido"
  | "cancelado";

export type QuoteKind = "tapiceria" | "confeccion" | "instalacion" | "empresa" | "asesoria";

export interface QuoteRequestItem {
  id: ID;
  configuratorId?: ConfiguratorId;
  productId?: ID;
  title: string;
  quantity: number;
  summary: LabelValue[];
  values?: ConfigValues;
  photos: PhotoRef[];
  estimate?: PriceBreakdown;
}

export interface QuoteContact {
  name: string;
  email: string;
  phone: string;
  region: string;
  comuna: string;
  address?: string;
}

export interface QuoteRequest {
  channel: "web" | "empresas" | "asesor" | "telefono";
  kind: QuoteKind;
  items: QuoteRequestItem[];
  contact: QuoteContact;
  logistics: string[];
  comments: string;
  preferences?: string;
  companyId?: ID;
  projectId?: ID;
}

export type QuoteLineKind =
  | "fabric"
  | "material"
  | "labor"
  | "accessory"
  | "transport"
  | "installation"
  | "service"
  | "other";

export interface QuoteLine {
  id: ID;
  kind: QuoteLineKind;
  description: string;
  fabricId?: ID;
  variantId?: ID;
  quantity: number;
  unit: "m" | "un" | "m²" | "hr" | "servicio" | "gl";
  unitPrice: CLP;
}

export interface QuoteAlternative {
  id: ID;
  label: string;
  title: string;
  description?: string;
  lines: QuoteLine[];
  discountPct: number;
  recommended?: boolean;
}

export interface QuoteVersion {
  id: ID;
  number: number;
  createdAt: ISODateTime;
  createdBy?: ID;
  validUntil: ISODateTime;
  alternatives: QuoteAlternative[];
  leadTime: Range;
  depositPct: number;
  notes: string;
  terms: string;
  sentAt?: ISODateTime;
}

export interface QuoteTotals {
  net: CLP;
  discount: CLP;
  tax: CLP;
  total: CLP;
  deposit: CLP;
  balance: CLP;
}

export interface QuoteEvent {
  id: ID;
  at: ISODateTime;
  type: "status" | "comment" | "version" | "payment" | "info_request" | "client_response" | "work_order";
  status?: QuoteStatus;
  by: "cliente" | "equipo" | "sistema";
  byName?: string;
  message?: string;
  /** Visible para el cliente. */
  public: boolean;
}

export interface QuoteApproval {
  versionId: ID;
  alternativeId: ID;
  approvedAt: ISODateTime;
  /** Copia histórica inmutable del presupuesto aprobado. */
  snapshot: {
    version: QuoteVersion;
    alternative: QuoteAlternative;
    totals: QuoteTotals;
    request: QuoteRequest;
  };
}

export interface Quote {
  id: ID;
  number: string;
  customerId: ID;
  companyId?: ID;
  kind: QuoteKind;
  status: QuoteStatus;
  priority: "normal" | "alta";
  assigneeId?: ID;
  request: QuoteRequest;
  versions: QuoteVersion[];
  events: QuoteEvent[];
  approval?: QuoteApproval;
  depositOrderId?: ID;
  workOrderIds: ID[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
