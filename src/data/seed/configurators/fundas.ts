import type { ConfiguratorSchema, Condition } from "@/domain";

const SOFAS = ["sofa-2", "sofa-3", "sofa-4", "seccional-l", "sofa-u", "chaise-longue"];
const hasArms: Condition = { field: "furniture", op: "nin", value: ["silla", "chaise-longue"] };
const hasCushions: Condition = { field: "furniture", op: "nin", value: ["silla"] };

export const fundas: Omit<ConfiguratorSchema, "updatedAt"> = {
  id: "fundas",
  slug: "fundas",
  name: "Fundas de sofá y cubretapices",
  tagline: "Renueva sin retapizar",
  description: "Fundas ajustadas, holgadas, elásticas y cubretapices según la forma de tu mueble.",
  productId: "prd_fundas-de-sofa-a-medida",
  fabricApplication: "fundas",
  previewKind: "furniture",
  measurementKind: "furniture",
  multiItem: false,
  leadTime: { min: 10, max: 18 },
  active: true,
  version: 1,
  steps: [
    {
      id: "mueble",
      title: "Tu mueble",
      shortTitle: "Mueble",
      fields: [
        { id: "furniture", kind: "visual-choice", label: "Tipo de mueble", required: true, default: "sofa-3", options: [
          { value: "sofa-2", label: "Sofá 2 cuerpos", icon: "furn-sofa-2" },
          { value: "sofa-3", label: "Sofá 3 cuerpos", icon: "furn-sofa-3" },
          { value: "sofa-4", label: "Sofá 4 cuerpos", icon: "furn-sofa-4" },
          { value: "seccional-l", label: "Seccional en L", icon: "furn-seccional-l" },
          { value: "sofa-u", label: "Sofá en U", icon: "furn-sofa-u" },
          { value: "chaise-longue", label: "Chaise longue", icon: "furn-chaise-longue" },
          { value: "sillon", label: "Sillón individual", icon: "furn-sillon" },
          { value: "sitial", label: "Sitial", icon: "furn-sitial" },
          { value: "silla", label: "Silla", icon: "furn-silla" },
          { value: "otro", label: "Otro", icon: "furn-otro" },
        ] },
      ],
    },
    {
      id: "medidas",
      title: "Medidas del mueble",
      shortTitle: "Medidas",
      description: "Mide en los puntos más anchos. Si tienes un mueble similar guardado, puedes cargar sus medidas.",
      diagram: "furniture",
      fields: [
        { id: "totalWidth", kind: "measurement", label: "Ancho total", unit: "cm", min: 35, max: 450, step: 0.5, default: 210, required: true, diagramKey: "totalWidth", width: "half" },
        { id: "totalHeight", kind: "measurement", label: "Altura total", unit: "cm", min: 40, max: 140, step: 0.5, default: 85, required: true, diagramKey: "totalHeight", width: "half" },
        { id: "depth", kind: "measurement", label: "Profundidad", unit: "cm", min: 35, max: 200, step: 0.5, default: 92, required: true, diagramKey: "depth", width: "half" },
        { id: "seatWidth", kind: "measurement", label: "Ancho del asiento", unit: "cm", min: 30, max: 400, step: 0.5, default: 170, diagramKey: "seatWidth", width: "half" },
        { id: "seatDepth", kind: "measurement", label: "Profundidad del asiento", unit: "cm", min: 30, max: 120, step: 0.5, default: 58, diagramKey: "seatDepth", width: "half" },
        { id: "backHeight", kind: "measurement", label: "Altura del respaldo", unit: "cm", min: 15, max: 100, step: 0.5, default: 42, diagramKey: "backHeight", width: "half" },
        { id: "armHeight", kind: "measurement", label: "Altura de los brazos", unit: "cm", min: 30, max: 90, step: 0.5, default: 62, diagramKey: "armHeight", width: "half", visibleIf: hasArms },
        { id: "armWidth", kind: "measurement", label: "Ancho de los brazos", unit: "cm", min: 5, max: 45, step: 0.5, default: 20, diagramKey: "armWidth", width: "half", visibleIf: hasArms },
        { id: "cushions", kind: "number", label: "Cantidad de cojines de asiento", unit: "un", min: 0, max: 8, step: 1, default: 3, width: "half", visibleIf: hasCushions },
        { id: "cushionWidth", kind: "measurement", label: "Ancho de cada cojín", unit: "cm", min: 30, max: 120, step: 0.5, default: 57, width: "half", visibleIf: { all: [hasCushions, { field: "cushions", op: "gt", value: 0 }] } },
        { id: "cushionDepth", kind: "measurement", label: "Fondo de cada cojín", unit: "cm", min: 30, max: 100, step: 0.5, default: 58, width: "half", visibleIf: { all: [hasCushions, { field: "cushions", op: "gt", value: 0 }] } },
        { id: "cushionThickness", kind: "measurement", label: "Grosor de cada cojín", unit: "cm", min: 4, max: 30, step: 0.5, default: 14, width: "half", visibleIf: { all: [hasCushions, { field: "cushions", op: "gt", value: 0 }] } },
        { id: "modules", kind: "number", label: "Cantidad de módulos", unit: "un", min: 2, max: 8, step: 1, default: 3, width: "half", visibleIf: { field: "furniture", op: "in", value: ["seccional-l", "sofa-u"] } },
        { id: "chaiseSide", kind: "choice", label: "Orientación del chaise longue", default: "derecha", visibleIf: { field: "furniture", op: "in", value: ["seccional-l", "chaise-longue"] }, options: [
          { value: "izquierda", label: "Izquierda", description: "Mirando el mueble de frente" },
          { value: "derecha", label: "Derecha", description: "Mirando el mueble de frente" },
        ] },
        { id: "backType", kind: "choice", label: "Tipo de respaldo", default: "cojines", options: [
          { value: "fijo", label: "Fijo" },
          { value: "cojines", label: "Cojines sueltos" },
          { value: "capitone", label: "Capitoné" },
        ] },
        { id: "armShape", kind: "choice", label: "Forma de los brazos", default: "rectos", visibleIf: hasArms, options: [
          { value: "rectos", label: "Rectos" },
          { value: "redondeados", label: "Redondeados" },
          { value: "enrollados", label: "Enrollados" },
          { value: "sin-brazos", label: "Sin brazos" },
        ] },
      ],
    },
    {
      id: "tipo",
      title: "Tipo de funda",
      shortTitle: "Tipo",
      priceKind: "labor",
      fields: [
        { id: "coverType", kind: "visual-choice", label: "Tipo de funda", required: true, default: "holgada", options: [
          { value: "ajustada", label: "Funda ajustada", description: "Patronaje a la forma exacta", icon: "cover-ajustada", priceDelta: 59000, priceUnit: "por_unidad" },
          { value: "holgada", label: "Funda holgada", description: "Caída relajada", icon: "cover-holgada", priceDelta: 42000, priceUnit: "por_unidad" },
          { value: "elastica", label: "Funda elástica", description: "Punto que se adapta", icon: "cover-elastica", priceDelta: 22000, priceUnit: "por_unidad" },
          { value: "removible", label: "Funda removible", description: "Por piezas con cierres", icon: "cover-removible", priceDelta: 52000, priceUnit: "por_unidad" },
          { value: "cubretapiz", label: "Cubretapiz", description: "Manta que cubre el mueble", icon: "cover-cubretapiz", priceDelta: 16000, priceUnit: "por_unidad" },
          { value: "protector-parcial", label: "Protector parcial", description: "Asiento y brazos", icon: "cover-protector-parcial", priceDelta: 11000, priceUnit: "por_unidad" },
          { value: "protector-completo", label: "Protector completo", description: "Asiento, brazos y respaldo", icon: "cover-protector-completo", priceDelta: 16000, priceUnit: "por_unidad" },
          { value: "cojines", label: "Fundas de cojines", description: "Solo los cojines", icon: "cover-cojines", priceDelta: 9000, priceUnit: "por_unidad" },
        ] },
      ],
    },
    {
      id: "tela",
      title: "Tela",
      shortTitle: "Tela",
      description: "Filtra por resistencia a manchas, mascotas y lavado.",
      fields: [{ id: "fabric", kind: "fabric", label: "Tela", required: true, fabricApplication: "fundas" }],
    },
    {
      id: "detalles",
      title: "Detalles",
      shortTitle: "Detalles",
      priceKind: "finish",
      fields: [
        { id: "closure", kind: "choice", label: "Cierres", default: "cremallera", options: [
          { value: "cremallera", label: "Cremalleras ocultas", priceDelta: 2500, priceUnit: "por_unidad" },
          { value: "elastico", label: "Elásticos inferiores" },
          { value: "velcro", label: "Velcro", priceDelta: 1500, priceUnit: "por_unidad" },
          { value: "lazos", label: "Lazos", priceDelta: 1500, priceUnit: "por_unidad" },
        ] },
        { id: "skirt", kind: "choice", label: "Terminación inferior", default: "recta", options: [
          { value: "sin", label: "Sin faldón" },
          { value: "recta", label: "Faldón recto", priceDelta: 2900, priceUnit: "por_metro_lineal" },
          { value: "plisado", label: "Faldón plisado", priceDelta: 5900, priceUnit: "por_metro_lineal" },
        ] },
        { id: "piping", kind: "toggle", label: "Vivos en costuras", default: false, priceDelta: 4900, priceUnit: "por_unidad" },
        { id: "notes", kind: "textarea", label: "Observaciones", default: "", placeholder: "Ej.: el brazo izquierdo tiene un desgaste, preferimos cierre por detrás…" },
      ],
    },
    {
      id: "fotos",
      title: "Fotografías del mueble",
      shortTitle: "Fotos",
      description: "Las fotos nos ayudan a validar la forma. No se analizan automáticamente: las revisa nuestro equipo.",
      fields: [
        { id: "photos", kind: "photos", label: "Fotografías", photoSlots: [
          { id: "frontal", label: "Frontal", hint: "De frente, a la altura del asiento" },
          { id: "lateral", label: "Lateral" },
          { id: "posterior", label: "Posterior" },
          { id: "detalle", label: "Detalles", hint: "Brazos, patas o terminaciones" },
        ] },
      ],
    },
    { id: "resumen", title: "Resumen", shortTitle: "Resumen", component: "summary", fields: [] },
  ],
  rules: [
    { id: "seat-vs-total", stepId: "medidas", left: "seatWidth", op: "lte", right: "totalWidth", message: "El ancho del asiento no puede superar el ancho total.", severity: "error" },
    { id: "seatdepth-vs-depth", stepId: "medidas", left: "seatDepth", op: "lte", right: "depth", message: "La profundidad del asiento no puede superar la profundidad total.", severity: "error" },
    { id: "arm-vs-height", stepId: "medidas", when: hasArms, left: "armHeight", op: "lte", right: "totalHeight", message: "La altura de los brazos no puede superar la altura total.", severity: "error" },
  ],
  quoteTriggers: [
    { id: "complex", when: { field: "furniture", op: "in", value: ["seccional-l", "sofa-u", "otro"] }, reason: "Geometría compleja: requiere evaluación y patronaje en terreno." },
    { id: "capitone", when: { field: "backType", op: "eq", value: "capitone" }, reason: "Respaldo capitoné: la funda requiere patronaje especial." },
    { id: "rolled", when: { all: [{ field: "armShape", op: "eq", value: "enrollados" }, { field: "coverType", op: "in", value: ["ajustada", "removible"] }] }, reason: "Brazos enrollados con funda ajustada requieren prueba de patrón." },
    { id: "fitted-sofa", when: { all: [{ field: "coverType", op: "in", value: ["ajustada", "removible"] }, { field: "furniture", op: "in", value: SOFAS }] }, reason: "Las fundas ajustadas de sofá se confirman con fotografías o visita." },
  ],
};
