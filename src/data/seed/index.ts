/**
 * Generador del seed demostrativo. Es determinista para un mismo `anchor`
 * (fecha de referencia): el servidor usa un ancla fija y el cliente, en su
 * primera visita, regenera el seed con la fecha actual.
 */
import type { Db } from "@/domain";
import { APP } from "@/config/app";
import { addDays } from "@/lib/dates";
import { buildAttributes } from "./attributes";
import { buildCategories } from "./categories";
import { COLLECTIONS } from "./collections";
import { buildConfigurators } from "./configurators";
import { buildContent } from "./content";
import { buildFabrics } from "./fabrics";
import { FABRIC_APPLICATIONS, MATERIALS } from "./materials";
import { buildBoards, buildCompanies, buildCustomers, buildMeasurements, buildProjects } from "./people";
import { buildPricing } from "./pricing";
import { PRODUCT_TYPES } from "./product-types";
import { buildProducts } from "./products";
import { buildRooms } from "./rooms";
import { STAFF, buildSettings } from "./settings";
import { buildTransactions } from "./transactions";

export { DEMO_CUSTOMER_ID } from "./people";

export function buildSeedDb(anchor: string = APP.seedAnchor): Db {
  const past = (days: number) => addDays(anchor, days).toISOString();
  const settings = buildSettings();
  const fabrics = buildFabrics(past(-200));
  const productTypes = structuredClone(PRODUCT_TYPES);
  const products = buildProducts(fabrics, productTypes, past(-180));
  const customers = buildCustomers(anchor);
  const tx = buildTransactions({ anchor, products, fabrics, customers, settings });
  return {
    version: APP.dbVersion,
    settings,
    staff: structuredClone(STAFF),
    attributes: buildAttributes(),
    productTypes,
    categories: buildCategories(),
    products,
    materials: structuredClone(MATERIALS),
    fabricApplications: structuredClone(FABRIC_APPLICATIONS),
    fabrics,
    fabricRolls: tx.rolls,
    reservations: tx.reservations,
    collections: structuredClone(COLLECTIONS),
    rooms: buildRooms(products, fabrics),
    configurators: buildConfigurators(past(-30)),
    pricing: buildPricing(past(-30)),
    customers,
    companies: buildCompanies(anchor),
    measurements: buildMeasurements(anchor),
    configurations: [],
    quotes: tx.quotes,
    orders: tx.orders,
    workOrders: tx.workOrders,
    appointments: tx.appointments,
    projects: buildProjects(anchor),
    boards: buildBoards(anchor),
    conversations: [],
    content: buildContent(anchor),
    notifications: tx.notifications,
  };
}
