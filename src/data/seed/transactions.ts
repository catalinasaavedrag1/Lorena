/**
 * Datos transaccionales demostrativos: cotizaciones, pedidos, órdenes de trabajo,
 * agenda, inventario y notificaciones. Todas las relaciones usan identificadores
 * de las entidades maestras generadas en este mismo seed.
 */
import type {
  AdminNotification,
  Appointment,
  CartItem,
  Customer,
  Fabric,
  FabricRoll,
  InventoryReservation,
  Order,
  OrderItem,
  OrderStatus,
  PhotoRef,
  Product,
  Quote,
  QuoteAlternative,
  QuoteEvent,
  QuoteLine,
  QuoteRequestItem,
  QuoteStatus,
  QuoteVersion,
  Settings,
  WorkKind,
  WorkOrder,
} from "@/domain";
import { addDays, isoDay } from "@/lib/dates";
import { seeded } from "@/lib/color";
import { computeOrderTotals, computeQuoteTotals } from "@/services/pricing/totals";
import { colorHex, colorId } from "./attributes";
import { fabId, fabVar } from "./fabrics";
import { prdId } from "./products";

type Ctx = {
  anchor: string;
  products: Product[];
  fabrics: Fabric[];
  customers: Customer[];
  settings: Settings;
};

const NET = (gross: number) => Math.round(gross / 1.19);

export function buildTransactions(ctx: Ctx) {
  const { anchor, products, fabrics, customers, settings } = ctx;
  const at = (d: number, h = 11) => {
    const x = addDays(anchor, d);
    x.setUTCHours(h + 3, 0, 0, 0);
    return x.toISOString();
  };
  const day = (d: number) => isoDay(addDays(anchor, d));
  const fabric = (code: string) => {
    const f = fabrics.find((x) => x.id === fabId(code));
    if (!f) throw new Error(code);
    return f;
  };
  const variantName = (code: string, color: string) => fabric(code).variants.find((v) => v.id === fabVar(code, color))?.name ?? color;
  const customer = (key: string) => {
    const c = customers.find((x) => x.id === `cus_${key}`);
    if (!c) throw new Error(key);
    return c;
  };
  const photo = (slot: string, render: string, hex: string): PhotoRef => ({ id: `ph_${slot}_${render}_${hex.slice(1)}`, slot, mediaId: `art:${render}:${hex}`, name: `${slot}.jpg` });

  // ——— Solicitudes de tapicería / confección
  const FURN_LABEL: Record<string, string> = { sofa: "Sofá", sillon: "Sillón", sitial: "Sitial", silla: "Silla", "respaldo-cama": "Respaldo de cama", banqueta: "Banqueta", otro: "Mueble" };
  const RENDER: Record<string, string> = { sofa: "sofa", sillon: "armchair", sitial: "wingchair", silla: "chair", "respaldo-cama": "headboard", banqueta: "sofa", otro: "armchair" };
  const uph = (
    id: string,
    furniture: string,
    label: string,
    qty: number,
    dims: [number, number, number],
    works: string[],
    condition: string[],
    oldHex: string,
    fabricChoice?: [string, string],
    extra: Record<string, unknown> = {},
  ): QuoteRequestItem => ({
    id,
    configuratorId: "tapiceria",
    title: label || FURN_LABEL[furniture]!,
    quantity: qty,
    summary: [
      { label: "Mueble", value: FURN_LABEL[furniture]! + (extra.sofaSize ? ` ${extra.sofaSize} cuerpos` : "") },
      { label: "Medidas", value: `${dims[0]} × ${dims[1]} × ${dims[2]} cm` },
      { label: "Trabajos", value: works.map((w) => w.replace(/-/g, " ")).join(", ") },
      { label: "Estado", value: condition.length ? condition.join(", ") : "Sin observaciones" },
      { label: "Tela", value: fabricChoice ? `${fabric(fabricChoice[0]).name} · ${variantName(...fabricChoice)}` : "Necesita asesoría" },
    ],
    values: {
      furniture,
      label,
      quantity: qty,
      totalWidth: dims[0],
      totalHeight: dims[1],
      depth: dims[2],
      works,
      condition,
      fabricMode: fabricChoice ? "elegir" : "asesoria",
      fabric: fabricChoice ? { fabricId: fabId(fabricChoice[0]), variantId: fabVar(...fabricChoice) } : null,
      ...extra,
    },
    photos: [photo("frontal", RENDER[furniture]!, oldHex), photo("lateral", RENDER[furniture]!, oldHex), photo("deterioro", "foam", "#E8DCC0")],
  });

  const cfgItem = (id: string, configuratorId: "cortinas" | "manteles" | "fundas" | "sabanas" | "cojines", title: string, qty: number, summary: Array<[string, string]>, render: string, hex: string): QuoteRequestItem => ({
    id,
    configuratorId,
    title,
    quantity: qty,
    summary: summary.map(([label, value]) => ({ label, value })),
    photos: configuratorId === "fundas" ? [photo("frontal", render, hex)] : [],
  });

  // ——— Líneas de presupuesto (valores netos)
  let lineSeq = 0;
  const L = (kind: QuoteLine["kind"], description: string, quantity: number, unit: QuoteLine["unit"], unitPrice: number, f?: [string, string]): QuoteLine => ({
    id: `ql_${++lineSeq}`,
    kind,
    description,
    quantity,
    unit,
    unitPrice: Math.round(unitPrice),
    fabricId: f ? fabId(f[0]) : undefined,
    variantId: f ? fabVar(...f) : undefined,
  });
  const fabLine = (f: [string, string], meters: number) => L("fabric", `Tela ${fabric(f[0]).name} · ${variantName(...f)}`, meters, "m", NET(fabric(f[0]).pricePerMeter), f);

  const alt = (label: string, title: string, lines: QuoteLine[], extra: Partial<QuoteAlternative> = {}): QuoteAlternative => ({ id: `alt_${label}_${lineSeq}`, label, title, lines, discountPct: 0, ...extra });

  const version = (n: number, createdDays: number, alternatives: QuoteAlternative[], lead: [number, number], sent: boolean, notes = ""): QuoteVersion => ({
    id: `ver_${lineSeq}_${n}`,
    number: n,
    createdAt: at(createdDays),
    createdBy: "stf_francisca",
    validUntil: at(createdDays + 20),
    alternatives,
    leadTime: { min: lead[0], max: lead[1] },
    depositPct: settings.payments.depositPct,
    notes,
    terms: "Abono del 50 % para iniciar el trabajo y saldo contra entrega. Valores demostrativos con IVA incluido en el total. Plazos referenciales desde el registro del abono.",
    sentAt: sent ? at(createdDays, 16) : undefined,
  });

  const ev = (d: number, type: QuoteEvent["type"], by: QuoteEvent["by"], message: string, status?: QuoteStatus, isPublic = true, byName?: string): QuoteEvent => ({
    id: `qe_${++lineSeq}`,
    at: at(d, 9 + (lineSeq % 8)),
    type,
    by,
    byName,
    message,
    status,
    public: isPublic,
  });

  type QDef = {
    n: number;
    customer: string;
    company?: string;
    kind: Quote["kind"];
    status: QuoteStatus;
    created: number;
    items: QuoteRequestItem[];
    logistics?: string[];
    comments?: string;
    versions?: QuoteVersion[];
    extraEvents?: QuoteEvent[];
    assignee?: string;
    approve?: { alt: number; days: number; paid?: boolean };
    priority?: "alta";
  };

  const sofaItem = uph("qi_101a", "sofa", "Sofá del living", 1, [214, 84, 92], ["retapizado-completo", "cambio-espuma"], ["desgaste", "espuma", "manchas"], "#B3A893", ["ANT-601", "musgo"], { sofaSize: "3", cushions: 3 });
  const sitialItem = uph("qi_101b", "sitial", "Sitial de lectura", 1, [78, 102, 84], ["retapizado-completo"], ["desgaste", "costuras"], "#8C5A5A", ["TER-301", "verde-oliva"], { cushions: 1 });

  const qdefs: QDef[] = [
    {
      n: 101, customer: "valentina", kind: "tapiceria", status: "enviado", created: -9, items: [sofaItem, sitialItem], logistics: ["retiro-domicilio", "despacho-regreso"], comments: "Tenemos un perro mediano; buscamos telas resistentes.", assignee: "stf_francisca",
      versions: [
        version(1, -4, [
          alt("A", "Algodón Canvas Taller", [fabLine(["ALG-204", "verde-oliva"], 18), L("labor", "Retapizado sofá 3 cuerpos", 1, "servicio", 230000), L("labor", "Retapizado sitial", 1, "servicio", 120000), L("material", "Espuma alta densidad (3 cojines)", 3, "un", 24000), L("transport", "Retiro y despacho de regreso", 1, "servicio", 25000)]),
          alt("B", "Lino Belga Natural", [fabLine(["LIN-102", "musgo"], 18), L("labor", "Retapizado sofá 3 cuerpos", 1, "servicio", 230000), L("labor", "Retapizado sitial", 1, "servicio", 120000), L("material", "Espuma alta densidad (3 cojines)", 3, "un", 24000), L("transport", "Retiro y despacho de regreso", 1, "servicio", 25000)]),
          alt("C", "Easy Clean Tierra antimanchas", [fabLine(["ANT-601", "musgo"], 18), L("labor", "Retapizado sofá 3 cuerpos", 1, "servicio", 230000), L("labor", "Retapizado sitial", 1, "servicio", 120000), L("material", "Espuma alta densidad (3 cojines)", 3, "un", 24000), L("transport", "Retiro y despacho de regreso", 1, "servicio", 25000)], { recommended: true, discountPct: 5, description: "Recomendada para hogares con mascotas." }),
        ], [15, 22], true, "Incluye revisión de estructura. Las espumas se reemplazan solo en los cojines de asiento."),
      ],
      extraEvents: [ev(-8, "status", "equipo", "Revisamos tus fotografías y medidas.", "en_revision", true, "Francisca Soto"), ev(-4, "version", "equipo", "Te enviamos un presupuesto con tres alternativas de tela.", "enviado", true, "Francisca Soto")],
    },
    {
      n: 110, customer: "valentina", kind: "confeccion", status: "info_pendiente", created: -5, assignee: "stf_francisca",
      items: [cfgItem("qi_110a", "fundas", "Fundas para 6 sillas de comedor", 6, [["Mueble", "Silla"], ["Medidas", "45 × 92 × 52 cm"], ["Tipo", "Funda holgada"], ["Tela", "Lino Lavado Toscana · Crudo"]], "chair-cover", colorHex("crudo"))],
      extraEvents: [ev(-4, "status", "equipo", "Comenzamos la revisión de tu solicitud.", "en_revision", true, "Francisca Soto"), ev(-2, "info_request", "equipo", "¿Podrías enviarnos una foto del respaldo por detrás? Necesitamos ver si tiene travesaño.", "info_pendiente", true, "Francisca Soto")],
    },
    {
      n: 64, customer: "valentina", kind: "tapiceria", status: "aprobado", created: -38, assignee: "stf_francisca",
      items: [uph("qi_064a", "respaldo-cama", "Respaldo dormitorio", 1, [168, 120, 8], ["retapizado-completo"], ["desgaste", "manchas"], "#9B8E7C", ["BOU-401", "marfil"])],
      logistics: ["retiro-domicilio", "despacho-regreso"],
      versions: [version(1, -33, [alt("A", "Bouclé Nube marfil", [fabLine(["BOU-401", "marfil"], 3.2), L("labor", "Tapizado de respaldo con capitoné recto", 1, "servicio", 85000), L("material", "Espuma 3 cm y guata", 1, "gl", 18000), L("transport", "Retiro y despacho", 1, "servicio", 22000)])], [10, 15], true)],
      approve: { alt: 0, days: -30, paid: true },
      extraEvents: [ev(-35, "status", "equipo", "Solicitud en revisión.", "en_revision"), ev(-33, "version", "equipo", "Presupuesto enviado.", "enviado")],
    },
    {
      n: 88, customer: "valentina", kind: "confeccion", status: "aprobado", created: -21, assignee: "stf_diego",
      items: [cfgItem("qi_088a", "cortinas", "Cortinas ventana living", 1, [["Tipo", "Onda perfecta"], ["Riel", "320 cm"], ["Altura", "251 cm hasta el piso"], ["Paños", "2"], ["Tela", "Lino Lavado Toscana · Crudo"], ["Forro", "Sin forro"]], "curtain", colorHex("crudo"))],
      versions: [version(1, -18, [alt("A", "Lino Lavado Toscana crudo", [fabLine(["LIN-101", "crudo"], 7.4), L("labor", "Confección onda perfecta (2 paños)", 1, "servicio", 72000), L("accessory", "Riel onda perfecta 320 cm", 1, "un", 54000), L("installation", "Instalación", 1, "servicio", 21000)])], [8, 12], true)],
      approve: { alt: 0, days: -15, paid: true },
      extraEvents: [ev(-20, "status", "equipo", "Validamos tus medidas.", "en_revision"), ev(-18, "version", "equipo", "Presupuesto enviado.", "enviado")],
    },
    {
      n: 72, customer: "valentina", kind: "instalacion", status: "aprobado", created: -12,
      items: [cfgItem("qi_072a", "cortinas", "Instalación cortinas dormitorio", 1, [["Servicio", "Visita de medidas e instalación"], ["Ventana", "Dormitorio principal · 160 cm"]], "rod", colorHex("negro"))],
      versions: [version(1, -10, [alt("A", "Visita e instalación", [L("service", "Visita técnica y verificación de medidas", 1, "servicio", 12600), L("installation", "Instalación de barra y paños", 1, "servicio", 21000)])], [5, 10], true)],
      approve: { alt: 0, days: -8, paid: true },
    },
    {
      n: 94, customer: "paula", company: "bosque-nativo", kind: "empresa", status: "aprobado", created: -55, priority: "alta", assignee: "stf_diego",
      items: [uph("qi_094a", "sitial", "Sitiales lobby", 6, [80, 104, 86], ["retapizado-completo", "cambio-espuma"], ["desgaste"], "#7A6F7F", ["TER-302", "eucalipto"]), cfgItem("qi_094b", "cortinas", "Cortinas blackout habitaciones", 24, [["Tipo", "Onda perfecta"], ["Riel", "180 cm"], ["Tela", "Blackout Lino Look Noche · Arena"]], "curtain", colorHex("arena"))],
      versions: [version(1, -48, [alt("A", "Propuesta etapa 1", [fabLine(["TER-302", "eucalipto"], 36), L("labor", "Retapizado sitial", 6, "servicio", 115000), L("material", "Espuma alta densidad", 6, "un", 22000), fabLine(["BLK-214", "arena"], 96), L("labor", "Confección cortinas blackout", 24, "un", 28000), L("installation", "Instalación por habitación", 12, "servicio", 18000), L("transport", "Traslado Pucón", 1, "gl", 180000)], { discountPct: 12 })], [25, 35], true)],
      approve: { alt: 0, days: -45, paid: true },
    },
    {
      n: 97, customer: "matias", kind: "tapiceria", status: "aprobado", created: -16, assignee: "stf_francisca",
      items: [uph("qi_097a", "sofa", "Sofá 3 cuerpos", 1, [226, 88, 95], ["retapizado-completo", "cambio-relleno"], ["desgaste", "espuma"], "#6A6152", ["CHE-501", "terracota"], { sofaSize: "3" })],
      versions: [version(1, -13, [alt("A", "Chenilla Valle terracota", [fabLine(["CHE-501", "terracota"], 12.5), L("labor", "Retapizado sofá 3 cuerpos", 1, "servicio", 235000), L("material", "Relleno pluma y fibra (3 cojines)", 3, "un", 18000), L("transport", "Retiro y despacho", 1, "servicio", 25000)]), alt("B", "Terciopelo Lavable Siena óxido", [fabLine(["TER-302", "oxido"], 12.5), L("labor", "Retapizado sofá 3 cuerpos", 1, "servicio", 235000), L("material", "Relleno pluma y fibra (3 cojines)", 3, "un", 18000), L("transport", "Retiro y despacho", 1, "servicio", 25000)])], [15, 22], true)],
      approve: { alt: 0, days: -10, paid: true },
    },
    {
      n: 81, customer: "catalina", kind: "tapiceria", status: "aprobado", created: -32,
      items: [uph("qi_081a", "sitial", "Sitial de orejas", 1, [82, 110, 88], ["retapizado-completo"], ["desgaste", "roturas"], "#8C5A5A", ["TER-301", "mostaza"])],
      versions: [version(1, -28, [alt("A", "Terciopelo Milano mostaza", [fabLine(["TER-301", "mostaza"], 6.5), L("labor", "Retapizado sitial con vivos", 1, "servicio", 125000), L("transport", "Retiro y despacho", 1, "servicio", 22000)])], [12, 18], true)],
      approve: { alt: 0, days: -25, paid: true },
    },
    {
      n: 99, customer: "andres", company: "fogon-de-mar", kind: "empresa", status: "aprobado", created: -14, priority: "alta", assignee: "stf_diego",
      items: [uph("qi_099a", "silla", "Sillas del salón", 24, [46, 90, 50], ["retapizado-parcial"], ["manchas", "desgaste"], "#7A6F7F", ["GAB-217", "indigo"])],
      versions: [version(1, -9, [alt("A", "Gabardina Tapiz Firme índigo", [fabLine(["GAB-217", "indigo"], 16), L("labor", "Tapizado de asiento", 24, "un", 24000), L("material", "Espuma de asiento", 24, "un", 7900), L("transport", "Retiro y entrega en Valparaíso", 1, "gl", 65000)], { discountPct: 8 })], [10, 14], true)],
      approve: { alt: 0, days: -3, paid: false },
    },
    { n: 112, customer: "sebastian", kind: "tapiceria", status: "recibida", created: -1, items: [uph("qi_112a", "sillon", "Sillón de lectura", 1, [84, 96, 88], ["retapizado-completo", "cambio-espuma"], ["espuma", "desgaste"], "#6E6455")], logistics: ["entrega-taller"] },
    { n: 114, customer: "fernanda", kind: "tapiceria", status: "recibida", created: 0, items: [uph("qi_114a", "sitial", "Sitial antiguo de la abuela", 1, [76, 112, 82], ["restauracion-completa"], ["estructura", "roturas", "costuras"], "#7D5B4F")], logistics: ["visita-tecnica"], comments: "Es un mueble con valor sentimental; queremos conservar la madera." , priority: "alta" },
    { n: 116, customer: "isidora", kind: "confeccion", status: "recibida", created: -2, items: [cfgItem("qi_116a", "fundas", "Funda para seccional en L", 1, [["Mueble", "Seccional en L"], ["Medidas", "290 × 86 × 160 cm"], ["Tipo", "Funda ajustada"], ["Tela", "Pet Tech Microtrama · Salvia"], ["Motivo de revisión", "Geometría compleja"]], "sofa-cover", colorHex("salvia"))] },
    { n: 105, customer: "martin", kind: "tapiceria", status: "en_revision", created: -4, assignee: "stf_francisca", items: [uph("qi_105a", "sofa", "Sofá 2 cuerpos", 1, [172, 82, 88], ["retapizado-completo"], ["desgaste"], "#9B8E7C", ["CHE-501", "azul-niebla"], { sofaSize: "2" })], extraEvents: [ev(-3, "status", "equipo", "Estamos revisando tus antecedentes.", "en_revision")] },
    { n: 107, customer: "florencia", kind: "confeccion", status: "en_revision", created: -3, assignee: "stf_francisca", items: [cfgItem("qi_107a", "cortinas", "Ventanal living 5,2 m", 1, [["Tipo", "Cortina doble"], ["Riel", "520 cm"], ["Altura", "268 cm"], ["Tela", "Lino Lavado Toscana · Arena"], ["Visillo", "Voile Niebla · Blanco"], ["Motivo de revisión", "Ventana sobre 4,5 m"]], "curtain", colorHex("arena"))], extraEvents: [ev(-2, "status", "equipo", "Revisando uniones de paños.", "en_revision")] },
    { n: 109, customer: "cristobal", kind: "tapiceria", status: "en_revision", created: -6, items: [uph("qi_109a", "respaldo-cama", "Respaldo cama king", 1, [200, 130, 10], ["retapizado-completo"], [], "#A49584", ["LAN-901", "gris-piedra"]), uph("qi_109b", "banqueta", "Banqueta pie de cama", 1, [140, 45, 42], ["retapizado-completo"], ["desgaste"], "#A49584", ["LAN-901", "gris-piedra"])], logistics: ["visita-tecnica"] },
    { n: 103, customer: "antonia", kind: "tapiceria", status: "info_pendiente", created: -8, items: [uph("qi_103a", "silla", "Sillas de comedor", 4, [44, 88, 48], ["retapizado-parcial"], ["manchas"], "#7A6F7F")], extraEvents: [ev(-6, "info_request", "equipo", "¿Las sillas tienen asiento removible? Una foto por debajo nos ayudaría.", "info_pendiente")] },
    { n: 111, customer: "camila", company: "estudio-lumbre", kind: "empresa", status: "borrador", created: -3, assignee: "stf_diego", items: [cfgItem("qi_111a", "cortinas", "Departamento piloto · 6 ventanas", 6, [["Tipo", "Onda perfecta"], ["Tela", "Visillo Bruma · Arena"], ["Instalación", "Incluida"]], "sheer", colorHex("arena"))], versions: [version(1, -1, [alt("A", "Visillo Bruma", [fabLine(["VIS-802", "arena"], 42), L("labor", "Confección onda perfecta", 6, "un", 32000), L("accessory", "Riel onda perfecta", 6, "un", 42000), L("installation", "Instalación", 6, "servicio", 18000)], { discountPct: 15 })], [12, 18], false, "Borrador en preparación.")] },
    { n: 104, customer: "rodrigo", company: "cerro-alto", kind: "empresa", status: "enviado", created: -10, items: [{ id: "qi_104a", productId: prdId("Mantelería corporativa bordada"), title: "Mantelería sala de degustación", quantity: 1, summary: [{ label: "Manteles", value: "12 rectangulares 160 × 300 cm" }, { label: "Servilletas", value: "120 con bordado de logo" }], photos: [] }], versions: [version(1, -6, [alt("A", "Damasco Real blanco", [fabLine(["ALG-208", "blanco"], 40), L("labor", "Confección de manteles", 12, "un", 9500), L("labor", "Servilletas con bordado", 120, "un", 3200)], { discountPct: 10 }), alt("B", "Sarga Eventos marfil", [fabLine(["SAR-216", "marfil"], 40), L("labor", "Confección de manteles", 12, "un", 9500), L("labor", "Servilletas con bordado", 120, "un", 3200)], { discountPct: 10 })], [20, 30], true)] },
    { n: 106, customer: "benjamin", kind: "tapiceria", status: "modificacion", created: -15, items: [uph("qi_106a", "sofa", "Sofá 4 cuerpos", 1, [260, 86, 96], ["retapizado-completo"], ["desgaste"], "#8E8C84", ["CHE-501", "gris-piedra"], { sofaSize: "4" })], versions: [version(1, -10, [alt("A", "Chenilla Valle gris piedra", [fabLine(["CHE-501", "gris-piedra"], 15.5), L("labor", "Retapizado sofá 4 cuerpos", 1, "servicio", 280000), L("transport", "Retiro y despacho", 1, "servicio", 25000)])], [15, 22], true)], extraEvents: [ev(-6, "client_response", "cliente", "¿Pueden cotizar también con una tela antimanchas?", "modificacion", true, "Benjamín Herrera")] },
    { n: 90, customer: "joaquin", kind: "tapiceria", status: "rechazado", created: -40, items: [uph("qi_090a", "sofa", "Sofá 2 cuerpos", 1, [168, 80, 86], ["retapizado-completo"], ["desgaste"], "#9B8E7C", ["LIN-102", "lino-natural"], { sofaSize: "2" })], versions: [version(1, -36, [alt("A", "Lino Belga Natural", [fabLine(["LIN-102", "lino-natural"], 9), L("labor", "Retapizado sofá 2 cuerpos", 1, "servicio", 180000)])], [15, 20], true)], extraEvents: [ev(-30, "status", "cliente", "Decidimos postergar el proyecto.", "rechazado")] },
    { n: 78, customer: "florencia", kind: "confeccion", status: "vencido", created: -70, items: [cfgItem("qi_078a", "manteles", "Mantel mesa ovalada", 1, [["Forma", "Ovalada"], ["Mesa", "220 × 110 cm"], ["Caída", "30 cm"], ["Tela", "Damasco Real · Blanco"]], "tablecloth", colorHex("blanco"))], versions: [version(1, -66, [alt("A", "Damasco Real", [fabLine(["ALG-208", "blanco"], 3.3), L("labor", "Confección mantel ovalado", 1, "servicio", 18000)])], [6, 10], true)] },
    { n: 84, customer: "sebastian", kind: "tapiceria", status: "cancelado", created: -50, items: [uph("qi_084a", "silla", "Silla de escritorio", 1, [60, 100, 60], ["retapizado-completo"], ["roturas"], "#45473E")], extraEvents: [ev(-47, "status", "equipo", "Cancelada a solicitud del cliente.", "cancelado")] },
  ];

  const quotes: Quote[] = qdefs.map((d) => {
    const c = customer(d.customer);
    const id = `quo_${String(d.n).padStart(4, "0")}`;
    const versions = d.versions ?? [];
    const events: QuoteEvent[] = [ev(d.created, "status", "cliente", "Solicitud enviada desde la web.", "recibida", true, c.name), ...(d.extraEvents ?? [])];
    let approval: Quote["approval"];
    if (d.approve && versions[0]) {
      const v = versions[0];
      const a = v.alternatives[d.approve.alt]!;
      approval = {
        versionId: v.id,
        alternativeId: a.id,
        approvedAt: at(d.approve.days),
        snapshot: { version: structuredClone(v), alternative: structuredClone(a), totals: computeQuoteTotals(a, v.depositPct, settings.taxRate), request: { channel: d.company ? "empresas" : "web", kind: d.kind, items: d.items, contact: { name: c.name, email: c.email, phone: c.phone, region: c.addresses[0]!.region, comuna: c.addresses[0]!.comuna }, logistics: d.logistics ?? [], comments: d.comments ?? "" } },
      };
      events.push(ev(d.approve.days, "status", "cliente", `Aprobaste la alternativa ${a.label}: ${a.title}.`, "aprobado", true, c.name));
      if (d.approve.paid) events.push(ev(d.approve.days, "payment", "sistema", "Abono registrado.", undefined));
    }
    return {
      id,
      number: `COT-2026-${String(d.n).padStart(4, "0")}`,
      customerId: c.id,
      companyId: d.company ? `cmp_${d.company}` : undefined,
      kind: d.kind,
      status: d.status,
      priority: d.priority ?? "normal",
      assigneeId: d.assignee,
      request: { channel: d.company ? "empresas" : "web", kind: d.kind, items: d.items, contact: { name: c.name, email: c.email, phone: c.phone, region: c.addresses[0]!.region, comuna: c.addresses[0]!.comuna, address: `${c.addresses[0]!.street} ${c.addresses[0]!.number}` }, logistics: d.logistics ?? [], comments: d.comments ?? "", companyId: d.company ? `cmp_${d.company}` : undefined },
      versions,
      events,
      approval,
      depositOrderId: undefined,
      workOrderIds: [],
      createdAt: at(d.created),
      updatedAt: at(Math.max(d.created, ...(d.extraEvents ?? []).map(() => d.created + 1))),
    };
  });
  const quote = (n: number) => quotes.find((q) => q.id === `quo_${String(n).padStart(4, "0")}`)!;

  // ——— Pedidos
  let orderSeq = 10225;
  const productLine = (name: string, color: string | null, size: string | null, qty: number): CartItem => {
    const p = products.find((x) => x.id === prdId(name));
    if (!p) throw new Error(name);
    const v = p.variants.find((x) => (!color || x.colorId === colorId(color)) && (!size || x.sizeId === `medida:${size}`)) ?? p.variants[0]!;
    const fab = p.fabricId ? fabrics.find((f) => f.id === p.fabricId) : undefined;
    const fv = fab?.variants.find((x) => x.colorId === v.colorId);
    return {
      id: `ci_${p.id}_${qty}_${orderSeq}`,
      kind: "product",
      title: p.name,
      subtitle: [fv?.name ?? (color ? color : null), size ? size.replace(/-/g, " ") : null].filter(Boolean).join(" · "),
      productId: p.id,
      variantId: v.id,
      quantity: qty,
      unitPrice: v.price,
      priceMode: "fixed",
      payNowPct: 1,
      specs: [],
      leadTime: p.leadTime,
      visual: { render: "folded-stack", hex: fv?.hex ?? colorHex(color ?? "crudo"), accentHex: fv?.accentHex, pattern: fab?.pattern, texture: fab?.texture },
      href: `/producto/${p.slug}`,
      addedAt: anchor,
    };
  };
  const depositLine = (q: Quote): CartItem => {
    const t = q.approval!.snapshot.totals;
    return {
      id: `ci_dep_${q.id}`,
      kind: "quote_deposit",
      title: `Presupuesto ${q.number}`,
      subtitle: `Alternativa ${q.approval!.snapshot.alternative.label}: ${q.approval!.snapshot.alternative.title}`,
      quoteId: q.id,
      quantity: 1,
      unitPrice: t.total,
      priceMode: "fixed",
      payNowPct: q.approval!.snapshot.version.depositPct,
      specs: [{ label: "Abono", value: `${Math.round(q.approval!.snapshot.version.depositPct * 100)} %` }],
      leadTime: q.approval!.snapshot.version.leadTime,
      visual: { render: q.kind === "tapiceria" ? "armchair" : "curtain", hex: colorHex("verde-oliva") },
      href: `/mi-cuenta/cotizaciones/${q.id}`,
      addedAt: anchor,
    };
  };
  const configuredLine = (title: string, configuratorId: CartItem["configuratorId"], unitPrice: number, qty: number, specs: Array<[string, string]>, render: CartItem["visual"]["render"], hex: string): CartItem => ({
    id: `ci_cfg_${title.length}_${orderSeq}`,
    kind: "configured",
    title,
    configuratorId,
    quantity: qty,
    unitPrice,
    priceMode: "calculated",
    payNowPct: settings.payments.depositPct,
    specs: specs.map(([label, value]) => ({ label, value })),
    leadTime: { min: 8, max: 14 },
    visual: { render, hex },
    addedAt: anchor,
  });
  const sampleLine = (code: string, color: string, i: number): CartItem => ({
    id: `ci_smp_${code}_${color}`,
    kind: "sample",
    title: `Muestra ${fabric(code).name}`,
    subtitle: variantName(code, color),
    fabricId: fabId(code),
    fabricVariantId: fabVar(code, color),
    quantity: 1,
    unitPrice: i < settings.samples.freeCount ? 0 : settings.samples.unitPrice,
    priceMode: "fixed",
    payNowPct: 1,
    specs: [{ label: "Formato", value: "Muestra 15 × 15 cm" }],
    leadTime: { min: 2, max: 4 },
    visual: { render: "fabric-bolt", hex: fabric(code).variants.find((v) => v.id === fabVar(code, color))!.hex, texture: fabric(code).texture, pattern: fabric(code).pattern },
    addedAt: anchor,
  });

  type ODef = { customer: string | null; guest?: { name: string; email: string; phone: string }; days: number; items: CartItem[]; status: OrderStatus; method?: "despacho" | "retiro"; shipping?: number; quoteIds?: string[]; sample?: boolean };
  const odefs: ODef[] = [
    { customer: "valentina", days: -60, items: [productLine("Juego de sábanas Percal 300 hilos", "blanco", "queen", 1), productLine("Par de fundas Percal 300", "blanco", "funda-50x70", 2)], status: "entregado" },
    { customer: "valentina", days: -30, items: [depositLine(quote(64))], status: "en_confeccion", method: "retiro", shipping: 0, quoteIds: ["quo_0064"] },
    { customer: "catalina", days: -25, items: [depositLine(quote(81))], status: "en_confeccion", method: "retiro", shipping: 0, quoteIds: ["quo_0081"] },
    { customer: "paula", days: -45, items: [depositLine(quote(94))], status: "en_confeccion", method: "retiro", shipping: 0, quoteIds: ["quo_0094"] },
    { customer: "valentina", days: -15, items: [depositLine(quote(88))], status: "en_confeccion", method: "retiro", shipping: 0, quoteIds: ["quo_0088"] },
    { customer: "matias", days: -10, items: [depositLine(quote(97))], status: "en_confeccion", method: "retiro", shipping: 0, quoteIds: ["quo_0097"] },
    { customer: "valentina", days: -8, items: [depositLine(quote(72))], status: "pagado", method: "retiro", shipping: 0, quoteIds: ["quo_0072"] },
    { customer: "fernanda", days: -12, items: [configuredLine("Cortinas a medida · Dormitorio", "cortinas", 189990, 1, [["Tipo", "Blackout"], ["Riel", "210 cm"], ["Altura", "248 cm"], ["Tela", "Blackout Térmico Sombra · Gris perla"]], "curtain", colorHex("gris-perla"))], status: "en_confeccion" },
    { customer: "antonia", days: -9, items: [configuredLine("Cojines a medida", "cojines", 27990, 4, [["Forma", "Cuadrado 50 × 50 cm"], ["Tela frontal", "Terciopelo Milano · Terracota"], ["Vivo", "Contraste"], ["Relleno", "Pluma y fibra"]], "cushion", colorHex("terracota"))], status: "en_confeccion" },
    { customer: "rodrigo", days: -7, items: [configuredLine("Manteles a medida · Rectangular", "manteles", 64990, 12, [["Mesa", "220 × 100 cm"], ["Caída", "30 cm"], ["Terminado", "280 × 160 cm"], ["Tela", "Sarga Eventos · Marfil"]], "tablecloth", colorHex("marfil"))], status: "en_confeccion" },
    { customer: "valentina", days: -4, items: [sampleLine("ANT-601", "musgo", 0), sampleLine("TER-301", "verde-oliva", 1), sampleLine("LIN-102", "musgo", 2), sampleLine("CHE-501", "terracota", 3)], status: "despachado", shipping: settings.samples.shippingCost, sample: true },
    { customer: "benjamin", days: -6, items: [productLine("Cojín Terciopelo Milano", "verde-oliva", "cojin-50", 2), productLine("Manta Chenilla Valle", "arena", "manta-130x170", 1)], status: "despachado" },
    { customer: "isidora", days: -3, items: [productLine("Cortina Blackout Sombra con presillas", "marfil", "cortina-140x250", 2), productLine("Barra metálica Ø 25 mm", "negro", "barra-240", 1)], status: "en_preparacion" },
    { customer: "martin", days: -5, items: [productLine("Funda elástica de sofá", "gris-perla", "sofa-3c", 1)], status: "listo_retiro", method: "retiro", shipping: 0 },
    { customer: "cristobal", days: -2, items: [{ ...productLine("Cojín Lino Lavado con relleno", "salvia", "cojin-45", 1), id: "ci_fab_cristobal", kind: "fabric_meter", title: "Tela Lino Belga Natural por metro", subtitle: "Musgo", productId: undefined, variantId: undefined, fabricId: fabId("LIN-102"), fabricVariantId: fabVar("LIN-102", "musgo"), meters: 6, quantity: 6, unitPrice: fabric("LIN-102").pricePerMeter, visual: { render: "fabric-bolt", hex: colorHex("musgo"), texture: "lino" } }], status: "en_preparacion" },
    { customer: "sebastian", days: -20, items: [productLine("Mantel Mesa Diaria antimanchas", "salvia", "mantel-150x250", 1), productLine("Set 4 servilletas Lino Lavado", "salvia", "servilleta-45", 1)], status: "cancelado" },
    { customer: "florencia", days: -1, items: [productLine("Set hotelero Satén blanco", "blanco", "king", 2)], status: "pagado" },
    { customer: null, guest: { name: "Daniela Fuenzalida", email: "daniela.f@ejemplo.cl", phone: "+56 9 1111 2299" }, days: 0, items: [productLine("Cojín Bouclé Nube", "marfil", "cojin-45", 2), sampleLine("BOU-401", "arena", 0)], status: "pagado" },
  ];

  const ORDER_FLOW: OrderStatus[] = ["pagado", "en_preparacion", "en_confeccion", "despachado", "entregado"];
  const orders: Order[] = odefs.map((d) => {
    orderSeq += 3 + (orderSeq % 4);
    const c = d.customer ? customer(d.customer) : undefined;
    const method = d.method ?? "despacho";
    const addr = c?.addresses[0];
    const shipping = d.shipping ?? (method === "retiro" ? 0 : 4990);
    const totals = computeOrderTotals(d.items, { shipping, taxRate: settings.taxRate });
    const items: OrderItem[] = d.items.map((i) => ({ ...i, lineTotal: Math.round(i.unitPrice * i.quantity), lineDeposit: Math.round(i.unitPrice * i.quantity * i.payNowPct) }));
    const reached = d.status === "cancelado" ? ["pagado", "cancelado"] : d.status === "listo_retiro" ? ["pagado", "en_preparacion", "listo_retiro"] : ORDER_FLOW.slice(0, ORDER_FLOW.indexOf(d.status) + 1);
    return {
      id: `ord_${orderSeq}`,
      number: `PED-${orderSeq}`,
      createdAt: at(d.days, 13),
      customerId: c?.id,
      customer: c ? { name: c.name, email: c.email, phone: c.phone } : d.guest!,
      items,
      delivery: { method, address: method === "despacho" ? addr : undefined, region: addr?.region ?? "Región Metropolitana", comuna: addr?.comuna ?? "Providencia", cost: shipping, days: { min: 2, max: 4 } },
      document: { type: d.customer === "paula" || d.customer === "rodrigo" ? "factura" : "boleta" },
      payment: { method: "credito", status: totals.balance > 0 ? "abono_pagado" : "pagado", reference: `SIM-${orderSeq}`, paidAmount: totals.payNow, balanceDue: totals.balance },
      totals: { subtotal: totals.subtotal, discount: totals.discount, shipping: totals.shipping, tax: totals.tax, total: totals.total, payNow: totals.payNow, balance: totals.balance },
      status: d.status,
      events: reached.map((s, i) => ({ at: at(d.days + i * 2, 15), status: s as OrderStatus })),
      quoteIds: d.quoteIds ?? [],
      workOrderIds: [],
      isSampleOrder: d.sample ?? false,
    };
  });
  for (const o of orders) for (const qid of o.quoteIds) {
    const q = quotes.find((x) => x.id === qid);
    if (q) q.depositOrderId = o.id;
  }

  // ——— Órdenes de trabajo
  const pipelines = settings.pipelines;
  type WDef = { n: number; kind: WorkKind; customer: string; quote?: number; orderIdx?: number; title: string; subject: string; dims: string; fabric?: [string, string]; meters?: number; stage: string; start: number; due: number; assignee: string; total: number; balance: number; materials?: string[]; finishes?: string[]; priority?: "alta"; render: string; notes?: string };
  const wdefs: WDef[] = [
    { n: 451, kind: "tapiceria", customer: "valentina", quote: 64, orderIdx: 1, title: "Respaldo dormitorio", subject: "Respaldo de cama", dims: "168 × 120 × 8 cm", fabric: ["BOU-401", "marfil"], meters: 3.2, stage: "tapiceria", start: -26, due: 4, assignee: "stf_hector", total: 0, balance: 0, materials: ["Espuma 3 cm", "Guata 200 g"], finishes: ["Capitoné recto", "Vivo perimetral"], render: "headboard" },
    { n: 458, kind: "confeccion", customer: "valentina", quote: 88, orderIdx: 4, title: "Cortinas ventana living", subject: "Cortinas onda perfecta (2 paños)", dims: "Riel 320 cm · alto 251 cm", fabric: ["LIN-101", "crudo"], meters: 7.4, stage: "confeccion", start: -12, due: 3, assignee: "stf_marisol", total: 0, balance: 0, materials: ["Cinta onda perfecta", "Riel 320 cm"], finishes: ["Dobladillo doble 10 cm", "Cordón de plomo"], render: "curtain" },
    { n: 460, kind: "instalacion", customer: "valentina", quote: 72, orderIdx: 6, title: "Instalación cortinas dormitorio", subject: "Barra y paños dormitorio", dims: "Ventana 160 cm", stage: "agendada", start: -7, due: 6, assignee: "stf_ignacio", total: 0, balance: 0, render: "rod" },
    { n: 463, kind: "tapiceria", customer: "paula", quote: 94, orderIdx: 3, title: "Sitiales lobby (6)", subject: "Sitial ×6", dims: "80 × 104 × 86 cm", fabric: ["TER-302", "eucalipto"], meters: 36, stage: "recibido", start: -40, due: 12, assignee: "stf_hector", total: 0, balance: 0, materials: ["Espuma alta densidad ×6"], finishes: ["Vivos", "Tachas"], priority: "alta", render: "wingchair" },
    { n: 464, kind: "confeccion", customer: "paula", quote: 94, orderIdx: 3, title: "Cortinas blackout habitaciones (24)", subject: "Cortina onda perfecta ×24", dims: "Riel 180 cm · alto 245 cm", fabric: ["BLK-214", "arena"], meters: 96, stage: "corte", start: -20, due: 15, assignee: "stf_tomas", total: 0, balance: 0, finishes: ["Onda perfecta"], priority: "alta", render: "curtain" },
    { n: 465, kind: "tapiceria", customer: "matias", quote: 97, orderIdx: 5, title: "Sofá 3 cuerpos", subject: "Sofá 3 cuerpos", dims: "226 × 88 × 95 cm", fabric: ["CHE-501", "terracota"], meters: 12.5, stage: "evaluacion", start: -8, due: 10, assignee: "stf_hector", total: 0, balance: 0, materials: ["Relleno pluma y fibra ×3"], render: "sofa" },
    { n: 455, kind: "tapiceria", customer: "catalina", quote: 81, orderIdx: 2, title: "Sitial de orejas", subject: "Sitial", dims: "82 × 110 × 88 cm", fabric: ["TER-301", "mostaza"], meters: 6.5, stage: "calidad", start: -22, due: 1, assignee: "stf_hector", total: 0, balance: 0, finishes: ["Vivos"], render: "wingchair" },
    { n: 466, kind: "confeccion", customer: "fernanda", orderIdx: 7, title: "Cortinas blackout dormitorio", subject: "Cortina blackout (2 paños)", dims: "Riel 210 cm · alto 248 cm", fabric: ["ALG-207", "gris-perla"], meters: 6.2, stage: "terminaciones", start: -9, due: 2, assignee: "stf_marisol", total: 189990, balance: 94995, render: "curtain" },
    { n: 467, kind: "confeccion", customer: "antonia", orderIdx: 8, title: "Cojines a medida (4)", subject: "Cojín 50 × 50 ×4", dims: "50 × 50 cm", fabric: ["TER-301", "terracota"], meters: 1.2, stage: "listo", start: -7, due: 0, assignee: "stf_marisol", total: 111960, balance: 55980, render: "cushion" },
    { n: 468, kind: "confeccion", customer: "rodrigo", orderIdx: 9, title: "Manteles sala de degustación (12)", subject: "Mantel 280 × 160 ×12", dims: "280 × 160 cm", fabric: ["SAR-216", "marfil"], meters: 36, stage: "materiales", start: -5, due: 9, assignee: "stf_tomas", total: 779880, balance: 389940, render: "tablecloth" },
    { n: 469, kind: "instalacion", customer: "joaquin", title: "Instalación rieles departamento", subject: "3 ventanas", dims: "Ventanas 140–210 cm", stage: "verificadas", start: -6, due: 8, assignee: "stf_ignacio", total: 89970, balance: 89970, render: "rod" },
    { n: 450, kind: "tapiceria", customer: "isidora", title: "Sofá 2 cuerpos", subject: "Sofá 2 cuerpos", dims: "170 × 82 × 88 cm", fabric: ["BOU-401", "crudo"], meters: 9, stage: "entregado", start: -60, due: -35, assignee: "stf_hector", total: 412000, balance: 0, render: "sofa" },
    { n: 457, kind: "tapiceria", customer: "benjamin", title: "Sillón de lectura", subject: "Sillón", dims: "84 × 96 × 88 cm", fabric: ["CHE-501", "salvia"], meters: 5, stage: "listo", start: -20, due: 1, assignee: "stf_hector", total: 198000, balance: 99000, render: "armchair" },
  ];

  const workOrders: WorkOrder[] = wdefs.map((d, i) => {
    const stages = pipelines[d.kind];
    const idx = Math.max(0, stages.findIndex((s) => s.id === d.stage));
    const reached = stages.slice(0, idx + 1);
    const q = d.quote ? quote(d.quote) : undefined;
    const order = d.orderIdx != null ? orders[d.orderIdx] : undefined;
    const totals = q?.approval?.snapshot.totals;
    const total = totals?.total ?? d.total;
    const balance = totals?.balance ?? d.balance;
    const span = Math.max(1, -d.start);
    const hex = d.fabric ? fabric(d.fabric[0]).variants.find((v) => v.id === fabVar(...d.fabric!))!.hex : colorHex("crudo");
    const id = `wo_${d.n}`;
    const wo: WorkOrder = {
      id,
      number: `OT-${String(d.n).padStart(4, "0")}`,
      kind: d.kind,
      customerId: `cus_${d.customer}`,
      quoteId: q?.id,
      orderId: order?.id,
      title: d.title,
      subject: d.subject,
      dimensions: d.dims,
      fabricId: d.fabric ? fabId(d.fabric[0]) : undefined,
      fabricVariantId: d.fabric ? fabVar(...d.fabric) : undefined,
      fabricMeters: d.meters,
      materials: d.materials ?? [],
      finishes: d.finishes ?? [],
      photos: q?.request.items[0]?.photos.map((p) => p.mediaId) ?? [],
      progress: reached
        .filter((s) => ["recibido", "evaluacion", "tapiceria", "calidad", "corte", "confeccion", "terminaciones", "listo", "verificadas"].includes(s.id))
        .map((s, j) => ({ id: `pg_${d.n}_${j}`, at: at(d.start + Math.round(((j + 1) * span) / (reached.length + 1)), 16), caption: s.description, stage: s.id, hex: s.id === "recibido" || s.id === "evaluacion" ? colorHex("taupe") : hex })),
      assigneeId: d.assignee,
      startDate: day(d.start),
      dueDate: day(d.due),
      stage: d.stage,
      stageHistory: reached.map((s, j) => ({ stage: s.id, at: at(d.start + Math.round((j * span) / Math.max(1, reached.length)), 10), by: j === 0 ? "Sistema" : "Equipo de taller" })),
      notes: d.notes ?? "",
      quality: [
        { id: "q1", label: "Medidas verificadas", done: idx >= stages.length - 3 },
        { id: "q2", label: "Costuras y terminaciones", done: idx >= stages.length - 2 },
        { id: "q3", label: "Limpieza y embalaje", done: idx >= stages.length - 1 },
      ],
      total,
      balanceDue: balance,
      priority: d.priority ?? "normal",
      tasks: [
        { id: `tk_${d.n}_1`, workOrderId: id, title: d.kind === "instalacion" ? "Visita de verificación" : d.kind === "tapiceria" ? "Desarmado y evaluación" : "Corte de tela", kind: d.kind === "instalacion" ? "instalacion" : d.kind === "tapiceria" ? "evaluacion" : "corte", assigneeId: d.assignee, date: day(d.start + 3), hours: 3, done: idx > 2 },
        { id: `tk_${d.n}_2`, workOrderId: id, title: d.kind === "instalacion" ? "Instalación" : d.kind === "tapiceria" ? "Tapizado" : "Confección", kind: d.kind === "instalacion" ? "instalacion" : d.kind === "tapiceria" ? "tapizado" : "confeccion", assigneeId: d.assignee, date: day(Math.min(d.due - 2, d.start + Math.round(span * 0.7))), hours: 6, done: idx >= stages.length - 3 },
        { id: `tk_${d.n}_3`, workOrderId: id, title: "Control de calidad", kind: "calidad", assigneeId: "stf_carolina", date: day(d.due - 1), hours: 1, done: idx >= stages.length - 2 },
      ],
      createdAt: at(d.start),
    };
    if (q) q.workOrderIds.push(id);
    if (order) order.workOrderIds.push(id);
    void i;
    return wo;
  });

  // ——— Agenda
  type ADef = [kind: Appointment["kind"], customer: string, title: string, days: number, slot: number, status: Appointment["status"], assignee: string | null, extra?: Partial<Appointment>];
  const adefs: ADef[] = [
    ["visita_tecnica", "valentina", "Verificación de medidas dormitorio", 2, 1, "agendada", "stf_ignacio", { workOrderId: "wo_460", quoteId: "quo_0072" }],
    ["instalacion", "valentina", "Instalación cortinas dormitorio", 6, 0, "agendada", "stf_ignacio", { workOrderId: "wo_460" }],
    ["entrega", "valentina", "Entrega respaldo bouclé", 5, 2, "agendada", "stf_ignacio", { workOrderId: "wo_451" }],
    ["retiro", "paula", "Retiro sitiales lobby", -38, 0, "realizada", "stf_ignacio", { workOrderId: "wo_463" }],
    ["instalacion", "paula", "Instalación cortinas habitaciones", 16, 0, "solicitada", null, { workOrderId: "wo_464" }],
    ["retiro", "matias", "Retiro sofá 3 cuerpos", -7, 1, "realizada", "stf_ignacio", { workOrderId: "wo_465" }],
    ["entrega", "catalina", "Entrega sitial", 2, 3, "agendada", "stf_ignacio", { workOrderId: "wo_455" }],
    ["entrega", "benjamin", "Entrega sillón", 1, 2, "agendada", "stf_ignacio", { workOrderId: "wo_457" }],
    ["toma_medidas", "joaquin", "Toma de medidas 3 ventanas", -4, 1, "realizada", "stf_ignacio", { workOrderId: "wo_469" }],
    ["instalacion", "joaquin", "Instalación de rieles", 8, 0, "agendada", "stf_ignacio", { workOrderId: "wo_469" }],
    ["visita_tecnica", "martin", "Evaluación sofá 2 cuerpos", 4, 2, "solicitada", null, { quoteId: "quo_0105" }],
    ["toma_medidas", "florencia", "Medición ventanal living", 3, 1, "agendada", "stf_ignacio", { quoteId: "quo_0107" }],
    ["visita_tecnica", "cristobal", "Evaluación respaldo y banqueta", 9, 0, "solicitada", null, { quoteId: "quo_0109" }],
    ["retiro", "andres", "Retiro 24 sillas", 11, 0, "solicitada", null, { quoteId: "quo_0099" }],
    ["toma_medidas", "camila", "Departamento piloto", 6, 3, "agendada", "stf_ignacio", { quoteId: "quo_0111" }],
    ["visita_tecnica", "fernanda", "Evaluación sitial antiguo", 7, 1, "reprogramada", "stf_hector", { quoteId: "quo_0114" }],
  ];
  const SLOTS = ["09:00 – 11:00", "11:00 – 13:00", "14:00 – 16:00", "16:00 – 18:00"];
  const appointments: Appointment[] = adefs.map(([kind, cust, title, days, slot, status, assignee, extra], i) => {
    const c = customer(cust);
    const a = c.addresses[0]!;
    return {
      id: `apt_${i + 1}`,
      kind,
      customerId: c.id,
      title,
      date: day(days),
      slot: SLOTS[slot]!,
      assigneeId: assignee ?? undefined,
      status,
      address: `${a.street} ${a.number}`,
      comuna: a.comuna,
      notes: "",
      history: [{ at: at(Math.min(days, 0) - 2), note: "Cita creada." }, ...(status === "reprogramada" ? [{ at: at(-1), note: "Reprogramada a solicitud del cliente." }] : [])],
      ...extra,
    };
  });

  // ——— Inventario de telas (rollos y remanentes)
  const rolls: FabricRoll[] = [];
  for (const f of fabrics) {
    const rand = seeded(f.code);
    f.variants.forEach((v, vi) => {
      if (v.availability === "out_of_stock" || v.availability === "on_request") return;
      const count = v.availability === "low_stock" ? 1 : rand() < 0.35 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const length = f.rollWidthCm >= 280 ? 40 : 50;
        const low = v.availability === "low_stock" && k === 0;
        rolls.push({
          id: `roll_${v.id}_${k}`,
          fabricId: f.id,
          variantId: v.id,
          lot: `L${f.code.replace("-", "")}${vi}${k}`,
          lengthM: length,
          remainingM: Math.round((low ? 3 + rand() * 6 : 8 + rand() * (length - 8)) * 10) / 10,
          location: `Bodega ${String.fromCharCode(65 + (vi % 4))}-${1 + (k % 3)}`,
          receivedAt: at(-90 + Math.round(rand() * 60)),
          isRemnant: false,
        });
      }
      if (v.availability !== "low_stock" && rand() < 0.4) {
        rolls.push({ id: `roll_${v.id}_r`, fabricId: f.id, variantId: v.id, lot: "REM", lengthM: 4, remainingM: Math.round((0.8 + rand() * 2.8) * 10) / 10, location: "Remanentes", receivedAt: at(-30), isRemnant: true });
      }
    });
  }
  const reservations: InventoryReservation[] = workOrders
    .filter((w) => w.fabricVariantId && w.fabricMeters && !["entregado", "listo", "calidad"].includes(w.stage))
    .map((w) => ({ id: `res_${w.id}`, fabricId: w.fabricId!, variantId: w.fabricVariantId!, meters: w.fabricMeters!, workOrderId: w.id, quoteId: w.quoteId, createdAt: w.createdAt, note: `Reserva para ${w.number}` }));

  const notifications: AdminNotification[] = [
    { id: "ntf_1", at: at(0, 9), title: "Nueva solicitud de tapicería", body: "COT-2026-0114 · Fernanda Silva · Restauración de sitial", href: "/admin/cotizaciones/quo_0114", read: false },
    { id: "ntf_2", at: at(-1, 15), title: "Nueva solicitud de tapicería", body: "COT-2026-0112 · Sebastián Díaz · Sillón", href: "/admin/cotizaciones/quo_0112", read: false },
    { id: "ntf_3", at: at(-2, 12), title: "Funda con geometría compleja", body: "COT-2026-0116 · Seccional en L requiere evaluación", href: "/admin/cotizaciones/quo_0116", read: false },
    { id: "ntf_4", at: at(-3, 18), title: "Presupuesto aprobado · abono pendiente", body: "COT-2026-0099 · Restaurante Fogón de Mar", href: "/admin/cotizaciones/quo_0099", read: true },
    { id: "ntf_5", at: at(-4, 10), title: "Stock bajo de tela", body: "Revisa las alertas de reposición en inventario.", href: "/admin/inventario", read: true },
  ];

  settings.counters = { order: orderSeq + 5, quote: 120, workOrder: 470 };
  return { quotes, orders, workOrders, appointments, rolls, reservations, notifications };
}
