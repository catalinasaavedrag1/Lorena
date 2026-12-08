import type { CLP, ID, ISODateTime, MediaRef, Range } from "./common";
import type { ConfiguratorId } from "./configurator";
import type { FabricFilter, PatternKind, TextureKind } from "./fabric";
import type { RoomType } from "./content";

/** Compra directa · Confección a medida · Servicio personalizado. */
export type CommerceMode = "direct" | "made_to_measure" | "service";

/** Precio fijo · calculado · referencial (estimación) · cotización manual. */
export type PriceMode = "fixed" | "calculated" | "reference" | "quote";

export type AttributeKind = "color" | "select" | "multiselect" | "boolean";

export interface AttributeValue {
  id: ID;
  attributeId: ID;
  label: string;
  slug: string;
  hex?: string;
  order: number;
  synonyms?: string[];
}

export interface Attribute {
  id: ID;
  slug: string;
  name: string;
  kind: AttributeKind;
  filterable: boolean;
  description?: string;
  order: number;
  values: AttributeValue[];
}

/** Tipo de render procedural usado para representar un producto. */
export type ProductRender =
  | "folded-stack"
  | "bed-set"
  | "duvet"
  | "quilt"
  | "pillowcase"
  | "throw"
  | "bed-runner"
  | "headboard"
  | "cushion"
  | "cushion-round"
  | "cushion-rect"
  | "bolster"
  | "curtain"
  | "sheer"
  | "rod"
  | "tablecloth"
  | "tablecloth-round"
  | "runner"
  | "placemat"
  | "napkin"
  | "sofa-cover"
  | "armchair-cover"
  | "chair-cover"
  | "protector"
  | "sofa"
  | "armchair"
  | "wingchair"
  | "chair"
  | "foam"
  | "fabric-bolt";

export interface ProductType {
  id: ID;
  name: string;
  render: ProductRender;
  commerceMode: CommerceMode;
  defaultPriceMode: PriceMode;
  /** Atributos aplicables (definen filtros dinámicos por categoría). */
  attributeIds: ID[];
  variantAxes: Array<"color" | "size">;
  configuratorId?: ConfiguratorId;
  unitLabel: string;
}

export type ProductBadge = "nuevo" | "mas-vendido" | "destacado" | "temporada" | "oferta";

export interface ProductVariant {
  id: ID;
  sku: string;
  colorId?: ID;
  sizeId?: ID;
  price: CLP;
  compareAtPrice?: CLP;
  stock: number;
  reorderPoint: number;
  dimensions?: string;
  /** Si es true, se fabrica bajo pedido aunque no haya stock. */
  madeToOrder?: boolean;
}

export interface Product {
  id: ID;
  slug: string;
  sku: string;
  name: string;
  typeId: ID;
  categoryId: ID;
  extraCategoryIds: ID[];
  commerceMode: CommerceMode;
  priceMode: PriceMode;
  /** Precio fijo o precio "desde". */
  basePrice: CLP;
  shortDescription: string;
  description: string;
  features: string[];
  care: string[];
  composition: string;
  materialId?: ID;
  /** attributeId → valores. */
  attributes: Record<ID, ID[]>;
  variants: ProductVariant[];
  collectionIds: ID[];
  roomTypes: RoomType[];
  relatedIds: ID[];
  complementaryIds: ID[];
  compatibleFabricIds: ID[];
  /** Tela de origen (permite solicitar muestra). */
  fabricId?: ID;
  configuratorId?: ConfiguratorId;
  leadTime: Range;
  badges: ProductBadge[];
  /** Solo si el producto no proviene de una tela maestra (si no, se heredan de la tela). */
  pattern?: PatternKind;
  texture?: TextureKind;
  /** Fotografías subidas desde administración (reemplazan el render). */
  photos: MediaRef[];
  salesCount: number;
  createdAt: ISODateTime;
  active: boolean;
  /** Parámetros del servicio (solo commerceMode = service). */
  service?: { furniture: string; work: string };
}

export type CategoryKind = "products" | "fabrics" | "services";

export interface Category {
  id: ID;
  slug: string;
  name: string;
  parentId: ID | null;
  kind: CategoryKind;
  description: string;
  order: number;
  active: boolean;
  showInNav: boolean;
  /** Color representativo y render de la miniatura de navegación. */
  art: { render: ProductRender; hex: string };
  /** Para categorías de telas: filtro sobre el catálogo maestro. */
  fabricFilter?: FabricFilter;
  /** Subcategoría que lleva a un configurador. */
  configuratorId?: ConfiguratorId;
  /** Atributos de filtro adicionales/forzados (si no, se infieren de los productos). */
  filterAttributeIds?: ID[];
}
