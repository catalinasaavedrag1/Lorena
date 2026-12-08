import type { ConfiguratorSchema } from "@/domain";

export const sabanas: Omit<ConfiguratorSchema, "updatedAt"> = {
  id: "sabanas",
  slug: "sabanas",
  name: "Sábanas a medida",
  tagline: "Para cualquier colchón",
  description: "Medidas estándar o personalizadas, piezas sueltas o juegos completos.",
  productId: "prd_sabanas-a-medida",
  fabricApplication: "sabanas",
  previewKind: "bedding",
  measurementKind: "bed",
  multiItem: false,
  leadTime: { min: 7, max: 12 },
  active: true,
  version: 1,
  steps: [
    {
      id: "medida",
      title: "Medida del colchón",
      shortTitle: "Medida",
      description: "Las medidas estándar son referenciales y pueden variar entre fabricantes. Mide tu colchón para mayor precisión.",
      diagram: "mattress",
      fields: [
        { id: "preset", kind: "choice", label: "Tamaño", required: true, default: "dos-plazas", options: [
          { value: "plaza", label: "1 plaza", description: "90 × 190", presets: { mattressWidth: 90, mattressLength: 190 } },
          { value: "plaza-y-media", label: "1½ plaza", description: "105 × 200", presets: { mattressWidth: 105, mattressLength: 200 } },
          { value: "dos-plazas", label: "2 plazas", description: "150 × 200", presets: { mattressWidth: 150, mattressLength: 200 } },
          { value: "queen", label: "Queen", description: "160 × 200", presets: { mattressWidth: 160, mattressLength: 200 } },
          { value: "king", label: "King", description: "180 × 200", presets: { mattressWidth: 180, mattressLength: 200 } },
          { value: "super-king", label: "Super King", description: "200 × 200", presets: { mattressWidth: 200, mattressLength: 200 } },
          { value: "personalizada", label: "Personalizada", description: "Ingresa tus medidas" },
        ] },
        { id: "mattressWidth", kind: "measurement", label: "Ancho del colchón", unit: "cm", min: 60, max: 260, step: 0.5, default: 150, required: true, diagramKey: "width", width: "half" },
        { id: "mattressLength", kind: "measurement", label: "Largo del colchón", unit: "cm", min: 120, max: 240, step: 0.5, default: 200, required: true, diagramKey: "length", width: "half" },
        { id: "mattressHeight", kind: "measurement", label: "Altura del colchón", unit: "cm", min: 10, max: 55, step: 0.5, default: 28, required: true, diagramKey: "height", width: "half", help: "Incluye pillow top o cubrecolchón si lo usas." },
      ],
    },
    {
      id: "piezas",
      title: "Piezas",
      shortTitle: "Piezas",
      priceKind: "labor",
      fields: [
        { id: "setType", kind: "visual-choice", label: "¿Qué necesitas?", required: true, default: "juego", options: [
          { value: "juego", label: "Juego completo", description: "Ajustable, superior y fundas", icon: "set-full" },
          { value: "ajustable", label: "Sábana ajustable", icon: "set-fitted" },
          { value: "superior", label: "Sábana superior", icon: "set-flat" },
          { value: "fundas", label: "Solo fundas", icon: "set-pillow" },
        ] },
        { id: "pillowcases", kind: "number", label: "Cantidad de fundas de almohada", unit: "un", min: 0, max: 8, step: 1, default: 2, width: "half", visibleIf: { field: "setType", op: "in", value: ["juego", "fundas"] } },
        { id: "pillowSize", kind: "choice", label: "Medida de almohada", default: "50x70", visibleIf: { field: "setType", op: "in", value: ["juego", "fundas"] }, options: [
          { value: "50x70", label: "50 × 70 cm" },
          { value: "50x90", label: "50 × 90 cm" },
          { value: "65x65", label: "65 × 65 cm (europea)" },
        ] },
      ],
    },
    {
      id: "tela",
      title: "Material y color",
      shortTitle: "Tela",
      fields: [{ id: "fabric", kind: "fabric", label: "Tela", required: true, fabricApplication: "sabanas" }],
    },
    {
      id: "terminaciones",
      title: "Terminaciones",
      shortTitle: "Terminaciones",
      priceKind: "finish",
      fields: [
        { id: "finish", kind: "visual-choice", label: "Terminación", default: "dobladillo", options: [
          { value: "dobladillo", label: "Dobladillo", icon: "edge-simple" },
          { value: "vainilla", label: "Vainilla calada", icon: "edge-hemstitch", priceDelta: 4900, priceUnit: "por_unidad" },
          { value: "vivo", label: "Vivo en contraste", icon: "edge-piping", priceDelta: 3900, priceUnit: "por_unidad" },
          { value: "feston", label: "Festón bordado", icon: "edge-scallop", priceDelta: 6900, priceUnit: "por_unidad" },
        ] },
        { id: "embroidery", kind: "choice", label: "Bordado", default: "sin", options: [
          { value: "sin", label: "Sin bordado" },
          { value: "monograma", label: "Monograma", priceDelta: 9900, priceUnit: "fijo" },
        ] },
        { id: "monogram", kind: "text", label: "Iniciales del monograma (máx. 3)", default: "", placeholder: "Ej.: AM", visibleIf: { field: "embroidery", op: "eq", value: "monograma" } },
        { id: "quantity", kind: "number", label: "Cantidad de juegos", unit: "un", min: 1, max: 40, step: 1, default: 1, required: true, width: "half" },
      ],
    },
    { id: "resumen", title: "Resumen", shortTitle: "Resumen", component: "summary", fields: [] },
  ],
  rules: [
    { id: "length-vs-width", stepId: "medida", left: "mattressLength", op: "gte", right: "mattressWidth", message: "El largo del colchón suele ser mayor que el ancho.", severity: "warning" },
  ],
  quoteTriggers: [
    { id: "deep", when: { field: "mattressHeight", op: "gt", value: 42 }, reason: "Colchones de más de 42 cm requieren patronaje especial." },
    { id: "wide", when: { field: "mattressWidth", op: "gt", value: 220 }, reason: "Anchos sobre 220 cm requieren unión de paños." },
  ],
};
