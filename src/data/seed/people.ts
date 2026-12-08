import type { Company, Customer, InspirationBoard, MeasurementProfile, Project } from "@/domain";
import { addDays } from "@/lib/dates";
import { demoRut } from "@/lib/rut";
import { colorHex } from "./attributes";
import { fabVar, fabId } from "./fabrics";
import { prdId } from "./products";

/** Cliente demostrativo principal (se usa en el inicio de sesión simulado). */
export const DEMO_CUSTOMER_ID = "cus_valentina";

type CDef = [id: string, name: string, phone: string, comuna: string, street: string, opts?: Partial<Customer>];

const defs: CDef[] = [
  ["valentina", "Valentina Rojas", "+56 9 1111 2201", "Ñuñoa", "Los Alerces 2440", { tags: ["cliente frecuente"], preferences: { styles: ["Natural", "Mediterráneo"], colors: ["Verde oliva", "Terracota", "Crudo"], notes: "Prefiere fibras naturales. Tiene un perro mediano.", newsletter: true } }],
  ["matias", "Matías González", "+56 9 1111 2202", "Providencia", "Av. Italia 1180"],
  ["catalina", "Catalina Pérez", "+56 9 1111 2203", "Las Condes", "Martín de Zamora 4120"],
  ["sebastian", "Sebastián Díaz", "+56 9 1111 2204", "La Reina", "Valenzuela Llanos 330"],
  ["fernanda", "Fernanda Silva", "+56 9 1111 2205", "Vitacura", "Luis Carrera 2010"],
  ["joaquin", "Joaquín Morales", "+56 9 1111 2206", "Viña del Mar", "6 Norte 455"],
  ["antonia", "Antonia Castro", "+56 9 1111 2207", "Macul", "Exequiel Fernández 2900"],
  ["benjamin", "Benjamín Herrera", "+56 9 1111 2208", "La Florida", "Vicuña Mackenna 7400"],
  ["isidora", "Isidora Núñez", "+56 9 1111 2209", "Lo Barnechea", "La Dehesa 1200"],
  ["martin", "Martín Vargas", "+56 9 1111 2210", "Maipú", "Pajaritos 3200"],
  ["florencia", "Florencia Araya", "+56 9 1111 2211", "Concón", "Borgoño 15000"],
  ["cristobal", "Cristóbal Espinoza", "+56 9 1111 2212", "Puerto Varas", "San José 210"],
  ["paula", "Paula Méndez", "+56 9 1111 2213", "Pucón", "Camino al Volcán 3300", { kind: "empresa", companyId: "cmp_bosque-nativo" }],
  ["andres", "Andrés Rivas", "+56 9 1111 2214", "Valparaíso", "Almirante Montt 80", { kind: "empresa", companyId: "cmp_fogon-de-mar" }],
  ["camila", "Camila Torres", "+56 9 1111 2215", "Providencia", "Nueva de Lyon 72", { kind: "empresa", companyId: "cmp_estudio-lumbre" }],
  ["rodrigo", "Rodrigo Saavedra", "+56 9 1111 2216", "Santa Cruz", "Ruta I-50 km 12", { kind: "empresa", companyId: "cmp_cerro-alto" }],
];

const REGION_OF: Record<string, string> = {
  "Viña del Mar": "Valparaíso",
  Concón: "Valparaíso",
  Valparaíso: "Valparaíso",
  "Puerto Varas": "Los Lagos",
  Pucón: "La Araucanía",
  "Santa Cruz": "O'Higgins",
};

export function buildCustomers(anchor: string): Customer[] {
  return defs.map(([key, name, phone, comuna, street, opts], i) => {
    const [first, last] = name.split(" ") as [string, string];
    const email = `${first.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}.${last.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}@ejemplo.cl`;
    const region = REGION_OF[comuna] ?? "Región Metropolitana";
    const [streetName, num] = [street.replace(/\s\d+.*$/, ""), street.match(/\d+/)?.[0] ?? "100"];
    return {
      id: `cus_${key}`,
      name,
      email,
      phone,
      rut: demoRut(15000000 + i * 731_117),
      kind: "persona",
      addresses: [
        { id: `adr_${key}_1`, label: "Casa", recipient: name, phone, street: streetName, number: num, region, comuna, isDefault: true },
        ...(key === "valentina"
          ? [{ id: "adr_valentina_2", label: "Casa de campo", recipient: name, phone, street: "Camino Los Robles", number: "km 4", region: "Valparaíso", comuna: "Zapallar" }]
          : []),
      ],
      preferences: { styles: [], colors: [], notes: "", newsletter: i % 3 === 0 },
      communications:
        key === "valentina"
          ? [
              { id: "com_v1", at: addDays(anchor, -40).toISOString(), channel: "whatsapp", summary: "Consulta por telas resistentes a mascotas para sofá.", by: "Javiera Contreras" },
              { id: "com_v2", at: addDays(anchor, -12).toISOString(), channel: "email", summary: "Envío de presupuesto de retapizado con tres alternativas.", by: "Francisca Soto" },
            ]
          : [{ id: `com_${key}`, at: addDays(anchor, -10 - i).toISOString(), channel: "web", summary: "Registro en la tienda." }],
      tags: [],
      createdAt: addDays(anchor, -200 + i * 9).toISOString(),
      ...opts,
    } satisfies Customer;
  });
}

export function buildCompanies(anchor: string): Company[] {
  const C = (id: string, name: string, industry: Company["industry"], contact: string, comuna: string, status: Company["status"], discountPct: number, customerIds: string[], n: number, notes: string): Company => ({
    id: `cmp_${id}`,
    name,
    rut: demoRut(76100000 + n * 104_729),
    industry,
    contactName: contact,
    email: `contacto@${id}.ejemplo.cl`,
    phone: `+56 2 2000 01${String(n).padStart(2, "0")}`,
    address: "Dirección demostrativa",
    comuna,
    status,
    discountPct,
    customerIds,
    notes,
    createdAt: addDays(anchor, -120 + n * 15).toISOString(),
  });
  return [
    C("bosque-nativo", "Hotel Bosque Nativo", "hotel", "Paula Méndez", "Pucón", "activa", 12, ["cus_paula"], 1, "Renovación de 24 habitaciones por etapas."),
    C("fogon-de-mar", "Restaurante Fogón de Mar", "restaurante", "Andrés Rivas", "Valparaíso", "activa", 8, ["cus_andres"], 2, "Mantelería y tapizado de sillas del salón."),
    C("cerro-alto", "Viña Cerro Alto", "vina", "Rodrigo Saavedra", "Santa Cruz", "activa", 10, ["cus_rodrigo"], 3, "Sala de degustación y eventos."),
    C("la-quinta", "Centro de Eventos La Quinta", "eventos", "Marcela Ortiz", "Colina", "pendiente", 0, [], 4, "Solicitud de registro en revisión."),
    C("estudio-lumbre", "Estudio Lumbre Arquitectura", "arquitectura", "Camila Torres", "Providencia", "activa", 15, ["cus_camila"], 5, "Especifica cortinas para proyectos residenciales."),
    C("altamira", "Inmobiliaria Altamira", "inmobiliaria", "Pedro Lagos", "Las Condes", "pendiente", 0, [], 6, "Departamentos piloto."),
  ];
}

export function buildMeasurements(anchor: string): MeasurementProfile[] {
  const t = addDays(anchor, -30).toISOString();
  const M = (id: string, name: string, room: string, data: MeasurementProfile["data"]): MeasurementProfile => ({
    id: `msr_${id}`,
    customerId: "cus_valentina",
    name,
    room,
    kind: data.kind,
    data,
    photos: [],
    createdAt: t,
    updatedAt: t,
  });
  return [
    M("ventana-dormitorio", "Ventana dormitorio principal", "Dormitorio", { kind: "window", windowWidth: 160, railWidth: 190, railToFloor: 245, railToSill: 150, panels: 2, mount: "muro" }),
    M("ventana-living", "Ventana living", "Living", { kind: "window", windowWidth: 280, railWidth: 320, railToFloor: 252, railToSill: 40, panels: 2, mount: "cielo" }),
    M("mesa-comedor", "Mesa comedor", "Comedor", { kind: "table", shape: "rectangular", length: 180, width: 90, height: 76, seats: 6 }),
    M("sofa-living", "Sofá living", "Living", { kind: "furniture", furnitureType: "sofa-3", totalWidth: 214, totalHeight: 84, depth: 92, seatWidth: 176, seatDepth: 58, backHeight: 40, armHeight: 62, armWidth: 19, cushions: 3 }),
    M("cama-matrimonial", "Cama matrimonial", "Dormitorio", { kind: "bed", preset: "queen", mattressWidth: 160, mattressLength: 200, mattressHeight: 32 }),
  ];
}

export function buildBoards(anchor: string): InspirationBoard[] {
  const at = (d: number) => addDays(anchor, d).toISOString();
  return [
    {
      id: "brd_dormitorio",
      customerId: "cus_valentina",
      name: "Mi dormitorio",
      description: "Lino, terracota y luz filtrada.",
      createdAt: at(-25),
      updatedAt: at(-3),
      items: [
        { id: "bi_1", kind: "room", refId: "room_dormitorio-mediterraneo", addedAt: at(-25) },
        { id: "bi_2", kind: "product", refId: prdId("Set dormitorio completo Toscana"), addedAt: at(-24) },
        { id: "bi_3", kind: "fabric", refId: fabId("LIN-101"), variantId: fabVar("LIN-101", "terracota"), addedAt: at(-20) },
        { id: "bi_4", kind: "color", hex: colorHex("terracota"), label: "Terracota", addedAt: at(-20) },
        { id: "bi_5", kind: "color", hex: colorHex("crudo"), label: "Crudo", addedAt: at(-20) },
        { id: "bi_6", kind: "product", refId: prdId("Cortina Gasa de Lino Brisa"), addedAt: at(-10) },
        { id: "bi_7", kind: "note", text: "Medir de nuevo la ventana: el riel actual queda corto.", addedAt: at(-3) },
      ],
    },
    {
      id: "brd_living",
      customerId: "cus_valentina",
      name: "Living nuevo",
      description: "Darle color al sofá beige.",
      createdAt: at(-15),
      updatedAt: at(-2),
      items: [
        { id: "bi_8", kind: "room", refId: "room_living-calido", addedAt: at(-15) },
        { id: "bi_9", kind: "product", refId: prdId("Cojín Terciopelo Milano"), variantId: `${prdId("Cojín Terciopelo Milano")}_terracota_cojin-45`, addedAt: at(-14) },
        { id: "bi_10", kind: "fabric", refId: fabId("ANT-601"), variantId: fabVar("ANT-601", "musgo"), addedAt: at(-12) },
        { id: "bi_11", kind: "color", hex: colorHex("verde-oliva"), label: "Verde oliva", addedAt: at(-12) },
        { id: "bi_12", kind: "product", refId: prdId("Manta de lana Patagonia"), addedAt: at(-8) },
      ],
    },
  ];
}

export function buildProjects(anchor: string): Project[] {
  const at = (d: number) => addDays(anchor, d).toISOString();
  return [
    {
      id: "prj_nunoa",
      name: "Renovación departamento Ñuñoa",
      customerId: "cus_valentina",
      status: "cotizando",
      quoteIds: ["quo_0101"],
      notes: "Primero living, luego dormitorio.",
      files: [],
      createdAt: at(-30),
      updatedAt: at(-5),
      rooms: [
        { id: "pr_living", name: "Living", items: [
          { id: "pi_1", kind: "service", refId: prdId("Retapizado de sofá 3 cuerpos"), quantity: 1, notes: "Cotización enviada" },
          { id: "pi_2", kind: "measurement", refId: "msr_ventana-living", quantity: 1 },
          { id: "pi_3", kind: "product", refId: prdId("Cojín Terciopelo Milano"), quantity: 2 },
        ] },
        { id: "pr_dorm", name: "Dormitorio", items: [
          { id: "pi_4", kind: "product", refId: prdId("Set dormitorio completo Toscana"), quantity: 1 },
          { id: "pi_5", kind: "fabric", refId: fabId("LIN-103"), variantId: fabVar("LIN-103", "blanco"), quantity: 1 },
          { id: "pi_6", kind: "measurement", refId: "msr_ventana-dormitorio", quantity: 1 },
        ] },
      ],
    },
    {
      id: "prj_hotel",
      name: "Hotel Bosque Nativo · etapa 1",
      customerId: "cus_paula",
      companyId: "cmp_bosque-nativo",
      status: "en_curso",
      quoteIds: ["quo_0094"],
      notes: "12 habitaciones dobles y lobby.",
      files: [{ id: "pf_1", name: "Planta habitaciones.pdf", size: 820_000, addedAt: at(-50) }],
      createdAt: at(-60),
      updatedAt: at(-6),
      rooms: [
        { id: "ph_hab", name: "Habitaciones (×12)", items: [
          { id: "ph_1", kind: "product", refId: prdId("Set hotelero Satén blanco"), quantity: 24 },
          { id: "ph_2", kind: "product", refId: prdId("Cortina Blackout Lino Look Noche"), quantity: 24 },
        ] },
        { id: "ph_lobby", name: "Lobby", items: [
          { id: "ph_3", kind: "service", refId: prdId("Retapizado de sitial o bergère"), quantity: 6 },
          { id: "ph_4", kind: "fabric", refId: fabId("TER-302"), variantId: fabVar("TER-302", "eucalipto"), quantity: 1 },
        ] },
      ],
    },
  ];
}
