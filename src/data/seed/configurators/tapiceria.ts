import type { ConfiguratorSchema, Condition } from "@/domain";
import { LOGISTICS_OPTIONS } from "@/data/vocabulary";

const isSofa: Condition = { field: "furniture", op: "eq", value: "sofa" };
const withArms: Condition = { field: "furniture", op: "in", value: ["sofa", "sillon", "sitial"] };

export const tapiceria: Omit<ConfiguratorSchema, "updatedAt"> = {
  id: "tapiceria",
  slug: "tapiceria",
  name: "Cotización de tapicería",
  tagline: "Renueva tus muebles",
  description: "Retapizado, cambio de espumas, reparación y restauración. Puedes incluir varios muebles en una misma solicitud.",
  fabricApplication: "tapiceria",
  previewKind: "upholstery",
  measurementKind: "furniture",
  multiItem: true,
  leadTime: { min: 15, max: 25 },
  active: true,
  version: 1,
  steps: [
    {
      id: "mueble",
      title: "Identifica el mueble",
      shortTitle: "Mueble",
      scope: "item",
      fields: [
        { id: "furniture", kind: "visual-choice", label: "Tipo de mueble", required: true, default: "sofa", options: [
          { value: "sofa", label: "Sofá", icon: "furn-sofa-3" },
          { value: "sillon", label: "Sillón", icon: "furn-sillon" },
          { value: "sitial", label: "Sitial", icon: "furn-sitial" },
          { value: "silla", label: "Silla", icon: "furn-silla" },
          { value: "respaldo-cama", label: "Respaldo de cama", icon: "furn-respaldo" },
          { value: "banqueta", label: "Banqueta", icon: "furn-banqueta" },
          { value: "otro", label: "Otro", icon: "furn-otro" },
        ] },
        { id: "sofaSize", kind: "choice", label: "Tamaño del sofá", default: "3", visibleIf: isSofa, options: [
          { value: "2", label: "2 cuerpos" },
          { value: "3", label: "3 cuerpos" },
          { value: "4", label: "4 cuerpos" },
          { value: "seccional", label: "Seccional" },
        ] },
        { id: "label", kind: "text", label: "Nombre para identificarlo", placeholder: "Ej.: Sofá del living", default: "", width: "half" },
        { id: "quantity", kind: "number", label: "Cantidad", unit: "un", min: 1, max: 40, step: 1, default: 1, required: true, width: "half" },
      ],
    },
    {
      id: "medidas",
      title: "Medidas",
      shortTitle: "Medidas",
      scope: "item",
      diagram: "upholstery",
      description: "Medidas aproximadas. Las confirmamos en la evaluación.",
      fields: [
        { id: "totalWidth", kind: "measurement", label: "Ancho total", unit: "cm", min: 30, max: 450, step: 1, default: 200, required: true, diagramKey: "totalWidth", width: "half" },
        { id: "totalHeight", kind: "measurement", label: "Altura total", unit: "cm", min: 30, max: 180, step: 1, default: 85, required: true, diagramKey: "totalHeight", width: "half" },
        { id: "depth", kind: "measurement", label: "Profundidad", unit: "cm", min: 5, max: 200, step: 1, default: 90, required: true, diagramKey: "depth", width: "half" },
        { id: "seatHeight", kind: "measurement", label: "Altura del asiento", unit: "cm", min: 20, max: 80, step: 1, default: 45, diagramKey: "seatHeight", width: "half", visibleIf: { field: "furniture", op: "nin", value: ["respaldo-cama"] } },
        { id: "armHeight", kind: "measurement", label: "Altura de los brazos", unit: "cm", min: 30, max: 100, step: 1, default: 62, diagramKey: "armHeight", width: "half", visibleIf: withArms },
        { id: "cushions", kind: "number", label: "Cojines sueltos", unit: "un", min: 0, max: 12, step: 1, default: 3, width: "half", visibleIf: { field: "furniture", op: "in", value: ["sofa", "sillon", "sitial", "banqueta"] } },
      ],
    },
    {
      id: "fotos",
      title: "Fotografías",
      shortTitle: "Fotos",
      scope: "item",
      description: "Arrastra o selecciona imágenes. En el celular puedes usar la cámara. Nuestro equipo revisa las fotos manualmente.",
      fields: [
        { id: "photos", kind: "photos", label: "Fotografías del mueble", required: true, photoSlots: [
          { id: "frontal", label: "Frontal", required: true },
          { id: "lateral", label: "Lateral" },
          { id: "posterior", label: "Posterior" },
          { id: "deterioro", label: "Detalles del deterioro" },
          { id: "cojines", label: "Cojines" },
          { id: "estructura", label: "Estructura (si es visible)" },
        ] },
      ],
    },
    {
      id: "estado",
      title: "Estado actual",
      shortTitle: "Estado",
      scope: "item",
      fields: [
        { id: "condition", kind: "multi-choice", label: "¿Qué observas?", options: [
          { value: "desgaste", label: "Desgaste" },
          { value: "manchas", label: "Manchas" },
          { value: "roturas", label: "Roturas" },
          { value: "espuma", label: "Espuma deformada" },
          { value: "costuras", label: "Costuras dañadas" },
          { value: "estructura", label: "Problemas estructurales" },
          { value: "otros", label: "Otros" },
        ] },
        { id: "conditionNotes", kind: "textarea", label: "Cuéntanos más", default: "", placeholder: "Ej.: el resorte del cojín central está suelto", visibleIf: { field: "condition", op: "includes", value: "otros" } },
      ],
    },
    {
      id: "trabajo",
      title: "Trabajo solicitado",
      shortTitle: "Trabajo",
      scope: "item",
      fields: [
        { id: "works", kind: "multi-choice", label: "Trabajos", required: true, default: ["retapizado-completo"], options: [
          { value: "retapizado-completo", label: "Retapizado completo" },
          { value: "retapizado-parcial", label: "Retapizado parcial" },
          { value: "cambio-espuma", label: "Cambio de espuma" },
          { value: "cambio-relleno", label: "Cambio de relleno" },
          { value: "reparacion-estructural", label: "Reparación estructural" },
          { value: "restauracion-completa", label: "Restauración completa" },
          { value: "renovacion-cojines", label: "Renovación de cojines" },
        ] },
      ],
    },
    {
      id: "tela",
      title: "Selección de tela",
      shortTitle: "Tela",
      scope: "item",
      fields: [
        { id: "fabricMode", kind: "choice", label: "Tela", default: "elegir", options: [
          { value: "elegir", label: "Quiero elegir una tela" },
          { value: "asesoria", label: "Necesito asesoría" },
          { value: "propia", label: "Tengo mi propia tela" },
        ] },
        { id: "fabric", kind: "fabric", label: "Tela del catálogo", required: true, fabricApplication: "tapiceria", visibleIf: { field: "fabricMode", op: "eq", value: "elegir" } },
      ],
    },
    {
      id: "logistica",
      title: "Logística",
      shortTitle: "Logística",
      scope: "request",
      fields: [
        { id: "logistics", kind: "multi-choice", label: "¿Cómo coordinamos?", required: true, default: ["retiro-domicilio", "despacho-regreso"], options: LOGISTICS_OPTIONS.map((o) => ({ value: o.value, label: o.label, description: o.description })) },
      ],
    },
    { id: "datos", title: "Tus datos", shortTitle: "Datos", scope: "request", component: "contact", fields: [] },
    { id: "resumen", title: "Resumen", shortTitle: "Resumen", scope: "request", component: "summary", fields: [] },
  ],
  rules: [
    { id: "seat-vs-height", stepId: "medidas", when: { field: "furniture", op: "nin", value: ["respaldo-cama"] }, left: "seatHeight", op: "lt", right: "totalHeight", message: "La altura del asiento debe ser menor que la altura total.", severity: "error" },
  ],
  quoteTriggers: [
    { id: "always", when: { field: "furniture", op: "truthy" }, reason: "Los trabajos de tapicería se confirman tras la evaluación técnica." },
  ],
};
