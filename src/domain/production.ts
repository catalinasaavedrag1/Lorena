import type { CLP, ID, ISODate, ISODateTime, MediaRef } from "./common";

export type WorkKind = "tapiceria" | "confeccion" | "instalacion";

export interface WorkStageDef {
  id: string;
  label: string;
  /** Descripción para el cliente. */
  description: string;
}

export interface ProductionTask {
  id: ID;
  workOrderId: ID;
  title: string;
  kind: "corte" | "confeccion" | "tapizado" | "terminaciones" | "calidad" | "evaluacion" | "retiro" | "entrega" | "instalacion";
  assigneeId?: ID;
  date: ISODate;
  hours: number;
  done: boolean;
}

export interface ProgressEntry {
  id: ID;
  at: ISODateTime;
  caption: string;
  stage: string;
  media?: MediaRef;
  /** Color predominante para la ilustración de avance cuando no hay foto. */
  hex?: string;
}

export interface WorkOrder {
  id: ID;
  number: string;
  kind: WorkKind;
  customerId: ID;
  quoteId?: ID;
  orderId?: ID;
  title: string;
  /** Producto o mueble. */
  subject: string;
  dimensions: string;
  fabricId?: ID;
  fabricVariantId?: ID;
  fabricMeters?: number;
  materials: string[];
  finishes: string[];
  photos: MediaRef[];
  progress: ProgressEntry[];
  assigneeId?: ID;
  startDate: ISODate;
  dueDate: ISODate;
  stage: string;
  stageHistory: Array<{ stage: string; at: ISODateTime; note?: string; by?: string }>;
  notes: string;
  quality: Array<{ id: string; label: string; done: boolean }>;
  total: CLP;
  balanceDue: CLP;
  priority: "normal" | "alta";
  tasks: ProductionTask[];
  createdAt: ISODateTime;
}

/** Una instalación es una orden de trabajo con su propio flujo de estados. */
export type Installation = WorkOrder & { kind: "instalacion" };

export type AppointmentKind = "visita_tecnica" | "toma_medidas" | "retiro" | "entrega" | "instalacion";
export type AppointmentStatus = "solicitada" | "agendada" | "reprogramada" | "realizada" | "cancelada";

export interface Appointment {
  id: ID;
  kind: AppointmentKind;
  customerId: ID;
  title: string;
  date: ISODate;
  slot: string;
  assigneeId?: ID;
  status: AppointmentStatus;
  address: string;
  comuna: string;
  quoteId?: ID;
  workOrderId?: ID;
  orderId?: ID;
  notes: string;
  history: Array<{ at: ISODateTime; note: string }>;
}
