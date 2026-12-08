import type { ID, ISODateTime, MediaRef } from "./common";
import type { ProductRender } from "./catalog";
import type { ConfiguratorId } from "./configurator";

export type RoomType = "dormitorio" | "living" | "comedor" | "terraza" | "infantil" | "comercial";

export type SceneLayout = "bedroom" | "living" | "dining" | "terrace" | "kids" | "commercial";

export interface ScenePalette {
  wall: string;
  floor: string;
  wood: string;
  accent: string;
  /** Intensidad de la luz natural (0–1). */
  light: number;
}

export interface RoomHotspot {
  id: ID;
  /** Elemento de la escena al que corresponde (define su color). */
  slot: string;
  /** Posición en porcentaje sobre la imagen. */
  x: number;
  y: number;
  productId?: ID;
  variantId?: ID;
  fabricId?: ID;
  fabricVariantId?: ID;
  label?: string;
}

export interface Room {
  id: ID;
  slug: string;
  name: string;
  type: RoomType;
  title: string;
  description: string;
  collectionId?: ID;
  layout: SceneLayout;
  palette: ScenePalette;
  hotspots: RoomHotspot[];
  /** Colores de elementos sin producto asociado (slot → hex). */
  decor: Record<string, string>;
  tips: string[];
  order: number;
  featured: boolean;
  active: boolean;
}

export interface Collection {
  id: ID;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  palette: string[];
  /** Ambiente que ilustra la colección. */
  roomId?: ID;
  season?: string;
  order: number;
  featured: boolean;
  active: boolean;
}

export type ArticleKind = "articulo" | "guia" | "paleta";

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "list"; items: string[] }
  | { type: "tip"; text: string }
  | { type: "palette"; colors: Array<{ hex: string; name: string }> }
  | { type: "diagram"; diagram: string; caption: string };

export interface Article {
  id: ID;
  slug: string;
  title: string;
  kind: ArticleKind;
  excerpt: string;
  body: ArticleBlock[];
  readingMinutes: number;
  publishedAt: ISODateTime;
  cover: { render: ProductRender | "room"; hex: string; roomId?: ID };
  tags: string[];
  relatedProductIds: ID[];
  relatedFabricIds: ID[];
  configuratorId?: ConfiguratorId;
  active: boolean;
}

export type ContentBlockType = "hero" | "announcement" | "banner" | "section";

export interface ContentBlock {
  id: ID;
  /** Ubicación lógica: home.hero, home.custom, home.upholstery, global.announcement… */
  key: string;
  type: ContentBlockType;
  eyebrow?: string;
  title: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  cta2Label?: string;
  cta2Href?: string;
  media?: MediaRef;
  roomId?: ID;
  productIds?: ID[];
  active: boolean;
  order: number;
}

export interface FaqEntry {
  id: ID;
  topic: string;
  question: string;
  answer: string;
  order: number;
}

export interface HelpPage {
  id: ID;
  slug: string;
  title: string;
  summary: string;
  sections: Array<{ title: string; body: string }>;
}

export interface BeforeAfterProject {
  id: ID;
  title: string;
  furniture: "sofa" | "armchair" | "wingchair" | "chair" | "headboard";
  description: string;
  beforeHex: string;
  afterHex: string;
  fabricId?: ID;
  beforeMedia?: MediaRef;
  afterMedia?: MediaRef;
  durationDays: number;
  active: boolean;
}

export type NavItemKind = "category" | "configurators" | "inspiration" | "link";

export interface NavItem {
  id: ID;
  label: string;
  kind: NavItemKind;
  categoryId?: ID;
  href?: string;
  order: number;
  visible: boolean;
}

export interface ContentState {
  blocks: ContentBlock[];
  navigation: NavItem[];
  articles: Article[];
  faqs: FaqEntry[];
  helpPages: HelpPage[];
  gallery: BeforeAfterProject[];
}
