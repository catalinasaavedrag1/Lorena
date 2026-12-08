import type {
  CommerceMode,
  ConfiguratorId,
  Fabric,
  FabricApplicationId,
  PatternKind,
  PriceMode,
  Product,
  ProductBadge,
  ProductType,
  ProductVariant,
  RoomType,
  TextureKind,
} from "@/domain";
import { seeded } from "@/lib/color";
import { slugify } from "@/lib/text";
import { colorId, makeId, sizeId, styleId } from "./attributes";
import { catId } from "./categories";
import { fabId } from "./fabrics";

type PDef = {
  name: string;
  cat: string;
  extra?: string[];
  type: string;
  fabric?: string;
  colors?: string[];
  sizes?: string[];
  price: number;
  coll: string[];
  rooms: RoomType[];
  badges?: ProductBadge[];
  lead?: [number, number];
  mode?: PriceMode;
  commerce?: CommerceMode;
  short: string;
  make?: string[];
  style?: string[];
  material?: string;
  composition?: string;
  texture?: TextureKind;
  pattern?: PatternKind;
  features?: string[];
  service?: { furniture: string; work: string };
  configurator?: ConfiguratorId;
  madeToOrder?: boolean;
};

const BED = ["plaza", "plaza-y-media", "dos-plazas", "queen", "king", "super-king"];
const BED4 = ["plaza-y-media", "dos-plazas", "queen", "king"];

const SIZE_FACTOR: Record<string, number> = {
  plaza: 1, "plaza-y-media": 1.12, "dos-plazas": 1.3, queen: 1.4, king: 1.55, "super-king": 1.7,
  "funda-50x70": 1, "funda-50x90": 1.15, "funda-65x65": 1.1,
  "manta-130x170": 1, "manta-150x200": 1.25,
  "mantel-140x140": 0.85, "mantel-150x200": 1, "mantel-150x250": 1.18, "mantel-160x300": 1.38,
  "mantel-r180": 1, "mantel-r240": 1.35, "mantel-ov160x240": 1, "mantel-300x300": 1,
  "camino-40x150": 1, "camino-40x220": 1.3,
  "cojin-45": 1, "cojin-50": 1.12, "cojin-60": 1.3, "cojin-30x50": 1, "cojin-40x60": 1.15,
  "cortina-140x160": 0.85, "cortina-140x220": 1, "cortina-140x250": 1.1, "cortina-280x250": 1.8,
  "barra-160": 1, "barra-200": 1.15, "barra-240": 1.3, "barra-300": 1.5,
  "sofa-2c": 1, "sofa-3c": 1.2, "sillon-1c": 0.7, "silla-std": 1, unica: 1,
};

const roundPrice = (n: number) => Math.max(990, Math.round(n / 1000) * 1000 - 10);

const defs: PDef[] = [
  // ——— Dormitorio
  { name: "Juego de sábanas Percal 300 hilos", cat: "sabanas", type: "juego-sabanas", fabric: "ALG-201", sizes: BED, price: 39990, coll: ["natural"], rooms: ["dormitorio"], badges: ["mas-vendido"], short: "Sábana ajustable, sábana superior y fundas de almohada en percal fresco y mate.", make: ["dobladillo-doble"], style: ["nordico", "tradicional"] },
  { name: "Juego de sábanas Satén 400 hilos", cat: "sabanas", type: "juego-sabanas", fabric: "ALG-202", sizes: BED4, price: 59990, coll: ["clasica"], rooms: ["dormitorio"], badges: ["destacado"], short: "Satén de brillo sutil con terminación de vainilla.", make: ["vainilla"], style: ["tradicional", "romantico"] },
  { name: "Juego de sábanas Lino Lavado", cat: "sabanas", type: "juego-sabanas", fabric: "LIN-101", colors: ["crudo", "arena", "blanco", "salvia", "terracota"], sizes: BED4, price: 129990, coll: ["mediterranea", "natural"], rooms: ["dormitorio"], badges: ["nuevo"], short: "Lino lavado con arrugas naturales que regula la temperatura durante todo el año.", make: ["dobladillo-doble"], style: ["rustico", "costero"] },
  { name: "Juego de sábanas Algodón Lavado Nube", cat: "sabanas", type: "juego-sabanas", fabric: "ALG-203", sizes: BED4, price: 49990, coll: ["minimalista"], rooms: ["dormitorio", "infantil"], short: "Algodón prelavado de tacto muy suave y caída relajada.", make: ["dobladillo-doble"], style: ["nordico"] },
  { name: "Juego de sábanas Franela Invierno", cat: "sabanas", type: "juego-sabanas", fabric: "ALG-209", sizes: ["plaza", "plaza-y-media", "dos-plazas", "king"], price: 44990, coll: ["estacional"], rooms: ["dormitorio", "infantil"], badges: ["temporada"], short: "Franela perchada y cálida para las noches de invierno.", make: ["dobladillo-doble"], style: ["rustico", "nordico"] },
  { name: "Sábanas a medida", cat: "sabanas", extra: ["sabanas-ajustables", "sabanas-superiores"], type: "sabana-medida", price: 34990, coll: ["natural", "clasica"], rooms: ["dormitorio"], badges: ["destacado"], mode: "calculated", commerce: "made_to_measure", configurator: "sabanas", short: "Para colchones especiales, camas antiguas o medidas fuera de estándar.", lead: [7, 12], make: ["dobladillo-doble", "vainilla", "vivo"] },
  { name: "Set dormitorio completo Toscana", cat: "juegos-de-cama", type: "set-cama", fabric: "LIN-101", colors: ["crudo", "arena", "salvia", "terracota"], sizes: BED4, price: 249990, coll: ["mediterranea"], rooms: ["dormitorio"], badges: ["destacado"], short: "Sábanas, funda de plumón y cuatro fundas de almohada coordinadas en lino lavado.", make: ["dobladillo-doble"], style: ["costero", "rustico"] },
  { name: "Set hotelero Satén blanco", cat: "juegos-de-cama", type: "set-cama", fabric: "SAT-215", sizes: BED4, price: 159990, coll: ["clasica"], rooms: ["dormitorio", "comercial"], short: "El dormitorio de hotel en casa: satén blanco con línea de vainilla.", make: ["vainilla"], style: ["tradicional"] },
  { name: "Set Algodón Lavado Nube completo", cat: "juegos-de-cama", type: "set-cama", fabric: "ALG-203", sizes: BED4, price: 119990, coll: ["minimalista"], rooms: ["dormitorio"], badges: ["nuevo"], short: "Capas suaves y livianas en una paleta de tonos empolvados.", style: ["nordico"] },
  { name: "Sábana ajustable Percal 300", cat: "sabanas-ajustables", type: "sabana-ajustable", fabric: "ALG-201", sizes: BED, price: 19990, coll: ["natural"], rooms: ["dormitorio"], badges: ["mas-vendido"], short: "Elástico perimetral para colchones de hasta 30 cm de alto.", make: ["ajuste-elastico"] },
  { name: "Sábana ajustable extra profunda", cat: "sabanas-ajustables", type: "sabana-ajustable", fabric: "ALG-202", sizes: BED4, price: 27990, coll: ["clasica"], rooms: ["dormitorio"], short: "Para colchones con pillow top de hasta 40 cm.", make: ["ajuste-elastico"] },
  { name: "Sábana superior Percal con vainilla", cat: "sabanas-superiores", type: "sabana-superior", fabric: "ALG-201", sizes: BED, price: 22990, coll: ["clasica"], rooms: ["dormitorio"], short: "Doblez superior con vainilla calada a mano.", make: ["vainilla"] },
  { name: "Sábana superior Lino Lavado", cat: "sabanas-superiores", type: "sabana-superior", fabric: "LIN-101", colors: ["crudo", "blanco", "salvia"], sizes: BED4, price: 54990, coll: ["mediterranea"], rooms: ["dormitorio"], short: "Lino lavado de gran caída con dobladillo ancho.", make: ["dobladillo-doble"] },
  { name: "Par de fundas Percal 300", cat: "fundas-de-almohada", type: "funda-almohada", fabric: "ALG-201", sizes: ["funda-50x70", "funda-50x90"], price: 12990, coll: ["natural"], rooms: ["dormitorio"], badges: ["mas-vendido"], short: "Par de fundas con solapa interior.", make: ["dobladillo-doble"] },
  { name: "Par de fundas Lino Lavado", cat: "fundas-de-almohada", type: "funda-almohada", fabric: "LIN-101", sizes: ["funda-50x70", "funda-50x90"], price: 29990, coll: ["mediterranea"], rooms: ["dormitorio"], short: "Lino lavado con cierre de solapa.", make: ["dobladillo-doble"] },
  { name: "Funda europea Lino con vivo", cat: "fundas-de-almohada", type: "funda-almohada", fabric: "LIN-102", sizes: ["funda-65x65"], price: 24990, coll: ["natural"], rooms: ["dormitorio"], short: "Funda cuadrada con vivo perimetral en contraste.", make: ["vivo"] },
  { name: "Cubrecama acolchado Rombo", cat: "cubrecamas", type: "cubrecama", fabric: "ALG-203", sizes: BED4, price: 89990, coll: ["minimalista"], rooms: ["dormitorio"], short: "Acolchado liviano con pespunte en rombo.", make: ["acolchado"], style: ["nordico"] },
  { name: "Cubrecama Lino Matelassé", cat: "cubrecamas", type: "cubrecama", fabric: "LIN-102", sizes: BED4, price: 139990, coll: ["natural"], rooms: ["dormitorio"], badges: ["destacado"], short: "Relieve matelassé sobre lino natural.", make: ["acolchado"], style: ["rustico"] },
  { name: "Quilt algodón costura simple", cat: "quilts", type: "quilt", fabric: "ALG-203", sizes: BED4, price: 79990, coll: ["minimalista"], rooms: ["dormitorio", "infantil"], short: "Quilt reversible con costura recta y relleno ligero.", make: ["acolchado"] },
  { name: "Quilt reversible Campo", cat: "quilts", type: "quilt", fabric: "ALG-205", sizes: BED4, price: 94990, coll: ["campestre"], rooms: ["dormitorio"], badges: ["nuevo"], short: "Una cara cuadrillé y otra lisa, para cambiar de ánimo.", make: ["acolchado"], style: ["rustico"] },
  { name: "Plumón fibra siliconada templado", cat: "plumones", type: "plumon", sizes: BED, price: 49990, coll: ["natural"], rooms: ["dormitorio"], short: "Relleno de fibra siliconada para entretiempo.", material: "poliester", composition: "Funda 100 % algodón; relleno 100 % fibra de poliéster siliconada", texture: "percal", colors: ["blanco"] },
  { name: "Plumón invierno extra abrigo", cat: "plumones", type: "plumon", sizes: BED, price: 69990, coll: ["estacional"], rooms: ["dormitorio"], badges: ["temporada"], short: "Mayor gramaje de relleno para los meses fríos.", material: "poliester", composition: "Funda 100 % algodón; relleno 100 % fibra de poliéster", texture: "percal", colors: ["blanco"] },
  { name: "Funda de plumón Percal 300", cat: "fundas-de-plumon", type: "funda-plumon", fabric: "ALG-201", sizes: BED, price: 44990, coll: ["natural"], rooms: ["dormitorio"], short: "Cierre de botones ocultos y lazos interiores.", make: ["dobladillo-doble"] },
  { name: "Funda de plumón Lino Lavado", cat: "fundas-de-plumon", type: "funda-plumon", fabric: "LIN-101", sizes: BED4, price: 119990, coll: ["mediterranea"], rooms: ["dormitorio"], badges: ["mas-vendido"], short: "Lino lavado con botones de madera.", make: ["dobladillo-doble"] },
  { name: "Funda de plumón Cuadrillé Campo", cat: "fundas-de-plumon", type: "funda-plumon", fabric: "ALG-205", sizes: BED4, price: 64990, coll: ["campestre"], rooms: ["dormitorio", "infantil"], short: "Cuadrillé teñido en hilo, alegre y atemporal.", style: ["rustico"] },
  { name: "Manta de lana Patagonia", cat: "mantas-de-cama", type: "manta", fabric: "LAN-901", sizes: ["manta-130x170", "manta-150x200"], price: 69990, coll: ["estacional", "natural"], rooms: ["dormitorio", "living"], badges: ["temporada"], short: "Manta jaspeada con flecos cortos.", make: ["flecos"], style: ["rustico", "nordico"] },
  { name: "Manta waffle de algodón", cat: "mantas-de-cama", type: "manta", fabric: "PAN-213", sizes: ["manta-130x170", "manta-150x200"], price: 39990, coll: ["minimalista"], rooms: ["dormitorio"], short: "Tejido nido de abeja liviano y suave.", style: ["nordico"] },
  { name: "Piecera Terciopelo Milano", cat: "pieceras", type: "piecera", fabric: "TER-301", sizes: ["dos-plazas", "king"], price: 34990, coll: ["clasica"], rooms: ["dormitorio"], badges: ["destacado"], short: "Camino de cama de terciopelo con borde envivado.", make: ["vivo"], style: ["romantico"] },
  { name: "Piecera Lino Espiga", cat: "pieceras", type: "piecera", fabric: "LIN-104", sizes: ["dos-plazas", "king"], price: 32990, coll: ["campestre"], rooms: ["dormitorio"], short: "Textura espiga con flecos en los extremos.", make: ["flecos"] },
  { name: "Respaldo tapizado a medida", cat: "respaldos-de-cama", extra: ["tapizado-de-respaldos"], type: "respaldo-medida", price: 189990, coll: ["clasica", "contemporanea"], rooms: ["dormitorio"], mode: "reference", commerce: "made_to_measure", configurator: "tapiceria", short: "Diseñamos tu respaldo según el ancho de la cama, la altura y la tela que elijas.", lead: [15, 25], service: { furniture: "respaldo-cama", work: "retapizado-completo" } },
  { name: "Respaldo capitoné Terciopelo", cat: "respaldos-de-cama", type: "respaldo", fabric: "TER-301", colors: ["verde-oliva", "terracota", "azul-petroleo", "rosa-empolvado", "carbon"], sizes: ["plaza-y-media", "dos-plazas", "king"], price: 229990, coll: ["clasica"], rooms: ["dormitorio"], lead: [12, 18], madeToOrder: true, short: "Capitoné de botones forrados sobre terciopelo de algodón.", style: ["romantico", "tradicional"] },
  // ——— Mantelería
  { name: "Mantel Lino Lavado Toscana", cat: "manteles-rectangulares", extra: ["manteles-estandar"], type: "mantel", fabric: "LIN-101", colors: ["crudo", "blanco", "salvia", "terracota", "carbon"], sizes: ["mantel-150x200", "mantel-150x250", "mantel-160x300"], price: 54990, coll: ["mediterranea"], rooms: ["comedor"], badges: ["mas-vendido"], short: "Mantel de lino lavado con dobladillo ancho e inglete en las esquinas.", make: ["dobladillo-doble"], style: ["costero", "rustico"] },
  { name: "Mantel Raya Costera", cat: "manteles-rectangulares", extra: ["manteles-estandar"], type: "mantel", fabric: "LIN-105", sizes: ["mantel-150x200", "mantel-150x250"], price: 44990, coll: ["mediterranea"], rooms: ["comedor", "terraza"], badges: ["nuevo"], short: "Raya marinera para almuerzos largos de verano.", make: ["dobladillo-doble"], style: ["costero"] },
  { name: "Mantel Cuadrillé Campo", cat: "manteles-rectangulares", extra: ["manteles-estandar"], type: "mantel", fabric: "ALG-205", sizes: ["mantel-150x200", "mantel-150x250"], price: 32990, coll: ["campestre"], rooms: ["comedor"], short: "El cuadrillé de siempre, en algodón teñido en hilo.", make: ["dobladillo-doble"], style: ["rustico"] },
  { name: "Mantel Damasco Real", cat: "manteles-rectangulares", extra: ["manteles-estandar"], type: "mantel", fabric: "ALG-208", sizes: ["mantel-150x250", "mantel-160x300"], price: 69990, coll: ["clasica"], rooms: ["comedor"], badges: ["destacado"], short: "Jacquard de damasco para celebraciones.", make: ["dobladillo-doble"], style: ["tradicional"] },
  { name: "Mantel Mesa Diaria antimanchas", cat: "manteles-rectangulares", extra: ["manteles-estandar"], type: "mantel", fabric: "MES-212", sizes: ["mantel-150x200", "mantel-150x250", "mantel-160x300"], price: 39990, coll: ["natural"], rooms: ["comedor"], badges: ["mas-vendido"], short: "Acabado que facilita retirar derrames del día a día.", make: ["dobladillo-doble"] },
  { name: "Mantel cuadrado Lino", cat: "manteles-cuadrados", extra: ["manteles-estandar"], type: "mantel", fabric: "LIN-101", colors: ["crudo", "salvia", "terracota"], sizes: ["mantel-140x140"], price: 46990, coll: ["mediterranea"], rooms: ["comedor", "terraza"], short: "Para mesas cuadradas de cuatro puestos.", make: ["dobladillo-doble"] },
  { name: "Mantel cuadrado Ikat Andino", cat: "manteles-cuadrados", type: "mantel", fabric: "IKA-211", sizes: ["mantel-140x140"], price: 36990, coll: ["mediterranea"], rooms: ["comedor"], short: "Ikat de contornos difusos para una mesa con carácter.", make: ["dobladillo-doble"], style: ["bohemio"] },
  { name: "Mantel redondo Lino", cat: "manteles-redondos", extra: ["manteles-estandar"], type: "mantel-redondo", fabric: "LIN-101", colors: ["crudo", "blanco", "salvia"], sizes: ["mantel-r180", "mantel-r240"], price: 52990, coll: ["mediterranea"], rooms: ["comedor"], short: "Corte circular con dobladillo fino y caída pareja.", make: ["dobladillo-doble"] },
  { name: "Mantel redondo Damasco", cat: "manteles-redondos", type: "mantel-redondo", fabric: "ALG-208", sizes: ["mantel-r180", "mantel-r240"], price: 64990, coll: ["clasica"], rooms: ["comedor", "comercial"], short: "Damasco tejido para mesas redondas.", make: ["dobladillo-doble"] },
  { name: "Mantel ovalado Lino Lavado", cat: "manteles-ovalados", extra: ["manteles-estandar"], type: "mantel", fabric: "LIN-101", colors: ["crudo", "blanco"], sizes: ["mantel-ov160x240"], price: 64990, coll: ["mediterranea"], rooms: ["comedor"], short: "Para mesas ovaladas de seis a ocho puestos.", make: ["dobladillo-doble"] },
  { name: "Manteles a medida", cat: "manteles-a-medida", type: "mantel-medida", price: 29990, coll: ["natural", "clasica"], rooms: ["comedor", "comercial"], mode: "calculated", commerce: "made_to_measure", configurator: "manteles", badges: ["destacado"], short: "Rectangulares, cuadrados, redondos u ovalados, con la caída exacta que quieres.", lead: [6, 10], make: ["dobladillo-doble", "flecos", "vivo"] },
  { name: "Set 4 individuales Lino", cat: "individuales", type: "individual", fabric: "LIN-101", colors: ["crudo", "salvia", "terracota", "carbon"], sizes: ["individual-35x50"], price: 24990, coll: ["mediterranea"], rooms: ["comedor"], short: "Individuales de doble capa con pespunte.", make: ["dobladillo-doble"] },
  { name: "Set 4 individuales Canvas Taller", cat: "individuales", type: "individual", fabric: "ALG-204", sizes: ["individual-35x50"], price: 19990, coll: ["contemporanea"], rooms: ["comedor"], badges: ["nuevo"], short: "Lona firme, fácil de lavar.", make: ["dobladillo-doble"] },
  { name: "Set 4 individuales Ikat", cat: "individuales", type: "individual", fabric: "IKA-211", sizes: ["individual-35x50"], price: 21990, coll: ["mediterranea"], rooms: ["comedor"], short: "Ikat de algodón con ribete.", make: ["vivo"], style: ["bohemio"] },
  { name: "Camino de mesa Lino con flecos", cat: "caminos-de-mesa", type: "camino", fabric: "LIN-104", sizes: ["camino-40x150", "camino-40x220"], price: 22990, coll: ["campestre"], rooms: ["comedor"], badges: ["mas-vendido"], short: "Espiga de lino con flecos anudados.", make: ["flecos"], style: ["rustico"] },
  { name: "Camino de mesa Terciopelo Milano", cat: "caminos-de-mesa", type: "camino", fabric: "TER-301", sizes: ["camino-40x150", "camino-40x220"], price: 29990, coll: ["clasica"], rooms: ["comedor"], short: "Terciopelo de algodón para mesas de fiesta.", make: ["dobladillo-doble"] },
  { name: "Set 4 servilletas Lino Lavado", cat: "servilletas", type: "servilleta", fabric: "LIN-101", sizes: ["servilleta-45"], price: 24990, coll: ["mediterranea"], rooms: ["comedor"], badges: ["mas-vendido"], short: "Servilletas de lino con inglete.", make: ["dobladillo-doble"] },
  { name: "Set 4 servilletas Cuadrillé", cat: "servilletas", type: "servilleta", fabric: "ALG-205", sizes: ["servilleta-45"], price: 14990, coll: ["campestre"], rooms: ["comedor"], short: "Algodón cuadrillé para la mesa de campo.", make: ["dobladillo-doble"] },
  { name: "Set 6 servilletas Damasco", cat: "servilletas", type: "servilleta", fabric: "ALG-208", sizes: ["servilleta-45"], price: 29990, coll: ["clasica"], rooms: ["comedor", "comercial"], short: "Damasco de algodón para ocasiones especiales.", make: ["dobladillo-doble"] },
  { name: "Mantel eventos Sarga 300 × 300", cat: "manteleria-para-eventos", type: "mantel", fabric: "SAR-216", sizes: ["mantel-300x300"], price: 49990, coll: ["clasica"], rooms: ["comercial"], short: "Formato amplio hasta el piso para mesas de banquete.", make: ["dobladillo-doble"] },
  { name: "Pack 12 servilletas Sarga eventos", cat: "manteleria-para-eventos", type: "servilleta", fabric: "SAR-216", sizes: ["servilleta-45"], price: 34990, coll: ["clasica"], rooms: ["comercial"], short: "Servilletas de lavado industrial por volumen.", make: ["dobladillo-doble"] },
  { name: "Mantelería corporativa bordada", cat: "manteleria-corporativa", type: "manteleria-corporativa", price: 0, coll: ["clasica"], rooms: ["comercial"], mode: "quote", commerce: "service", short: "Proyectos de mantelería con bordado de logotipo para hoteles, restaurantes y viñas.", lead: [20, 35], composition: "Según proyecto", texture: "saten" },
  { name: "Set hotelero mantel y servilletas", cat: "manteleria-corporativa", type: "manteleria-corporativa", price: 89990, coll: ["clasica"], rooms: ["comercial"], mode: "reference", commerce: "service", short: "Kit referencial por mesa para hotelería, con opción de bordado.", lead: [15, 25], composition: "Satén hotelero o sarga, según elección", texture: "saten" },
  // ——— Cortinas
  { name: "Cortina Lino Lavado onda perfecta", cat: "cortinas-estandar", extra: ["cortinas-de-lino"], type: "cortina", fabric: "LIN-101", sizes: ["cortina-140x220", "cortina-140x250"], price: 79990, coll: ["mediterranea"], rooms: ["living", "dormitorio"], badges: ["mas-vendido"], short: "Paño de lino con cabezal para riel de onda perfecta.", make: ["onda-perfecta"], style: ["costero"] },
  { name: "Cortina Panamá con argollas", cat: "cortinas-estandar", extra: ["cortinas-de-algodon"], type: "cortina", fabric: "PAN-213", sizes: ["cortina-140x220", "cortina-140x250"], price: 49990, coll: ["natural"], rooms: ["living", "comedor"], short: "Argollas metálicas para barra, fácil de instalar.", make: ["argollas"] },
  { name: "Cortina Blackout Sombra con presillas", cat: "cortinas-estandar", extra: ["blackout"], type: "cortina", fabric: "ALG-207", sizes: ["cortina-140x220", "cortina-140x250"], price: 54990, coll: ["contemporanea"], rooms: ["dormitorio", "infantil"], badges: ["mas-vendido"], short: "Presillas ocultas y bloqueo total de luz.", make: ["presillas"] },
  { name: "Cortinas a medida", cat: "cortinas-a-medida", type: "cortina-medida", price: 59990, coll: ["natural", "mediterranea", "clasica"], rooms: ["living", "dormitorio", "comedor"], mode: "calculated", commerce: "made_to_measure", configurator: "cortinas", badges: ["destacado"], short: "Diseña tus cortinas: tipo de cabezal, medidas, tela y terminaciones con precio estimado al instante.", lead: [8, 14], make: ["onda-perfecta", "pliegue-frances", "argollas", "presillas", "cinta-fruncidora"] },
  { name: "Cortina Lino Belga pliegue francés", cat: "cortinas-de-lino", type: "cortina", fabric: "LIN-102", sizes: ["cortina-140x250"], price: 99990, coll: ["natural"], rooms: ["living"], badges: ["destacado"], short: "Pliegue triple cosido a mano con forro de algodón.", make: ["pliegue-frances"], style: ["tradicional"] },
  { name: "Cortina Gasa de Lino Brisa", cat: "cortinas-de-lino", extra: ["visillos"], type: "visillo", fabric: "LIN-103", sizes: ["cortina-140x250", "cortina-280x250"], price: 59990, coll: ["minimalista"], rooms: ["living", "dormitorio"], badges: ["nuevo"], short: "Gasa translúcida que suaviza la luz de la tarde.", make: ["cinta-fruncidora"] },
  { name: "Cortina Floral Huerto", cat: "cortinas-de-algodon", type: "cortina", fabric: "ALG-206", sizes: ["cortina-140x220", "cortina-140x250"], price: 52990, coll: ["campestre"], rooms: ["dormitorio", "infantil"], short: "Estampado botánico con cabezal de cinta.", make: ["cinta-fruncidora"], style: ["romantico"] },
  { name: "Cortina Cuadrillé cocina", cat: "cortinas-de-algodon", type: "cortina", fabric: "ALG-205", sizes: ["cortina-140x160"], price: 26990, coll: ["campestre"], rooms: ["comedor"], short: "Paño corto con presillas para ventanas de cocina.", make: ["presillas"] },
  { name: "Visillo Voile Niebla", cat: "visillos", type: "visillo", fabric: "VIS-801", sizes: ["cortina-140x250", "cortina-280x250"], price: 24990, coll: ["minimalista"], rooms: ["living", "dormitorio"], badges: ["mas-vendido"], short: "Voile liviano con dobladillo de plomo.", make: ["cinta-fruncidora"] },
  { name: "Visillo Bruma", cat: "visillos", type: "visillo", fabric: "VIS-802", sizes: ["cortina-140x250", "cortina-280x250"], price: 32990, coll: ["natural"], rooms: ["living", "comedor"], short: "Aspecto lino, fácil mantención.", make: ["onda-perfecta"] },
  { name: "Cortina Blackout Lino Look Noche", cat: "blackout", type: "cortina", fabric: "BLK-214", sizes: ["cortina-140x220", "cortina-140x250"], price: 64990, coll: ["natural"], rooms: ["dormitorio"], badges: ["nuevo"], short: "Blackout con cara de lino para dormir a oscuras.", make: ["onda-perfecta"] },
  { name: "Cortina Terciopelo Roma", cat: "cortinas-decorativas", type: "cortina", fabric: "TER-303", sizes: ["cortina-140x250", "cortina-280x250"], price: 89990, coll: ["clasica"], rooms: ["living", "comedor"], badges: ["destacado"], short: "Terciopelo de color profundo y caída pesada.", make: ["pliegue-frances"], style: ["romantico"] },
  { name: "Cortina Ikat Andino", cat: "cortinas-decorativas", type: "cortina", fabric: "IKA-211", sizes: ["cortina-140x220", "cortina-140x250"], price: 58990, coll: ["mediterranea"], rooms: ["living"], short: "Ikat artesanal con presillas.", make: ["presillas"], style: ["bohemio"] },
  { name: "Barra metálica Ø 25 mm", cat: "barras", type: "barra", sizes: ["barra-160", "barra-200", "barra-240", "barra-300"], price: 29990, colors: ["negro", "gris-perla"], coll: ["contemporanea"], rooms: ["living", "dormitorio"], short: "Barra de acero pintado con terminales esféricos y soportes.", material: "metal", composition: "Acero pintado", texture: "lona" },
  { name: "Barra de madera natural Ø 35 mm", cat: "barras", type: "barra", sizes: ["barra-160", "barra-200", "barra-240", "barra-300"], price: 39990, colors: ["lino-natural", "chocolate"], coll: ["natural", "campestre"], rooms: ["living", "dormitorio"], badges: ["mas-vendido"], short: "Madera torneada con terminales lisos.", material: "madera", composition: "Madera de pino barnizada", texture: "lona" },
  { name: "Barra extensible latón envejecido", cat: "barras", type: "barra", sizes: ["barra-160", "barra-240"], price: 44990, colors: ["ocre"], coll: ["clasica"], rooms: ["living"], short: "Barra telescópica con acabado envejecido.", material: "metal", composition: "Metal con baño envejecido", texture: "lona" },
  { name: "Riel onda perfecta silencioso", cat: "rieles", type: "riel", sizes: ["barra-160", "barra-200", "barra-240", "barra-300"], price: 34990, colors: ["blanco"], coll: ["contemporanea"], rooms: ["living", "dormitorio"], short: "Riel de aluminio con deslizadores para onda perfecta.", material: "metal", composition: "Aluminio", texture: "lona" },
  { name: "Riel de techo curvable", cat: "rieles", type: "riel", sizes: ["barra-200", "barra-300"], price: 39990, colors: ["blanco"], coll: ["minimalista"], rooms: ["living", "dormitorio"], short: "Riel flexible para ventanas en esquina o bow window.", material: "metal", composition: "Aluminio y PVC", texture: "lona" },
  { name: "Par de abrazaderas de lino", cat: "accesorios-cortinas", type: "accesorio-cortina", fabric: "LIN-102", colors: ["lino-natural", "marfil", "musgo"], price: 9990, coll: ["natural"], rooms: ["living", "dormitorio"], short: "Abrazaderas con argolla para recoger los paños.", make: ["vivo"] },
  { name: "Argollas de madera (pack 10)", cat: "accesorios-cortinas", type: "accesorio-cortina", colors: ["lino-natural", "chocolate"], price: 7990, coll: ["campestre"], rooms: ["living"], short: "Argollas con clip para barras de hasta 35 mm.", material: "madera", composition: "Madera", texture: "lona" },
  { name: "Ganchos y deslizadores onda (pack 20)", cat: "accesorios-cortinas", type: "accesorio-cortina", colors: ["blanco"], price: 6990, coll: ["contemporanea"], rooms: ["living"], short: "Repuestos para riel de onda perfecta.", material: "metal", composition: "Polímero y acero", texture: "lona" },
  // ——— Living
  { name: "Cojín Lino Lavado con relleno", cat: "cojines-decorativos", type: "cojin", fabric: "LIN-101", sizes: ["cojin-45", "cojin-50"], price: 24990, coll: ["mediterranea"], rooms: ["living", "dormitorio"], badges: ["mas-vendido"], short: "Funda de lino lavado con relleno de fibra siliconada.", make: ["cremallera"] },
  { name: "Cojín Terciopelo Milano", cat: "cojines-decorativos", type: "cojin", fabric: "TER-301", sizes: ["cojin-45", "cojin-50"], price: 29990, coll: ["clasica"], rooms: ["living", "dormitorio"], badges: ["mas-vendido"], short: "Terciopelo de algodón con vivo en el mismo tono.", make: ["vivo", "cremallera"], style: ["romantico"] },
  { name: "Cojín Bouclé Nube", cat: "cojines-decorativos", type: "cojin", fabric: "BOU-401", sizes: ["cojin-45", "cojin-50", "cojin-60"], price: 32990, coll: ["minimalista"], rooms: ["living"], badges: ["nuevo"], short: "Rizos suaves y volumen generoso.", make: ["cremallera"], style: ["nordico"] },
  { name: "Cojín Ikat Andino", cat: "cojines-decorativos", type: "cojin", fabric: "IKA-211", sizes: ["cojin-45", "cojin-50"], price: 22990, coll: ["mediterranea"], rooms: ["living", "terraza"], short: "Ikat con reverso liso en crudo.", make: ["cremallera"], style: ["bohemio"] },
  { name: "Cojín lumbar Espiga", cat: "cojines-decorativos", type: "cojin-lumbar", fabric: "LIN-104", sizes: ["cojin-30x50", "cojin-40x60"], price: 21990, coll: ["campestre"], rooms: ["living", "dormitorio"], short: "Formato rectangular para sillones y camas.", make: ["flecos"] },
  { name: "Cojín redondo Bouclé", cat: "cojines-decorativos", type: "cojin-redondo", fabric: "BOU-401", sizes: ["cojin-r40"], price: 29990, coll: ["minimalista"], rooms: ["living"], short: "Cojín circular con botón central forrado.", make: ["vivo"] },
  { name: "Cojín cilíndrico Terciopelo", cat: "cojines-decorativos", type: "cilindro", fabric: "TER-301", sizes: ["cilindro-20x50"], price: 26990, coll: ["clasica"], rooms: ["living", "dormitorio"], short: "Cilindro con tapas fruncidas y borla.", make: ["vivo"] },
  { name: "Cojín exterior Solar", cat: "cojines-decorativos", type: "cojin", fabric: "EXT-701", sizes: ["cojin-45", "cojin-50"], price: 27990, coll: ["estacional"], rooms: ["terraza"], badges: ["temporada"], short: "Tela de exterior con relleno de secado rápido.", make: ["cremallera"] },
  { name: "Cojín Jacquard Nórdico", cat: "cojines-decorativos", type: "cojin", fabric: "JAC-210", sizes: ["cojin-45", "cojin-50"], price: 24990, coll: ["contemporanea"], rooms: ["living"], short: "Dibujo geométrico tejido en relieve.", make: ["cremallera"], style: ["nordico"] },
  { name: "Cojines a medida", cat: "cojines-decorativos", extra: ["fundas-de-cojines", "fundas-personalizadas"], type: "cojin-medida", price: 18990, coll: ["natural", "contemporanea"], rooms: ["living", "dormitorio", "terraza"], mode: "calculated", commerce: "made_to_measure", configurator: "cojines", badges: ["destacado"], short: "Combina telas, vivos, flecos y rellenos en cojines de cualquier forma y tamaño.", lead: [5, 9], make: ["vivo", "flecos", "cremallera"] },
  { name: "Funda de cojín Lino con vivo", cat: "fundas-de-cojines", type: "funda-cojin", fabric: "LIN-102", sizes: ["cojin-45", "cojin-50", "cojin-60"], price: 16990, coll: ["natural"], rooms: ["living"], badges: ["mas-vendido"], short: "Solo funda, con vivo en contraste y cierre oculto.", make: ["vivo", "cremallera"] },
  { name: "Funda de cojín Canvas Taller", cat: "fundas-de-cojines", type: "funda-cojin", fabric: "ALG-204", sizes: ["cojin-45", "cojin-50"], price: 12990, coll: ["contemporanea"], rooms: ["living", "terraza"], short: "Lona de algodón lavable.", make: ["cremallera"] },
  { name: "Funda de cojín Raya Náutica", cat: "fundas-de-cojines", type: "funda-cojin", fabric: "EXT-702", sizes: ["cojin-45", "cojin-50"], price: 18990, coll: ["estacional"], rooms: ["terraza"], short: "Raya ancha para exterior.", make: ["cremallera"], style: ["costero"] },
  { name: "Manta Tweed con flecos", cat: "mantas", type: "manta", fabric: "LAN-901", sizes: ["manta-130x170"], price: 64990, coll: ["estacional"], rooms: ["living"], short: "Lana jaspeada con flecos anudados.", make: ["flecos"], style: ["rustico"] },
  { name: "Manta Chenilla Valle", cat: "mantas", type: "manta", fabric: "CHE-501", sizes: ["manta-130x170", "manta-150x200"], price: 44990, coll: ["contemporanea"], rooms: ["living"], badges: ["mas-vendido"], short: "Chenilla de tacto aterciopelado para el sofá.", make: ["flecos"] },
  { name: "Manta algodón Espiga", cat: "mantas", type: "manta", fabric: "LIN-104", sizes: ["manta-130x170"], price: 39990, coll: ["campestre"], rooms: ["living", "dormitorio"], short: "Espiga liviana para entretiempo.", make: ["flecos"] },
  { name: "Funda elástica de sofá", cat: "fundas-de-sofa", type: "funda-sofa", fabric: "PUN-218", sizes: ["sofa-2c", "sofa-3c"], price: 49990, coll: ["contemporanea"], rooms: ["living"], badges: ["mas-vendido"], short: "Punto elástico que se adapta a la mayoría de los sofás estándar.", make: ["ajuste-elastico"] },
  { name: "Funda holgada Lino Lavado para sofá", cat: "fundas-de-sofa", type: "funda-sofa", fabric: "LIN-101", colors: ["crudo", "arena", "blanco", "salvia"], sizes: ["sofa-2c", "sofa-3c"], price: 159990, coll: ["mediterranea"], rooms: ["living"], badges: ["destacado"], short: "Caída relajada en lino lavado, removible y lavable.", make: ["dobladillo-doble"], style: ["costero"] },
  { name: "Fundas de sofá a medida", cat: "fundas-personalizadas", extra: ["fundas-de-sofa", "fundas-de-sillones", "cubretapices"], type: "funda-medida", price: 129990, coll: ["natural", "contemporanea"], rooms: ["living"], mode: "reference", commerce: "made_to_measure", configurator: "fundas", badges: ["destacado"], short: "Fundas ajustadas, holgadas o cubretapices confeccionados según tu mueble.", lead: [10, 18], make: ["cremallera", "ajuste-elastico", "vivo"] },
  { name: "Cubretapiz acolchado reversible", cat: "cubretapices", type: "cubretapiz", fabric: "CHE-501", sizes: ["sillon-1c", "sofa-2c", "sofa-3c"], price: 39990, coll: ["contemporanea"], rooms: ["living"], short: "Protege asiento, respaldo y brazos.", make: ["acolchado"] },
  { name: "Cubretapiz Chenilla con flecos", cat: "cubretapices", type: "cubretapiz", fabric: "CHE-501", sizes: ["sofa-2c", "sofa-3c"], price: 46990, coll: ["contemporanea"], rooms: ["living"], short: "Manta-cubretapiz de gran formato.", make: ["flecos"] },
  { name: "Protector de sofá Pet Tech", cat: "protectores", type: "protector", fabric: "ANT-602", sizes: ["sillon-1c", "sofa-2c", "sofa-3c"], price: 44990, coll: ["contemporanea"], rooms: ["living"], badges: ["nuevo"], short: "Microtrama cerrada pensada para hogares con mascotas.", make: ["acolchado"] },
  { name: "Protector de brazos (par)", cat: "protectores", type: "protector", fabric: "ANT-601", sizes: ["unica"], price: 19990, coll: ["natural"], rooms: ["living"], short: "Cubre los brazos, la zona de mayor desgaste.", make: ["dobladillo-doble"] },
  { name: "Funda elástica de sillón", cat: "fundas-de-sillones", type: "funda-sillon", fabric: "PUN-218", sizes: ["sillon-1c"], price: 34990, coll: ["contemporanea"], rooms: ["living"], short: "Ajuste elástico para sillones estándar.", make: ["ajuste-elastico"] },
  { name: "Funda holgada de sitial Lino", cat: "fundas-de-sillones", type: "funda-sillon", fabric: "LIN-106", sizes: ["sillon-1c"], price: 89990, coll: ["natural"], rooms: ["living"], short: "Lino envejecido con faldón plisado.", make: ["dobladillo-doble"] },
  { name: "Fundas de silla Lino (pack 2)", cat: "fundas-de-sillas", type: "funda-silla", fabric: "LIN-101", colors: ["crudo", "blanco", "salvia"], sizes: ["silla-std"], price: 39990, coll: ["mediterranea"], rooms: ["comedor"], short: "Fundas largas con lazo posterior.", make: ["dobladillo-doble"] },
  { name: "Fundas de silla elásticas (pack 2)", cat: "fundas-de-sillas", type: "funda-silla", fabric: "PUN-218", sizes: ["silla-std"], price: 24990, coll: ["contemporanea"], rooms: ["comedor", "comercial"], badges: ["mas-vendido"], short: "Ajuste elástico para sillas de comedor.", make: ["ajuste-elastico"] },
  // ——— Tapicería (servicios)
  { name: "Retapizado de sofá 2 cuerpos", cat: "retapizado-de-sofas", type: "servicio-tapiceria", price: 289990, coll: ["clasica"], rooms: ["living"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [15, 25], short: "Desarmado, revisión de estructura, tela nueva y espumas según evaluación.", service: { furniture: "sofa-2", work: "retapizado-completo" } },
  { name: "Retapizado de sofá 3 cuerpos", cat: "retapizado-de-sofas", type: "servicio-tapiceria", price: 349990, coll: ["clasica"], rooms: ["living"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [15, 25], badges: ["mas-vendido"], short: "Renovación completa de un sofá de tres cuerpos.", service: { furniture: "sofa-3", work: "retapizado-completo" } },
  { name: "Retapizado de sofá seccional", cat: "retapizado-de-sofas", type: "servicio-tapiceria", price: 0, coll: ["contemporanea"], rooms: ["living"], mode: "quote", commerce: "service", configurator: "tapiceria", lead: [20, 35], short: "Seccionales en L o U: requieren evaluación técnica.", service: { furniture: "seccional-l", work: "retapizado-completo" } },
  { name: "Retapizado de sillón", cat: "retapizado-de-sillones", type: "servicio-tapiceria", price: 159990, coll: ["clasica"], rooms: ["living"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [10, 18], short: "Sillones individuales con o sin cojines sueltos.", service: { furniture: "sillon", work: "retapizado-completo" } },
  { name: "Retapizado de sitial o bergère", cat: "retapizado-de-sitiales", type: "servicio-tapiceria", price: 189990, coll: ["clasica"], rooms: ["living"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [12, 20], badges: ["destacado"], short: "Sitiales de orejas y bergères, con tachas o vivos.", service: { furniture: "sitial", work: "retapizado-completo" } },
  { name: "Tapizado de asiento de silla", cat: "tapizado-de-sillas", type: "servicio-tapiceria", price: 29990, coll: ["natural"], rooms: ["comedor"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [7, 12], short: "Cambio de tela y espuma del asiento, por unidad.", service: { furniture: "silla", work: "retapizado-parcial" } },
  { name: "Tapizado de silla completa", cat: "tapizado-de-sillas", type: "servicio-tapiceria", price: 64990, coll: ["clasica"], rooms: ["comedor", "comercial"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [10, 15], short: "Asiento y respaldo tapizados, por unidad.", service: { furniture: "silla", work: "retapizado-completo" } },
  { name: "Tapizado de respaldo de cama", cat: "tapizado-de-respaldos", type: "servicio-tapiceria", price: 119990, coll: ["contemporanea"], rooms: ["dormitorio"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [10, 15], short: "Renovamos tu respaldo con la tela que elijas.", service: { furniture: "respaldo-cama", work: "retapizado-completo" } },
  { name: "Cambio de espuma de cojines", cat: "cambio-de-espuma", type: "servicio-tapiceria", price: 24990, coll: ["natural"], rooms: ["living"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [5, 10], short: "Espuma de alta densidad cortada a medida, por cojín.", service: { furniture: "sofa-3", work: "cambio-espuma" } },
  { name: "Renovación de rellenos", cat: "renovacion-de-rellenos", type: "servicio-tapiceria", price: 19990, coll: ["natural"], rooms: ["living"], mode: "reference", commerce: "service", configurator: "tapiceria", lead: [5, 10], short: "Rellenos de pluma, fibra o mezcla para cojines de respaldo.", service: { furniture: "sofa-3", work: "cambio-relleno" } },
  { name: "Reparación estructural", cat: "reparacion-estructural", type: "servicio-tapiceria", price: 0, coll: ["clasica"], rooms: ["living"], mode: "quote", commerce: "service", configurator: "tapiceria", lead: [10, 20], short: "Bastidores, uniones, resortes y cinchas.", service: { furniture: "sillon", work: "reparacion-estructural" } },
  { name: "Restauración integral de muebles tapizados", cat: "restauracion", type: "servicio-tapiceria", price: 0, coll: ["clasica"], rooms: ["living"], mode: "quote", commerce: "service", configurator: "tapiceria", lead: [20, 40], badges: ["destacado"], short: "Recuperamos muebles antiguos respetando su diseño original.", service: { furniture: "sitial", work: "restauracion-completa" } },
];

const TYPE_APP: Record<string, FabricApplicationId> = {
  "juego-sabanas": "sabanas", "set-cama": "sabanas", "sabana-ajustable": "sabanas", "sabana-superior": "sabanas",
  "funda-almohada": "sabanas", cubrecama: "sabanas", quilt: "sabanas", "funda-plumon": "sabanas", "sabana-medida": "sabanas",
  manta: "cojines", piecera: "cojines", respaldo: "tapiceria", "respaldo-medida": "tapiceria",
  mantel: "manteles", "mantel-redondo": "manteles", individual: "manteles", camino: "manteles", servilleta: "manteles", "mantel-medida": "manteles", "manteleria-corporativa": "manteles",
  cortina: "cortinas", visillo: "visillos", "cortina-medida": "cortinas", "accesorio-cortina": "cortinas",
  cojin: "cojines", "cojin-redondo": "cojines", "cojin-lumbar": "cojines", cilindro: "cojines", "funda-cojin": "cojines", "cojin-medida": "cojines",
  "funda-sofa": "fundas", cubretapiz: "fundas", protector: "fundas", "funda-sillon": "fundas", "funda-silla": "fundas", "funda-medida": "fundas",
  "servicio-tapiceria": "tapiceria",
};

const COMPLEMENTS: Record<string, string[]> = {
  sabanas: ["funda-almohada", "funda-plumon", "manta", "piecera"],
  manteles: ["servilleta", "camino", "individual", "mantel"],
  cortinas: ["barra", "riel", "accesorio-cortina", "visillo"],
  visillos: ["barra", "riel", "accesorio-cortina", "cortina"],
  cojines: ["manta", "funda-cojin", "cojin", "funda-sofa"],
  fundas: ["cojin", "manta", "protector"],
  tapiceria: ["cojin", "manta"],
};

const TYPE_BLURB: Record<string, string> = {
  sabanas: "Confeccionado en nuestro taller con costuras reforzadas y dobladillos parejos.",
  manteles: "Cada pieza se corta al hilo para mantener la forma después de cada lavado.",
  cortinas: "Paños confeccionados con cabezal reforzado y dobladillo inferior con plomo.",
  visillos: "Dobladillo inferior con cordón de plomo para una caída pareja.",
  cojines: "Costuras de seguridad y cierre que permite retirar la funda para lavarla.",
  fundas: "Patronaje probado en formas estándar; para medidas especiales, usa el configurador.",
  tapiceria: "El presupuesto definitivo se confirma tras la evaluación técnica del mueble.",
};

export function buildProducts(fabrics: Fabric[], types: ProductType[], createdBase: string): Product[] {
  const fabricByCode = new Map(fabrics.map((f) => [f.code, f]));
  const typeById = new Map(types.map((t) => [t.id, t]));
  const created = new Date(createdBase).getTime();

  const products: Product[] = defs.map((d, index) => {
    const type = typeById.get(d.type);
    if (!type) throw new Error(`Tipo desconocido ${d.type}`);
    const fabric = d.fabric ? fabricByCode.get(d.fabric) : undefined;
    if (d.fabric && !fabric) throw new Error(`Tela desconocida ${d.fabric}`);
    const slug = slugify(d.name);
    const id = `prd_${slug}`;
    const sku = `CT-${String(1000 + index)}`;
    const rand = seeded(sku);

    const colorSlugs =
      d.colors ??
      (fabric
        ? fabric.variants.map((v) => v.colorId.replace("color:", ""))
        : []);
    const sizes = d.sizes ?? [];
    const baseFactor = sizes.length ? SIZE_FACTOR[sizes[0]!] ?? 1 : 1;
    const variants: ProductVariant[] = [];
    const isMade = type.commerceMode !== "direct" || d.commerce === "service";
    if (!isMade) {
      const colorAxis = colorSlugs.length ? colorSlugs : [undefined];
      const sizeAxis = sizes.length ? sizes : [undefined];
      colorAxis.forEach((c, ci) =>
        sizeAxis.forEach((s, si) => {
          const factor = s ? (SIZE_FACTOR[s] ?? 1) / baseFactor : 1;
          const r = rand();
          const stock = d.madeToOrder ? 0 : r < 0.07 ? 0 : r < 0.18 ? 1 + Math.floor(rand() * 3) : 6 + Math.floor(rand() * 34);
          variants.push({
            id: `${id}_${c ?? "u"}_${s ?? "u"}`,
            sku: `${sku}-${ci + 1}${si + 1}`,
            colorId: c ? colorId(c) : undefined,
            sizeId: s ? sizeId(s) : undefined,
            price: roundPrice(d.price * factor),
            stock,
            reorderPoint: 4,
            madeToOrder: d.madeToOrder,
          });
        }),
      );
    }

    const app = TYPE_APP[d.type];
    const fabricApps = app ? fabrics.filter((f) => f.applications.includes(app)) : [];
    const coll = d.coll.map((c) => `col_${c}`);
    const compatible = fabricApps
      .sort((a, b) => Number(coll.includes(b.collectionId ?? "")) - Number(coll.includes(a.collectionId ?? "")) || Number(b.featured) - Number(a.featured))
      .slice(0, d.configurator ? 12 : 6)
      .map((f) => f.id);

    const description = [
      d.short,
      fabric ? `Confeccionado en ${fabric.name} (${fabric.composition.toLowerCase()}). ${fabric.description}` : "",
      app ? TYPE_BLURB[app] ?? "" : "",
    ]
      .filter(Boolean)
      .join(" ");

    const features: string[] = [
      ...(d.features ?? []),
      ...(fabric
        ? [
            `Tela ${fabric.code} · ${fabric.weightGsm} g/m²`,
            fabric.stainResistant ? "Acabado de fácil limpieza" : "",
            fabric.petFriendly ? "Trama resistente a mascotas" : "",
            fabric.usage !== "interior" ? "Apta para exterior" : "",
          ]
        : []),
      type.commerceMode === "made_to_measure" ? "Confección según tus medidas" : "",
      d.commerce === "service" ? "Evaluación técnica incluida en el presupuesto" : "",
    ].filter(Boolean);

    const attributes: Record<string, string[]> = {};
    if (colorSlugs.length && !isMade) attributes.color = colorSlugs.map(colorId);
    if (sizes.length) attributes.medida = sizes.map(sizeId);
    if (d.style?.length) attributes.estilo = d.style.map(styleId);
    if (d.make?.length) attributes.confeccion = d.make.map(makeId);

    const leadDefault: [number, number] = isMade ? [10, 20] : [2, 5];
    const lead = d.lead ?? (d.madeToOrder ? [12, 18] : leadDefault);
    const commerceMode = d.commerce ?? type.commerceMode;
    const priceMode = d.mode ?? type.defaultPriceMode;
    const basePrice = variants.length ? Math.min(...variants.map((v) => v.price)) : d.price;

    return {
      id,
      slug,
      sku,
      name: d.name,
      typeId: d.type,
      categoryId: catId(d.cat),
      extraCategoryIds: (d.extra ?? []).map(catId),
      commerceMode,
      priceMode,
      basePrice,
      shortDescription: d.short,
      description,
      features,
      care: fabric?.care ?? ["Limpiar con paño seco", "Evitar humedad prolongada"],
      composition: fabric?.composition ?? d.composition ?? "Según configuración",
      materialId: fabric?.materialId ?? d.material,
      attributes,
      variants,
      collectionIds: coll,
      roomTypes: d.rooms,
      relatedIds: [],
      complementaryIds: [],
      compatibleFabricIds: compatible,
      fabricId: fabric?.id,
      configuratorId: d.configurator ?? type.configuratorId,
      leadTime: { min: lead[0], max: lead[1] },
      badges: d.badges ?? [],
      pattern: fabric ? undefined : d.pattern ?? "liso",
      texture: fabric ? undefined : d.texture ?? "algodon",
      photos: [],
      salesCount: Math.round((d.badges?.includes("mas-vendido") ? 180 : 20) + rand() * 140),
      createdAt: new Date(created - (defs.length - index) * 86400000 * (d.badges?.includes("nuevo") ? 0.2 : 2)).toISOString(),
      active: true,
      service: d.service,
    };
  });

  // Relaciones: relacionados (misma categoría/colección) y complementarios (por tipo).
  for (const p of products) {
    p.relatedIds = products
      .filter((o) => o.id !== p.id && (o.categoryId === p.categoryId || o.collectionIds.some((c) => p.collectionIds.includes(c))) && o.commerceMode === p.commerceMode)
      .sort((a, b) => Number(b.categoryId === p.categoryId) - Number(a.categoryId === p.categoryId))
      .slice(0, 4)
      .map((o) => o.id);
    const app = TYPE_APP[p.typeId];
    const wanted = app ? COMPLEMENTS[app] ?? [] : [];
    p.complementaryIds = wanted
      .flatMap((t) =>
        products
          .filter((o) => o.typeId === t && o.id !== p.id)
          .sort((a, b) => Number(b.collectionIds.some((c) => p.collectionIds.includes(c))) - Number(a.collectionIds.some((c) => p.collectionIds.includes(c))))
          .slice(0, 1),
      )
      .slice(0, 4)
      .map((o) => o.id);
  }
  return products;
}

export const prdId = (name: string) => `prd_${slugify(name)}`;
