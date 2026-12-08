import type { Attribute, Category, Product, ProductType } from "./catalog";
import type { ConfiguratorSchema, ProductConfiguration } from "./configurator";
import type { Fabric, FabricApplication, FabricRoll, InventoryReservation, Material } from "./fabric";
import type { PricingRuleSet } from "./pricing";
import type { Quote } from "./quote";
import type { Order } from "./order";
import type { Appointment, WorkOrder } from "./production";
import type { Company, Customer, InspirationBoard, MeasurementProfile, Project, StaffMember } from "./customer";
import type { Collection, ContentState, Room } from "./content";
import type { AdvisorConversation } from "./advisor";
import type { AdminNotification, Settings } from "./settings";

/**
 * Base de datos simulada del frontend. Única fuente de verdad para todas
 * las entidades maestras y transaccionales. Se persiste en localStorage.
 */
export interface Db {
  version: number;
  settings: Settings;
  staff: StaffMember[];
  attributes: Attribute[];
  productTypes: ProductType[];
  categories: Category[];
  products: Product[];
  materials: Material[];
  fabricApplications: FabricApplication[];
  fabrics: Fabric[];
  fabricRolls: FabricRoll[];
  reservations: InventoryReservation[];
  collections: Collection[];
  rooms: Room[];
  configurators: ConfiguratorSchema[];
  pricing: PricingRuleSet[];
  customers: Customer[];
  companies: Company[];
  measurements: MeasurementProfile[];
  configurations: ProductConfiguration[];
  quotes: Quote[];
  orders: Order[];
  workOrders: WorkOrder[];
  appointments: Appointment[];
  projects: Project[];
  boards: InspirationBoard[];
  conversations: AdvisorConversation[];
  content: ContentState;
  notifications: AdminNotification[];
}

export type DbCollectionKey = {
  [K in keyof Db]: Db[K] extends Array<unknown> ? K : never;
}[keyof Db];
