import type { Article, ContentState, FaqEntry, HelpPage } from "@/domain";
import { addDays } from "@/lib/dates";
import { colorHex } from "./attributes";
import { catId } from "./categories";
import { fabId } from "./fabrics";
import { prdId } from "./products";

function articles(anchor: string): Article[] {
  const at = (d: number) => addDays(anchor, d).toISOString();
  return [
    {
      id: "art_medir-ventanas", slug: "como-medir-ventanas-para-cortinas", kind: "guia", title: "Cómo medir tus ventanas para cortinas",
      excerpt: "Ancho del riel, altura al piso y el largo ideal según el estilo que buscas.", readingMinutes: 4, publishedAt: at(-60),
      cover: { render: "curtain", hex: colorHex("lino-natural") }, tags: ["guía de medición", "cortinas"], relatedProductIds: [prdId("Cortinas a medida"), prdId("Riel onda perfecta silencioso")], relatedFabricIds: [fabId("LIN-101"), fabId("LIN-103")], configuratorId: "cortinas", active: true,
      body: [
        { type: "p", text: "Antes de medir, define si instalarás el riel en el muro o en el cielo. Usa una huincha metálica y anota todas las medidas en centímetros." },
        { type: "diagram", diagram: "window", caption: "Puntos de medición de una ventana." },
        { type: "h", text: "1. Ancho" },
        { type: "list", items: ["Mide el ancho de la ventana de borde a borde.", "Agrega entre 15 y 20 cm por lado para el riel: así la cortina abierta no tapa el vidrio.", "Si ya tienes riel, mide su largo total sin terminales."] },
        { type: "h", text: "2. Altura" },
        { type: "list", items: ["Mide desde el riel hasta el piso en tres puntos; usa la menor medida.", "Para cortinas al alféizar, mide desde el riel hasta el borde inferior de la ventana."] },
        { type: "tip", text: "Si la diferencia entre las tres medidas de altura supera 1 cm, el piso no está nivelado: indícalo en observaciones o solicita una visita." },
        { type: "h", text: "3. Largo deseado" },
        { type: "p", text: "Hasta el piso, a 1 cm de separación, es la opción más limpia. Con caída de 5 a 10 cm sobre el piso logras un efecto más relajado, ideal para linos." },
      ],
    },
    {
      id: "art_medir-mantel", slug: "como-calcular-la-medida-de-tu-mantel", kind: "guia", title: "Cómo calcular la medida de tu mantel",
      excerpt: "La fórmula es simple: medida de la mesa más dos veces la caída.", readingMinutes: 3, publishedAt: at(-52),
      cover: { render: "tablecloth", hex: colorHex("crudo") }, tags: ["guía de medición", "mantelería"], relatedProductIds: [prdId("Manteles a medida")], relatedFabricIds: [fabId("MES-212"), fabId("LIN-101")], configuratorId: "manteles", active: true,
      body: [
        { type: "p", text: "Mide largo y ancho de la cubierta (o el diámetro si es redonda). Luego decide cuánto quieres que caiga el mantel por cada lado." },
        { type: "diagram", diagram: "table", caption: "Medidas de la mesa y caída." },
        { type: "list", items: ["Caída corta: 15 cm, práctica para el día a día.", "Caída estándar: 20 a 30 cm.", "Caída formal: 35 cm o más; hasta el piso para eventos."] },
        { type: "tip", text: "Ejemplo: mesa de 180 × 90 cm con caída de 25 cm → mantel terminado de 230 × 140 cm." },
        { type: "p", text: "Las medidas terminadas no incluyen márgenes de confección: esos los consideramos nosotros al calcular el consumo de tela." },
      ],
    },
    {
      id: "art_medir-colchon", slug: "como-medir-tu-colchon", kind: "guia", title: "Cómo medir tu colchón para sábanas a medida",
      excerpt: "Ancho, largo y, sobre todo, la altura real con pillow top.", readingMinutes: 3, publishedAt: at(-45),
      cover: { render: "folded-stack", hex: colorHex("blanco") }, tags: ["guía de medición", "dormitorio"], relatedProductIds: [prdId("Sábanas a medida")], relatedFabricIds: [fabId("ALG-201"), fabId("ALG-202")], configuratorId: "sabanas", active: true,
      body: [
        { type: "diagram", diagram: "mattress", caption: "Ancho, largo y altura del colchón." },
        { type: "list", items: ["Mide el colchón sin ropa de cama.", "Incluye el cubrecolchón o pillow top en la altura.", "Las medidas estándar varían entre fabricantes: confirma siempre las tuyas."] },
        { type: "tip", text: "Para colchones de más de 32 cm de alto recomendamos bolsillo profundo." },
      ],
    },
    {
      id: "art_medir-sofa", slug: "como-medir-tu-sofa-para-una-funda", kind: "guia", title: "Cómo medir tu sofá para una funda",
      excerpt: "Ancho, profundidad, brazos y cojines: lo que necesitamos para patronar.", readingMinutes: 5, publishedAt: at(-38),
      cover: { render: "sofa-cover", hex: colorHex("arena") }, tags: ["guía de medición", "living"], relatedProductIds: [prdId("Fundas de sofá a medida")], relatedFabricIds: [fabId("ANT-601"), fabId("PUN-218")], configuratorId: "fundas", active: true,
      body: [
        { type: "diagram", diagram: "furniture", caption: "Medidas principales de un sofá." },
        { type: "list", items: ["Ancho total, de brazo a brazo, en el punto más ancho.", "Altura total desde el piso hasta el borde del respaldo.", "Profundidad desde el frente del brazo hasta la parte posterior.", "Cojines: ancho, fondo y grosor de cada uno."] },
        { type: "tip", text: "Agrega fotografías frontal, lateral y posterior: nos ayudan a validar la forma antes de confeccionar." },
      ],
    },
    {
      id: "art_oliva-terracota", slug: "oliva-y-terracota-una-paleta-que-abriga", kind: "paleta", title: "Oliva y terracota: una paleta que abriga",
      excerpt: "Dos colores de tierra que funcionan sobre bases neutras.", readingMinutes: 3, publishedAt: at(-30),
      cover: { render: "room", hex: colorHex("terracota"), roomId: "room_living-calido" }, tags: ["color", "living"], relatedProductIds: [prdId("Cojín Terciopelo Milano"), prdId("Cojín Lino Lavado con relleno"), prdId("Manta de lana Patagonia")], relatedFabricIds: [fabId("TER-301"), fabId("ANT-601")], active: true,
      body: [
        { type: "palette", colors: [{ hex: colorHex("verde-oliva"), name: "Verde oliva" }, { hex: colorHex("terracota"), name: "Terracota" }, { hex: colorHex("crudo"), name: "Crudo" }, { hex: colorHex("carbon"), name: "Carbón" }] },
        { type: "p", text: "La terracota calienta y el oliva equilibra. Sobre un sofá beige, usa ambos en cojines y repite uno de ellos en una manta o cortina." },
        { type: "tip", text: "Regla práctica: 60 % neutro, 30 % color principal y 10 % acento." },
      ],
    },
    {
      id: "art_living-minimal", slug: "blancos-rotos-y-texturas", kind: "paleta", title: "Blancos rotos y texturas para un living minimal",
      excerpt: "Cuando la paleta es clara, la textura hace el trabajo.", readingMinutes: 3, publishedAt: at(-24),
      cover: { render: "room", hex: colorHex("marfil"), roomId: "room_living-minimal" }, tags: ["color", "minimalista"], relatedProductIds: [prdId("Cojín Bouclé Nube"), prdId("Visillo Voile Niebla")], relatedFabricIds: [fabId("BOU-401"), fabId("LIN-103")], active: true,
      body: [
        { type: "palette", colors: [{ hex: colorHex("marfil"), name: "Marfil" }, { hex: colorHex("gris-perla"), name: "Gris perla" }, { hex: colorHex("arena"), name: "Arena" }, { hex: colorHex("carbon"), name: "Carbón" }] },
        { type: "p", text: "Bouclé, gasa de lino y chenilla en tonos cercanos crean profundidad sin agregar color. Un acento carbón ordena el conjunto." },
      ],
    },
    {
      id: "art_lino", slug: "lino-guia-para-elegirlo-y-cuidarlo", kind: "articulo", title: "Lino: guía para elegirlo y cuidarlo",
      excerpt: "Gramajes, lavados y por qué se arruga (y por qué eso está bien).", readingMinutes: 5, publishedAt: at(-20),
      cover: { render: "fabric-bolt", hex: colorHex("lino-natural") }, tags: ["telas", "cuidados"], relatedProductIds: [prdId("Juego de sábanas Lino Lavado"), prdId("Mantel Lino Lavado Toscana")], relatedFabricIds: [fabId("LIN-101"), fabId("LIN-102"), fabId("LIN-106")], active: true,
      body: [
        { type: "p", text: "El lino es una fibra natural con gran caída y textura irregular. Los linos lavados ya pasaron por un proceso que los suaviza y reduce el encogimiento." },
        { type: "list", items: ["Livianos (100–150 g/m²): visillos y cortinas que filtran luz.", "Medios (180–250 g/m²): sábanas, manteles y cojines.", "Pesados (260 g/m² o más): fundas y tapicería de uso moderado."] },
        { type: "tip", text: "Lava a 30 °C y seca a la sombra. Plancha húmedo si prefieres un acabado más liso." },
      ],
    },
    {
      id: "art_mascotas", slug: "telas-para-hogares-con-mascotas", kind: "articulo", title: "Telas para hogares con mascotas",
      excerpt: "Tramas cerradas, alta resistencia y fundas lavables.", readingMinutes: 4, publishedAt: at(-14),
      cover: { render: "sofa", hex: colorHex("taupe") }, tags: ["telas", "tapicería"], relatedProductIds: [prdId("Protector de sofá Pet Tech"), prdId("Fundas de sofá a medida")], relatedFabricIds: [fabId("ANT-602"), fabId("ANT-601"), fabId("TER-302")], active: true,
      body: [
        { type: "p", text: "Busca tramas muy cerradas, donde las uñas no se enganchen, y una resistencia a la abrasión alta (ciclos Martindale)." },
        { type: "list", items: ["Evita bouclé y tejidos de rizo abierto.", "Prefiere colores medios: disimulan pelos claros y oscuros.", "Considera fundas removibles para lavar con frecuencia."] },
        { type: "tip", text: "Los valores técnicos de esta plataforma son demostrativos: valida siempre las fichas técnicas del proveedor real." },
      ],
    },
    {
      id: "art_retapizar", slug: "cuando-retapizar-y-cuando-enfundar", kind: "articulo", title: "Cuándo retapizar y cuándo enfundar",
      excerpt: "Estructura, espumas y presupuesto: cómo decidir.", readingMinutes: 4, publishedAt: at(-8),
      cover: { render: "wingchair", hex: colorHex("verde-oliva") }, tags: ["tapicería"], relatedProductIds: [prdId("Retapizado de sofá 3 cuerpos"), prdId("Fundas de sofá a medida")], relatedFabricIds: [fabId("TER-301"), fabId("CHE-501")], configuratorId: "tapiceria", active: true,
      body: [
        { type: "p", text: "Si la estructura está firme y las espumas conservan su forma, una funda a medida renueva el mueble en menos tiempo. Si hay resortes sueltos o espumas hundidas, conviene retapizar." },
        { type: "list", items: ["Funda: más rápida, removible y lavable.", "Retapizado: recupera la estructura y el confort.", "Restauración: para muebles de valor o diseño especial."] },
      ],
    },
  ];
}

const FAQ: Omit<FaqEntry, "id" | "order">[] = [
  { topic: "Compras", question: "¿Los precios incluyen IVA?", answer: "Sí. Todos los precios publicados incluyen IVA. En presupuestos verás el detalle neto, IVA y total." },
  { topic: "Compras", question: "¿Puedo comprar como invitado?", answer: "Sí. También puedes ingresar con la cuenta demostrativa para ver tu historial de pedidos y cotizaciones." },
  { topic: "Despachos", question: "¿Cuánto demora el despacho?", answer: "Los productos en stock se despachan en 2 a 4 días hábiles en la Región Metropolitana. Las confecciones a medida suman su plazo de fabricación." },
  { topic: "Despachos", question: "¿Puedo retirar en el taller?", answer: "Sí, el retiro en taller no tiene costo. Te avisaremos cuando tu pedido esté listo." },
  { topic: "Confección a medida", question: "¿Qué pasa si me equivoco en una medida?", answer: "Por eso validamos medidas fuera de rango y te sugerimos solicitar una visita si tienes dudas. Las confecciones a medida no tienen cambio por error de medición del cliente." },
  { topic: "Confección a medida", question: "¿El precio del configurador es definitivo?", answer: "Cuando el configurador muestra «Precio calculado», puedes comprar directamente. Si muestra «Precio referencial», la confección requiere revisión técnica y te enviaremos un presupuesto." },
  { topic: "Confección a medida", question: "¿Puedo guardar mi configuración y terminarla después?", answer: "Sí. Puedes guardarla y retomarla desde Mi cuenta → Mis confecciones." },
  { topic: "Tapicería", question: "¿Cómo se calcula un retapizado?", answer: "Depende del mueble, la tela, el estado de espumas y estructura. Con tus fotos y medidas preparamos un presupuesto con alternativas." },
  { topic: "Tapicería", question: "¿Cuánto es el abono?", answer: "Al aprobar un presupuesto se paga un abono (50 % en esta demostración) y el saldo al momento de la entrega." },
  { topic: "Tapicería", question: "¿Retiran el mueble?", answer: "Sí, puedes elegir retiro a domicilio, entrega en taller o una visita técnica previa." },
  { topic: "Muestras", question: "¿Cuántas muestras puedo pedir?", answer: "Hasta 10 por solicitud. Las primeras 3 no tienen costo en esta demostración." },
  { topic: "Muestras", question: "¿Las muestras representan el color exacto?", answer: "Las muestras físicas son la mejor referencia. En pantalla los colores pueden variar." },
  { topic: "Cambios", question: "¿Puedo cambiar un producto estándar?", answer: "Las condiciones de cambio de esta tienda demostrativa se describen en Cambios y devoluciones." },
  { topic: "Empresas", question: "¿Trabajan con empresas?", answer: "Sí. En el portal Empresas puedes registrar tu empresa y solicitar cotizaciones por volumen." },
];

const DEMO = "Contenido demostrativo. Define aquí las condiciones reales de tu negocio.";

const HELP: HelpPage[] = [
  { id: "hlp_contacto", slug: "contacto", title: "Contacto", summary: "Escríbenos o visita el taller.", sections: [{ title: "Canales", body: "Puedes escribirnos por correo, WhatsApp o el formulario de esta página. Responderemos en horario hábil." }, { title: "Taller", body: "Atención con cita previa para ver telas y muestras." }] },
  { id: "hlp_despachos", slug: "despachos", title: "Despachos", summary: "Cobertura, costos y plazos referenciales.", sections: [{ title: "Cobertura", body: "Despachamos a todo Chile. El costo y el plazo dependen de la zona y se calculan en el checkout." }, { title: "Confecciones", body: "Los productos a medida se despachan una vez terminada su confección." }, { title: "Aviso", body: DEMO }] },
  { id: "hlp_politicas", slug: "politicas-comerciales", title: "Políticas comerciales", summary: "Condiciones de compra de la tienda.", sections: [{ title: "Precios", body: "Los precios incluyen IVA y están expresados en pesos chilenos." }, { title: "Trabajos personalizados", body: "Los trabajos personalizados requieren un abono al aprobar el presupuesto. Las estimaciones referenciales no constituyen precio final." }, { title: "Aviso", body: DEMO }] },
  { id: "hlp_garantias", slug: "garantias", title: "Garantías", summary: "Marco general de garantía.", sections: [{ title: "Garantía legal", body: "La garantía legal de los productos se rige por la Ley N° 19.496 sobre Protección de los Derechos de los Consumidores." }, { title: "Garantía del taller", body: "Las condiciones de garantía adicional deben ser definidas por la empresa. Esta plataforma no establece garantías propias." }] },
  { id: "hlp_cambios", slug: "cambios-y-devoluciones", title: "Cambios y devoluciones", summary: "Cómo solicitar un cambio.", sections: [{ title: "Productos estándar", body: "Solicita el cambio desde Mi cuenta → Mis compras. Los productos deben estar sin uso y con su empaque." }, { title: "Productos a medida", body: "Las confecciones a medida se fabrican especialmente para ti; su cambio se evalúa caso a caso." }, { title: "Aviso", body: DEMO }] },
  { id: "hlp_cuidados", slug: "cuidados", title: "Cuidados de productos", summary: "Cómo lavar y mantener tus textiles.", sections: [{ title: "Lino", body: "Lavar a 30 °C en ciclo delicado. Secar a la sombra." }, { title: "Algodón", body: "Lavar a 40 °C. No usar cloro." }, { title: "Tapicería", body: "Aspirar regularmente y limpiar manchas con paño húmedo, sin frotar." }, { title: "Exterior", body: "Limpiar con agua tibia y jabón neutro; guardar seco en invierno." }] },
];

export function buildContent(anchor: string): ContentState {
  return {
    blocks: [
      { id: "blk_hero", key: "home.hero", type: "hero", eyebrow: "Colección otoño–invierno", title: "Textiles que visten la casa, hechos a tu medida", body: "Lino, algodón y terciopelo confeccionados en taller. Elige, combina y diseña cada pieza para tus espacios.", ctaLabel: "Explorar colección", ctaHref: "/colecciones", cta2Label: "Diseñar a medida", cta2Href: "/a-medida", roomId: "room_living-calido", active: true, order: 0 },
      { id: "blk_custom", key: "home.custom", type: "section", eyebrow: "Confección a medida", title: "Tus medidas, nuestras manos", body: "Configura cortinas, manteles, sábanas, fundas y cojines con precio estimado al instante.", ctaLabel: "Ver todos los configuradores", ctaHref: "/a-medida", active: true, order: 1 },
      { id: "blk_upholstery", key: "home.upholstery", type: "section", eyebrow: "Tapicería", title: "Renueva tus muebles", body: "Retapizado, cambio de espumas y restauración. Envíanos fotos y medidas: te respondemos con alternativas de tela y presupuesto.", ctaLabel: "Cotizar tapicería", ctaHref: "/tapiceria/cotizar", cta2Label: "Ver el proceso", cta2Href: "/tapiceria", active: true, order: 2 },
      { id: "blk_samples", key: "home.banner", type: "banner", eyebrow: "Muestras de telas", title: "Toca la tela antes de decidir", body: "Pide hasta 10 muestras; las primeras 3 no tienen costo.", ctaLabel: "Pedir muestras", ctaHref: "/telas/muestras", active: true, order: 3 },
      { id: "blk_b2b", key: "home.b2b", type: "banner", eyebrow: "Empresas y profesionales", title: "Proyectos para hoteles, restaurantes y estudios", body: "Mantelería corporativa, cortinas por volumen y renovación de mobiliario.", ctaLabel: "Conocer el portal", ctaHref: "/empresas", active: true, order: 4 },
    ],
    navigation: [
      { id: "nav_dormitorio", label: "Dormitorio", kind: "category", categoryId: catId("dormitorio"), order: 0, visible: true },
      { id: "nav_manteleria", label: "Mantelería", kind: "category", categoryId: catId("manteleria"), order: 1, visible: true },
      { id: "nav_cortinas", label: "Cortinas", kind: "category", categoryId: catId("cortinas"), order: 2, visible: true },
      { id: "nav_living", label: "Living", kind: "category", categoryId: catId("living"), order: 3, visible: true },
      { id: "nav_tapiceria", label: "Tapicería", kind: "category", categoryId: catId("tapiceria"), order: 4, visible: true },
      { id: "nav_telas", label: "Telas", kind: "category", categoryId: catId("telas"), order: 5, visible: true },
      { id: "nav_medida", label: "A medida", kind: "configurators", href: "/a-medida", order: 6, visible: true },
      { id: "nav_inspiracion", label: "Inspiración", kind: "inspiration", href: "/inspiracion", order: 7, visible: true },
    ],
    articles: articles(anchor),
    faqs: FAQ.map((f, i) => ({ ...f, id: `faq_${i}`, order: i })),
    helpPages: HELP,
    gallery: [
      { id: "gal_sitial", title: "Sitial de orejas", furniture: "wingchair", description: "Retapizado en terciopelo oliva con espuma nueva en asiento.", beforeHex: "#8C5A5A", afterHex: colorHex("verde-oliva"), fabricId: fabId("TER-301"), durationDays: 14, active: true },
      { id: "gal_sofa", title: "Sofá tres cuerpos", furniture: "sofa", description: "Chenilla terracota de fácil limpieza y cojines renovados.", beforeHex: "#A39A8C", afterHex: colorHex("terracota"), fabricId: fabId("CHE-501"), durationDays: 20, active: true },
      { id: "gal_sillon", title: "Sillón de lectura", furniture: "armchair", description: "Bouclé marfil sobre estructura reparada.", beforeHex: "#6A6152", afterHex: colorHex("marfil"), fabricId: fabId("BOU-401"), durationDays: 12, active: true },
      { id: "gal_silla", title: "Sillas de comedor", furniture: "chair", description: "Seis sillas tapizadas en lino espiga.", beforeHex: "#7A6F7F", afterHex: colorHex("crudo"), fabricId: fabId("LIN-104"), durationDays: 9, active: true },
    ],
  };
}
