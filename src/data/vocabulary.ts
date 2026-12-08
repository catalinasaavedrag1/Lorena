/**
 * Vocabulario controlado: etiquetas en español de los valores enumerados del dominio.
 * Única fuente para mostrar estados, tipos y propiedades en tienda, cuenta y administración.
 */
import type {
  AppointmentKind,
  AppointmentStatus,
  Availability,
  CommerceMode,
  CompanyIndustry,
  FabricUsage,
  OrderStatus,
  PatternKind,
  PriceMode,
  QuoteKind,
  QuoteStatus,
  RoomType,
  StaffRole,
  TextureKind,
  Transparency,
  WorkKind,
  WorkStageDef,
  DeliveryMethod,
  PaymentMethod,
} from "@/domain";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "accent" | "olive";

export const TEXTURE_LABELS: Record<TextureKind, string> = {
  lino: "Lino",
  algodon: "Algodón",
  percal: "Percal",
  saten: "Satén",
  terciopelo: "Terciopelo",
  boucle: "Bouclé",
  chenilla: "Chenilla",
  lona: "Lona / canvas",
  gasa: "Gasa",
  jacquard: "Jacquard",
  tweed: "Tweed",
  blackout: "Blackout",
  punto: "Punto elástico",
};

export const PATTERN_LABELS: Record<PatternKind, string> = {
  liso: "Liso",
  rayas: "Rayas",
  cuadros: "Cuadros",
  espiga: "Espiga",
  floral: "Floral",
  geometrico: "Geométrico",
  damasco: "Damasco",
  ikat: "Ikat",
};

export const TRANSPARENCY_LABELS: Record<Transparency, string> = {
  translucido: "Translúcido",
  semitransparente: "Semitransparente",
  opaco: "Opaco",
  blackout: "Blackout",
};

export const USAGE_LABELS: Record<FabricUsage, string> = {
  interior: "Interior",
  exterior: "Exterior",
  mixto: "Interior y exterior",
};

export const AVAILABILITY: Record<Availability, { label: string; tone: Tone }> = {
  in_stock: { label: "Disponible", tone: "success" },
  low_stock: { label: "Últimas unidades", tone: "warning" },
  made_to_order: { label: "Fabricación bajo pedido", tone: "info" },
  on_request: { label: "Sujeto a evaluación", tone: "neutral" },
  out_of_stock: { label: "Sin stock", tone: "danger" },
};

export const COMMERCE_MODE_LABELS: Record<CommerceMode, string> = {
  direct: "Compra directa",
  made_to_measure: "Confección a medida",
  service: "Servicio personalizado",
};

export const PRICE_MODE: Record<PriceMode, { label: string; short: string; description: string }> = {
  fixed: { label: "Precio fijo", short: "", description: "Precio final del producto." },
  calculated: {
    label: "Precio calculado",
    short: "Desde",
    description: "Se calcula según tus medidas y elecciones.",
  },
  reference: {
    label: "Precio referencial",
    short: "Referencial desde",
    description: "Estimación sujeta a revisión técnica antes de confirmar.",
  },
  quote: {
    label: "Cotización",
    short: "Cotizar",
    description: "Requiere evaluación y presupuesto personalizado.",
  },
};

export const QUOTE_STATUS: Record<QuoteStatus, { label: string; tone: Tone; client: string }> = {
  borrador: { label: "Borrador", tone: "neutral", client: "En revisión" },
  recibida: { label: "Solicitud recibida", tone: "info", client: "Solicitud recibida" },
  en_revision: { label: "En revisión", tone: "info", client: "En revisión" },
  info_pendiente: { label: "Información pendiente", tone: "warning", client: "Necesitamos información" },
  enviado: { label: "Presupuesto enviado", tone: "accent", client: "Presupuesto disponible" },
  modificacion: { label: "Modificación solicitada", tone: "warning", client: "Modificación solicitada" },
  aprobado: { label: "Aprobado", tone: "success", client: "Aprobado" },
  rechazado: { label: "Rechazado", tone: "danger", client: "Rechazado" },
  vencido: { label: "Vencido", tone: "neutral", client: "Vencido" },
  cancelado: { label: "Cancelado", tone: "neutral", client: "Cancelado" },
};

/** Etapas visibles en la línea de tiempo de una cotización (cliente). */
export const QUOTE_TIMELINE: QuoteStatus[] = ["recibida", "en_revision", "enviado", "aprobado"];

export const QUOTE_KIND_LABELS: Record<QuoteKind, string> = {
  tapiceria: "Tapicería",
  confeccion: "Confección a medida",
  instalacion: "Instalación",
  empresa: "Empresas",
  asesoria: "Asesoría",
};

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  pagado: { label: "Pagado", tone: "info" },
  en_preparacion: { label: "En preparación", tone: "info" },
  en_confeccion: { label: "En confección", tone: "accent" },
  despachado: { label: "Despachado", tone: "accent" },
  listo_retiro: { label: "Listo para retiro", tone: "success" },
  entregado: { label: "Entregado", tone: "success" },
  cancelado: { label: "Cancelado", tone: "danger" },
};

export const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
  despacho: "Despacho a domicilio",
  retiro: "Retiro en taller",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  credito: "Tarjeta de crédito (simulada)",
  debito: "Tarjeta de débito (simulada)",
  transferencia: "Transferencia bancaria (simulada)",
};

export const WORK_KIND_LABELS: Record<WorkKind, string> = {
  tapiceria: "Tapicería",
  confeccion: "Confección",
  instalacion: "Instalación",
};

/** Flujos de estados por tipo de proceso (independientes entre sí). */
export const DEFAULT_PIPELINES: Record<WorkKind, WorkStageDef[]> = {
  tapiceria: [
    { id: "solicitud", label: "Solicitud recibida", description: "Recibimos tu solicitud y antecedentes." },
    { id: "presupuesto", label: "Presupuesto enviado", description: "Te enviamos una propuesta de trabajo." },
    { id: "aprobado", label: "Presupuesto aprobado", description: "Aprobaste la alternativa elegida." },
    { id: "abono", label: "Abono registrado", description: "Registramos el abono del trabajo." },
    { id: "retiro", label: "Retiro programado", description: "Coordinamos el retiro de tu mueble." },
    { id: "recibido", label: "Mueble recibido", description: "Tu mueble llegó al taller." },
    { id: "evaluacion", label: "Evaluación", description: "Revisamos estructura, espumas y costuras." },
    { id: "tapiceria", label: "En tapicería", description: "Nuestro equipo está trabajando en tu mueble." },
    { id: "calidad", label: "Control de calidad", description: "Revisión final de terminaciones." },
    { id: "listo", label: "Listo para entrega", description: "Tu mueble está listo." },
    { id: "entregado", label: "Entregado", description: "Trabajo finalizado y entregado." },
  ],
  confeccion: [
    { id: "aprobado", label: "Presupuesto aprobado", description: "Confirmaste tu confección." },
    { id: "abono", label: "Abono registrado", description: "Registramos tu pago o abono." },
    { id: "materiales", label: "Materiales asignados", description: "Reservamos la tela y los insumos." },
    { id: "corte", label: "En corte", description: "Cortamos la tela según tus medidas." },
    { id: "confeccion", label: "En confección", description: "Estamos cosiendo tu pedido." },
    { id: "terminaciones", label: "En terminaciones", description: "Dobladillos, cabezales y detalles." },
    { id: "calidad", label: "Control de calidad", description: "Verificamos medidas y terminaciones." },
    { id: "listo", label: "Listo para despacho", description: "Tu pedido está listo para salir." },
    { id: "entregado", label: "Entregado", description: "Pedido entregado." },
  ],
  instalacion: [
    { id: "solicitada", label: "Visita solicitada", description: "Recibimos tu solicitud de visita." },
    { id: "agendada", label: "Visita agendada", description: "Coordinamos fecha y horario." },
    { id: "verificadas", label: "Medidas verificadas", description: "Validamos medidas en terreno." },
    { id: "programada", label: "Instalación programada", description: "Fecha de instalación confirmada." },
    { id: "realizada", label: "Instalación realizada", description: "Instalación finalizada." },
  ],
};

export const APPOINTMENT_KIND: Record<AppointmentKind, { label: string; tone: Tone }> = {
  visita_tecnica: { label: "Visita técnica", tone: "info" },
  toma_medidas: { label: "Toma de medidas", tone: "olive" },
  retiro: { label: "Retiro", tone: "warning" },
  entrega: { label: "Entrega", tone: "success" },
  instalacion: { label: "Instalación", tone: "accent" },
};

export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: string; tone: Tone }> = {
  solicitada: { label: "Solicitada", tone: "warning" },
  agendada: { label: "Agendada", tone: "info" },
  reprogramada: { label: "Reprogramada", tone: "accent" },
  realizada: { label: "Realizada", tone: "success" },
  cancelada: { label: "Cancelada", tone: "neutral" },
};

export const TIME_SLOTS = ["09:00 – 11:00", "11:00 – 13:00", "14:00 – 16:00", "16:00 – 18:00"] as const;

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  dormitorio: "Dormitorio",
  living: "Living",
  comedor: "Comedor",
  terraza: "Terraza",
  infantil: "Habitación infantil",
  comercial: "Espacios comerciales",
};

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Administración",
  ventas: "Ventas",
  cotizador: "Cotizador",
  produccion: "Producción",
  logistica: "Logística",
  atencion: "Atención al cliente",
};

export const INDUSTRY_LABELS: Record<CompanyIndustry, string> = {
  hotel: "Hotelería",
  restaurante: "Restaurantes",
  vina: "Viñas",
  eventos: "Centros de eventos",
  arquitectura: "Arquitectura",
  diseno: "Diseño de interiores",
  decoracion: "Decoración",
  inmobiliaria: "Inmobiliaria",
  otro: "Otro",
};

export const LOGISTICS_OPTIONS = [
  { value: "retiro-domicilio", label: "Retiro a domicilio", description: "Retiramos el mueble en tu dirección." },
  { value: "entrega-taller", label: "Entrega en taller", description: "Llevas el mueble a nuestro taller." },
  { value: "visita-tecnica", label: "Visita técnica", description: "Evaluamos en terreno antes de presupuestar." },
  { value: "despacho-regreso", label: "Despacho de regreso", description: "Te devolvemos el mueble terminado." },
] as const;

export const STYLE_OPTIONS = [
  "Natural",
  "Mediterráneo",
  "Campestre",
  "Clásico",
  "Contemporáneo",
  "Minimalista",
  "Nórdico",
  "Bohemio",
] as const;
