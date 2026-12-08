import type { Settings, StaffMember } from "@/domain";
import { defaultBrand } from "@/config/brand";
import { DEFAULT_PIPELINES } from "@/data/vocabulary";

export const STAFF: StaffMember[] = [
  { id: "stf_carolina", name: "Carolina Muñoz", role: "admin", email: "carolina@demo.local" },
  { id: "stf_diego", name: "Diego Fuentes", role: "ventas", email: "diego@demo.local" },
  { id: "stf_francisca", name: "Francisca Soto", role: "cotizador", email: "francisca@demo.local" },
  { id: "stf_hector", name: "Héctor Pizarro", role: "produccion", email: "hector@demo.local" },
  { id: "stf_marisol", name: "Marisol Lagos", role: "produccion", email: "marisol@demo.local" },
  { id: "stf_tomas", name: "Tomás Reyes", role: "produccion", email: "tomas@demo.local" },
  { id: "stf_ignacio", name: "Ignacio Vera", role: "logistica", email: "ignacio@demo.local" },
  { id: "stf_javiera", name: "Javiera Contreras", role: "atencion", email: "javiera@demo.local" },
];

export function buildSettings(): Settings {
  return {
    brand: { ...defaultBrand },
    brandColors: {},
    business: {
      phone: "+56 2 2000 0000",
      whatsapp: "+56 9 0000 0000",
      email: "hola@marca-demo.cl",
      address: "Av. Ejemplo 1234, Providencia",
      city: "Santiago",
      hours: [
        { days: "Lunes a viernes", hours: "10:00 – 19:00" },
        { days: "Sábado", hours: "10:00 – 14:00" },
      ],
      social: [
        { network: "instagram", handle: "@marca.demo" },
        { network: "pinterest", handle: "marca-demo" },
        { network: "facebook", handle: "marca.demo" },
      ],
    },
    announcements: [
      "Despacho sin costo sobre $59.990 en la Región Metropolitana",
      "Tus primeras 3 muestras de tela, sin costo",
      "Confección a medida y tapicería en taller propio",
    ],
    shipping: {
      freeThreshold: 59990,
      pickupAddress: "Taller · Av. Ejemplo 1234, Providencia",
      zones: [
        { id: "zone_rm", name: "Región Metropolitana", regions: ["Región Metropolitana"], cost: 4990, days: { min: 2, max: 4 }, installation: true },
        { id: "zone_centro", name: "Zona centro", regions: ["Valparaíso", "O'Higgins"], cost: 7990, days: { min: 3, max: 6 }, installation: true },
        { id: "zone_centro_sur", name: "Zona centro sur", regions: ["Maule", "Biobío", "Ñuble"], cost: 9990, days: { min: 4, max: 7 }, installation: false },
        { id: "zone_sur", name: "Zona sur", regions: ["La Araucanía", "Los Ríos", "Los Lagos"], cost: 11990, days: { min: 5, max: 9 }, installation: false },
        { id: "zone_norte", name: "Zona norte", regions: ["Coquimbo", "Atacama", "Antofagasta", "Tarapacá", "Arica y Parinacota"], cost: 12990, days: { min: 5, max: 9 }, installation: false },
        { id: "zone_austral", name: "Zona austral", regions: ["Aysén", "Magallanes"], cost: 15990, days: { min: 7, max: 12 }, installation: false },
      ],
    },
    samples: { unitPrice: 990, freeCount: 3, maxPerRequest: 10, shippingCost: 2990 },
    payments: { depositPct: 0.5 },
    taxRate: 0.19,
    coupons: [
      { code: "BIENVENIDA10", kind: "percent", value: 10, minSubtotal: 30000, description: "10 % en tu primera compra sobre $30.000", active: true },
      { code: "TALLER15", kind: "percent", value: 15, minSubtotal: 150000, description: "15 % en compras sobre $150.000", active: true },
      { code: "DEMO5000", kind: "fixed", value: 5000, minSubtotal: 40000, description: "$5.000 de descuento sobre $40.000", active: true },
    ],
    serviceTypes: [
      { id: "svc_retiro", name: "Retiro a domicilio", description: "Retiro de muebles para tapicería.", basePrice: 14990, active: true },
      { id: "svc_visita", name: "Visita técnica", description: "Evaluación en terreno.", basePrice: 14990, active: true },
      { id: "svc_medidas", name: "Toma de medidas", description: "Medición de ventanas, mesas o muebles.", basePrice: 14990, active: true },
      { id: "svc_instalacion", name: "Instalación de cortinas", description: "Instalación de rieles, barras y paños.", basePrice: 24990, active: true },
      { id: "svc_despacho", name: "Despacho de regreso", description: "Entrega del mueble terminado.", basePrice: 14990, active: true },
    ],
    roles: [
      { id: "admin", name: "Administración", description: "Acceso a todas las secciones.", sections: ["dashboard", "productos", "categorias", "atributos", "telas", "configuradores", "precios", "cotizaciones", "pedidos", "produccion", "inventario", "agenda", "clientes", "empresas", "colecciones", "contenido", "reportes", "configuracion"] },
      { id: "ventas", name: "Ventas", description: "Pedidos, clientes, empresas y cotizaciones.", sections: ["dashboard", "productos", "cotizaciones", "pedidos", "clientes", "empresas", "colecciones", "reportes"] },
      { id: "cotizador", name: "Cotizador", description: "Revisión y elaboración de presupuestos.", sections: ["dashboard", "cotizaciones", "telas", "configuradores", "precios", "clientes", "inventario"] },
      { id: "produccion", name: "Producción", description: "Órdenes de trabajo, inventario y agenda.", sections: ["dashboard", "produccion", "inventario", "agenda", "telas"] },
      { id: "logistica", name: "Logística", description: "Agenda, retiros, entregas e instalaciones.", sections: ["dashboard", "agenda", "pedidos", "produccion"] },
      { id: "atencion", name: "Atención al cliente", description: "Pedidos, cotizaciones y clientes.", sections: ["dashboard", "pedidos", "cotizaciones", "clientes", "agenda", "contenido"] },
    ],
    pipelines: structuredClone(DEFAULT_PIPELINES),
    counters: { order: 10320, quote: 120, workOrder: 470 },
  };
}
