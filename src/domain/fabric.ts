import type { Availability, CLP, ID, ISODateTime, MediaRef } from "./common";

export type TextureKind =
  | "lino"
  | "algodon"
  | "percal"
  | "saten"
  | "terciopelo"
  | "boucle"
  | "chenilla"
  | "lona"
  | "gasa"
  | "jacquard"
  | "tweed"
  | "blackout"
  | "punto";

export type PatternKind = "liso" | "rayas" | "cuadros" | "espiga" | "floral" | "geometrico" | "damasco" | "ikat";

export type Transparency = "translucido" | "semitransparente" | "opaco" | "blackout";
export type FabricUsage = "interior" | "exterior" | "mixto";

export type FabricApplicationId =
  | "cortinas"
  | "visillos"
  | "manteles"
  | "sabanas"
  | "cojines"
  | "fundas"
  | "tapiceria";

export interface FabricApplication {
  id: FabricApplicationId;
  name: string;
  description: string;
  /** Resistencia mínima recomendada (ciclos Martindale). */
  minAbrasion?: number;
}

export interface Material {
  id: ID;
  slug: string;
  name: string;
  description: string;
}

export interface FabricVariant {
  id: ID;
  fabricId: ID;
  colorId: ID;
  name: string;
  hex: string;
  accentHex?: string;
  /** Disponibilidad declarada; la disponibilidad real se calcula con los rollos. */
  availability: Availability;
}

export interface Fabric {
  id: ID;
  slug: string;
  code: string;
  name: string;
  materialId: ID;
  composition: string;
  collectionId?: ID;
  texture: TextureKind;
  pattern: PatternKind;
  patternRepeat?: { verticalCm: number; horizontalCm: number };
  variants: FabricVariant[];
  rollWidthCm: number;
  pricePerMeter: CLP;
  weightGsm: number;
  /** Ciclos Martindale. */
  abrasionCycles: number;
  transparency: Transparency;
  stainResistant: boolean;
  petFriendly: boolean;
  usage: FabricUsage;
  care: string[];
  /** Encogimiento estimado (fracción, ej. 0.03 = 3 %). */
  shrinkage: number;
  applications: FabricApplicationId[];
  sampleAvailable: boolean;
  restockDays: number;
  /** Admite confección con la tela girada (rollo ancho, sin costuras verticales). */
  railroadable: boolean;
  description: string;
  reorderPointM: number;
  photos: MediaRef[];
  featured: boolean;
  active: boolean;
  createdAt: ISODateTime;
}

/** Filtro declarativo sobre el catálogo maestro de telas. */
export interface FabricFilter {
  materialIds?: ID[];
  textures?: TextureKind[];
  stainResistant?: boolean;
  petFriendly?: boolean;
  usage?: FabricUsage[];
  transparency?: Transparency[];
  applications?: FabricApplicationId[];
  samplesOnly?: boolean;
}

export interface FabricRoll {
  id: ID;
  fabricId: ID;
  variantId: ID;
  lot: string;
  lengthM: number;
  remainingM: number;
  location: string;
  receivedAt: ISODateTime;
  isRemnant: boolean;
}

export interface InventoryReservation {
  id: ID;
  fabricId: ID;
  variantId: ID;
  rollId?: ID;
  meters: number;
  workOrderId?: ID;
  quoteId?: ID;
  createdAt: ISODateTime;
  note: string;
}

/** Muestra física de una variante de tela. */
export interface FabricSample {
  fabricId: ID;
  variantId: ID;
}

/** Selección de tela dentro de un configurador. */
export interface FabricChoice {
  fabricId: ID;
  variantId: ID;
}

export interface FabricStock {
  meters: number;
  reserved: number;
  available: number;
  rolls: number;
  remnants: number;
  availability: Availability;
}

export type FabricPrice = CLP;
