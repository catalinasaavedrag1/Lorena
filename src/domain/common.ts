export type ID = string;
/** Fecha-hora ISO 8601. */
export type ISODateTime = string;
/** Fecha YYYY-MM-DD. */
export type ISODate = string;
/** Pesos chilenos, enteros. */
export type CLP = number;
/** Centímetros. */
export type Cm = number;

/**
 * Referencia a un medio subido por el usuario o el administrador.
 * Formato `idb:<id>` (IndexedDB). Las imágenes demostrativas se generan
 * de forma procedural a partir de los datos (ver components/art).
 */
export type MediaRef = string;

export interface Range {
  min: number;
  max: number;
}

export type Availability = "in_stock" | "low_stock" | "made_to_order" | "on_request" | "out_of_stock";

export interface Address {
  id: ID;
  label: string;
  recipient: string;
  phone: string;
  street: string;
  number: string;
  apartment?: string;
  region: string;
  comuna: string;
  notes?: string;
  isDefault?: boolean;
}

export interface LabelValue {
  label: string;
  value: string;
}

/** Fotografía adjunta a una solicitud / configuración. */
export interface PhotoRef {
  id: ID;
  slot: string;
  mediaId: MediaRef;
  name: string;
}
