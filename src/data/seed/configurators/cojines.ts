import type { ConfiguratorSchema } from "@/domain";

export const cojines: Omit<ConfiguratorSchema, "updatedAt"> = {
  id: "cojines",
  slug: "cojines",
  name: "Cojines y fundas a medida",
  tagline: "Combina telas, vivos y rellenos",
  description: "Cojines de cualquier forma, con telas distintas por cara y terminaciones a elección.",
  productId: "prd_cojines-a-medida",
  fabricApplication: "cojines",
  previewKind: "cushion",
  multiItem: false,
  leadTime: { min: 5, max: 9 },
  active: true,
  version: 1,
  steps: [
    {
      id: "forma",
      title: "Forma",
      shortTitle: "Forma",
      fields: [
        { id: "shape", kind: "visual-choice", label: "Forma", required: true, default: "cuadrado", options: [
          { value: "cuadrado", label: "Cuadrado", icon: "cushion-square" },
          { value: "rectangular", label: "Rectangular", icon: "cushion-rect" },
          { value: "redondo", label: "Redondo", icon: "cushion-round" },
          { value: "cilindrico", label: "Cilíndrico", icon: "cushion-bolster" },
          { value: "personalizado", label: "Medida especial", description: "Para bancas, ventanas o asientos", icon: "cushion-custom" },
        ] },
      ],
    },
    {
      id: "medidas",
      title: "Medidas",
      shortTitle: "Medidas",
      diagram: "cushion",
      fields: [
        { id: "length", kind: "measurement", label: "Largo", unit: "cm", min: 20, max: 200, step: 0.5, default: 45, required: true, diagramKey: "length", width: "half", visibleIf: { field: "shape", op: "in", value: ["cuadrado", "rectangular", "personalizado"] }, options: [
          { value: "40", label: "40" }, { value: "45", label: "45" }, { value: "50", label: "50" }, { value: "60", label: "60" },
        ] },
        { id: "width", kind: "measurement", label: "Ancho", unit: "cm", min: 20, max: 120, step: 0.5, default: 30, required: true, diagramKey: "width", width: "half", visibleIf: { field: "shape", op: "in", value: ["rectangular", "personalizado"] } },
        { id: "diameter", kind: "measurement", label: "Diámetro", unit: "cm", min: 15, max: 80, step: 0.5, default: 40, required: true, diagramKey: "diameter", width: "half", visibleIf: { field: "shape", op: "in", value: ["redondo", "cilindrico"] } },
        { id: "bolsterLength", kind: "measurement", label: "Largo del cilindro", unit: "cm", min: 30, max: 200, step: 0.5, default: 50, required: true, diagramKey: "length", width: "half", visibleIf: { field: "shape", op: "eq", value: "cilindrico" } },
        { id: "thickness", kind: "measurement", label: "Grosor (fuelle)", unit: "cm", min: 0, max: 20, step: 0.5, default: 0, diagramKey: "thickness", width: "half", help: "0 = cojín sin fuelle lateral.", visibleIf: { field: "shape", op: "nin", value: ["cilindrico"] } },
      ],
    },
    {
      id: "telas",
      title: "Telas",
      shortTitle: "Telas",
      description: "Puedes combinar telas distintas del catálogo maestro.",
      fields: [
        { id: "frontFabric", kind: "fabric", label: "Tela frontal", required: true, fabricApplication: "cojines" },
        { id: "sameBack", kind: "toggle", label: "Usar la misma tela en la cara posterior", default: true },
        { id: "backFabric", kind: "fabric", label: "Tela posterior", required: true, fabricApplication: "cojines", visibleIf: { field: "sameBack", op: "falsy" } },
      ],
    },
    {
      id: "detalles",
      title: "Detalles",
      shortTitle: "Detalles",
      priceKind: "finish",
      fields: [
        { id: "piping", kind: "choice", label: "Vivo perimetral", default: "sin", options: [
          { value: "sin", label: "Sin vivo" },
          { value: "mismo", label: "En la misma tela", priceDelta: 1900, priceUnit: "por_metro_lineal" },
          { value: "contraste", label: "En tela de contraste", priceDelta: 2400, priceUnit: "por_metro_lineal" },
        ] },
        { id: "pipingFabric", kind: "fabric", label: "Tela del vivo", required: true, fabricApplication: "cojines", visibleIf: { field: "piping", op: "eq", value: "contraste" } },
        { id: "fringe", kind: "choice", label: "Flecos", default: "sin", options: [
          { value: "sin", label: "Sin flecos" },
          { value: "flecos", label: "Flecos cortos", priceDelta: 2900, priceUnit: "por_metro_lineal" },
          { value: "pompones", label: "Pompones", priceDelta: 3400, priceUnit: "por_metro_lineal" },
          { value: "borlas", label: "Borlas en esquinas", priceDelta: 3900, priceUnit: "fijo" },
        ] },
        { id: "closure", kind: "choice", label: "Cierre", default: "cremallera", options: [
          { value: "cremallera", label: "Cremallera oculta", priceDelta: 1500, priceUnit: "fijo" },
          { value: "botones", label: "Botones forrados", priceDelta: 2900, priceUnit: "fijo" },
          { value: "sobre", label: "Cierre sobre (sin cierre)" },
        ] },
        { id: "embroidery", kind: "choice", label: "Bordado", default: "sin", options: [
          { value: "sin", label: "Sin bordado" },
          { value: "iniciales", label: "Iniciales", priceDelta: 5900, priceUnit: "fijo" },
          { value: "motivo", label: "Motivo botánico", priceDelta: 9900, priceUnit: "fijo" },
        ] },
        { id: "embroideryText", kind: "text", label: "Texto del bordado (máx. 3)", default: "", visibleIf: { field: "embroidery", op: "eq", value: "iniciales" } },
      ],
    },
    {
      id: "relleno",
      title: "Relleno y cantidad",
      shortTitle: "Relleno",
      priceKind: "filling",
      fields: [
        { id: "filling", kind: "visual-choice", label: "Relleno", default: "fibra", options: [
          { value: "funda", label: "Solo funda", icon: "fill-none" },
          { value: "fibra", label: "Fibra siliconada", icon: "fill-fiber", priceDelta: 32000, priceUnit: "por_m2" },
          { value: "pluma-fibra", label: "Pluma y fibra", icon: "fill-mix", priceDelta: 52000, priceUnit: "por_m2" },
          { value: "pluma", label: "Pluma", icon: "fill-feather", priceDelta: 72000, priceUnit: "por_m2" },
          { value: "espuma", label: "Espuma alta densidad", icon: "fill-foam", priceDelta: 64000, priceUnit: "por_m2" },
        ] },
        { id: "quantity", kind: "number", label: "Cantidad", unit: "un", min: 1, max: 60, step: 1, default: 2, required: true, width: "half" },
      ],
    },
    { id: "resumen", title: "Resumen", shortTitle: "Resumen", component: "summary", fields: [] },
  ],
  rules: [
    { id: "rect-width", stepId: "medidas", when: { field: "shape", op: "eq", value: "rectangular" }, left: "width", op: "lte", right: "length", message: "El ancho de un cojín rectangular suele ser menor que el largo.", severity: "warning" },
  ],
  quoteTriggers: [
    { id: "big", when: { field: "length", op: "gt", value: 120 }, reason: "Cojines sobre 120 cm requieren evaluación (bancas o asientos de ventana)." },
    { id: "custom-foam", when: { all: [{ field: "shape", op: "eq", value: "personalizado" }, { field: "filling", op: "eq", value: "espuma" }] }, reason: "Espuma con forma especial: se confirma el corte con plantilla." },
  ],
};
