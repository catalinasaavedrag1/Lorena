import type { ConfiguratorSchema } from "@/domain";

export const manteles: Omit<ConfiguratorSchema, "updatedAt"> = {
  id: "manteles",
  slug: "manteles",
  name: "Manteles a medida",
  tagline: "La caída exacta para tu mesa",
  description: "Calcula las medidas terminadas del mantel según tu mesa y la caída que prefieras.",
  productId: "prd_manteles-a-medida",
  fabricApplication: "manteles",
  previewKind: "tablecloth",
  measurementKind: "table",
  multiItem: false,
  leadTime: { min: 6, max: 10 },
  active: true,
  version: 1,
  steps: [
    {
      id: "forma",
      title: "Forma de la mesa",
      shortTitle: "Forma",
      fields: [
        { id: "shape", kind: "visual-choice", label: "Forma", required: true, default: "rectangular", options: [
          { value: "rectangular", label: "Rectangular", icon: "table-rect" },
          { value: "cuadrada", label: "Cuadrada", icon: "table-square" },
          { value: "redonda", label: "Redonda", icon: "table-round" },
          { value: "ovalada", label: "Ovalada", icon: "table-oval" },
        ] },
      ],
    },
    {
      id: "medidas",
      title: "Medidas de la mesa",
      shortTitle: "Medidas",
      description: "Mide la cubierta de la mesa, sin considerar el mantel actual.",
      diagram: "table",
      fields: [
        { id: "length", kind: "measurement", label: "Largo de la mesa", unit: "cm", min: 40, max: 500, step: 0.5, default: 180, required: true, diagramKey: "length", width: "half", visibleIf: { field: "shape", op: "in", value: ["rectangular", "ovalada"] } },
        { id: "width", kind: "measurement", label: "Ancho de la mesa", unit: "cm", min: 40, max: 250, step: 0.5, default: 90, required: true, diagramKey: "width", width: "half", visibleIf: { field: "shape", op: "in", value: ["rectangular", "ovalada"] } },
        { id: "side", kind: "measurement", label: "Lado de la mesa", unit: "cm", min: 40, max: 250, step: 0.5, default: 90, required: true, diagramKey: "side", width: "half", visibleIf: { field: "shape", op: "eq", value: "cuadrada" } },
        { id: "diameter", kind: "measurement", label: "Diámetro", unit: "cm", min: 40, max: 250, step: 0.5, default: 120, required: true, diagramKey: "diameter", width: "half", visibleIf: { field: "shape", op: "eq", value: "redonda" } },
        { id: "height", kind: "measurement", label: "Altura de la mesa", unit: "cm", min: 40, max: 110, step: 0.5, default: 75, required: true, diagramKey: "height", width: "half" },
        { id: "drop", kind: "measurement", label: "Caída deseada por lado", unit: "cm", min: 5, max: 110, step: 0.5, default: 25, required: true, diagramKey: "drop", width: "half", options: [
          { value: "15", label: "Corta · 15 cm" },
          { value: "25", label: "Estándar · 25 cm" },
          { value: "35", label: "Formal · 35 cm" },
        ] },
      ],
    },
    {
      id: "tela",
      title: "Tela y color",
      shortTitle: "Tela",
      fields: [{ id: "fabric", kind: "fabric", label: "Tela", required: true, fabricApplication: "manteles" }],
    },
    {
      id: "terminaciones",
      title: "Terminaciones",
      shortTitle: "Terminaciones",
      priceKind: "finish",
      fields: [
        { id: "edge", kind: "visual-choice", label: "Terminación de bordes", default: "dobladillo-doble", options: [
          { value: "dobladillo-simple", label: "Dobladillo simple", icon: "edge-simple" },
          { value: "dobladillo-doble", label: "Dobladillo con inglete", icon: "edge-mitre", priceDelta: 900, priceUnit: "por_metro_lineal" },
          { value: "vivo", label: "Vivo perimetral", icon: "edge-piping", priceDelta: 1900, priceUnit: "por_metro_lineal" },
          { value: "flecos", label: "Flecos", icon: "edge-fringe", priceDelta: 2900, priceUnit: "por_metro_lineal" },
          { value: "feston", label: "Festón bordado", icon: "edge-scallop", priceDelta: 3900, priceUnit: "por_metro_lineal" },
        ] },
        { id: "embroidery", kind: "choice", label: "Bordado", default: "sin", options: [
          { value: "sin", label: "Sin bordado" },
          { value: "iniciales", label: "Iniciales", priceDelta: 7900, priceUnit: "fijo" },
          { value: "guarda", label: "Guarda bordada", priceDelta: 2400, priceUnit: "por_metro_lineal" },
        ] },
        { id: "initials", kind: "text", label: "Iniciales (máx. 3)", placeholder: "Ej.: VRM", default: "", visibleIf: { field: "embroidery", op: "eq", value: "iniciales" } },
      ],
    },
    {
      id: "complementos",
      title: "Cantidad y complementos",
      shortTitle: "Complementos",
      priceKind: "accessory",
      fields: [
        { id: "quantity", kind: "number", label: "Cantidad de manteles", unit: "un", min: 1, max: 50, step: 1, default: 1, required: true, width: "half" },
        { id: "napkins", kind: "number", label: "Servilletas a juego", unit: "un", min: 0, max: 48, step: 1, default: 0, width: "half", help: "Se confeccionan en la misma tela." },
        { id: "napkinSize", kind: "choice", label: "Medida de servilletas", default: "45", visibleIf: { field: "napkins", op: "gt", value: 0 }, options: [
          { value: "40", label: "40 × 40 cm" },
          { value: "45", label: "45 × 45 cm" },
          { value: "50", label: "50 × 50 cm" },
        ] },
        { id: "runner", kind: "toggle", label: "Camino de mesa a juego", default: false },
        { id: "placemats", kind: "number", label: "Individuales a juego", unit: "un", min: 0, max: 24, step: 1, default: 0, width: "half" },
      ],
    },
    { id: "resumen", title: "Resumen", shortTitle: "Resumen", component: "summary", fields: [] },
  ],
  rules: [
    { id: "drop-height", stepId: "medidas", left: "drop", op: "lte", right: "height", message: "La caída no puede ser mayor que la altura de la mesa.", severity: "error" },
    { id: "rect-orientation", stepId: "medidas", when: { field: "shape", op: "eq", value: "rectangular" }, left: "length", op: "gte", right: "width", message: "El largo suele ser mayor o igual al ancho. Revisa si están invertidos.", severity: "warning" },
  ],
  quoteTriggers: [
    { id: "oval-pattern", when: { all: [{ field: "shape", op: "eq", value: "ovalada" }, { field: "embroidery", op: "eq", value: "guarda" }] }, reason: "Guarda bordada en mantel ovalado: requiere revisión del patrón." },
    { id: "round-fringe", when: { all: [{ field: "shape", op: "eq", value: "redonda" }, { field: "edge", op: "eq", value: "flecos" }] }, reason: "Flecos en mantel redondo: requiere evaluación de terminación." },
  ],
};
