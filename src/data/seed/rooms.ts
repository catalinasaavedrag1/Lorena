import type { Fabric, Product, Room, RoomHotspot, RoomType, SceneLayout } from "@/domain";
import { SCENE_SLOTS } from "@/data/scene-layouts";
import { colorId } from "./attributes";
import { fabVar, fabId } from "./fabrics";
import { prdId } from "./products";

type Spot = { slot: string; product: string; color?: string; fabric?: [code: string, color: string]; label?: string };
type Def = {
  slug: string;
  name: string;
  type: RoomType;
  layout: SceneLayout;
  title: string;
  description: string;
  collection?: string;
  palette: Room["palette"];
  decor: Record<string, string>;
  spots: Spot[];
  tips: string[];
  featured?: boolean;
};

const defs: Def[] = [
  {
    slug: "dormitorio-lino-natural", name: "Dormitorio lino natural", type: "dormitorio", layout: "bedroom", collection: "natural", featured: true,
    title: "Capas de lino para despertar sin prisa",
    description: "Lino lavado en tonos de tierra, un respaldo tapizado a medida y lana para los pies de la cama.",
    palette: { wall: "#ECE5D9", floor: "#C8B59A", wood: "#A9896A", accent: "#7B8266", light: 0.85 },
    decor: { rug: "#D9CDB9", art: "#7B8266", plant: "#6B7A55", lamp: "#E9DFCC" },
    spots: [
      { slot: "curtain", product: "Cortina Lino Lavado onda perfecta", color: "crudo" },
      { slot: "headboard", product: "Respaldo tapizado a medida", fabric: ["LIN-102", "lino-natural"] },
      { slot: "pillows", product: "Par de fundas Lino Lavado", color: "blanco" },
      { slot: "cushion", product: "Cojín lumbar Espiga", color: "ocre" },
      { slot: "duvet", product: "Funda de plumón Lino Lavado", color: "arena" },
      { slot: "throw", product: "Manta de lana Patagonia", color: "musgo" },
    ],
    tips: ["Combina dos tonos de un mismo color para dar profundidad sin recargar.", "La lana a los pies de la cama aporta textura y abrigo en invierno."],
  },
  {
    slug: "dormitorio-mediterraneo", name: "Dormitorio mediterráneo", type: "dormitorio", layout: "bedroom", collection: "mediterranea", featured: true,
    title: "Terracota, blanco y gasa al viento",
    description: "Un set completo de lino terracota, gasa translúcida en la ventana y cojines ikat.",
    palette: { wall: "#F2ECE2", floor: "#D2BFA3", wood: "#B48E68", accent: "#B97860", light: 0.95 },
    decor: { rug: "#E7DCCB", art: "#3F5F66", plant: "#748458", lamp: "#F3EBDD" },
    spots: [
      { slot: "curtain", product: "Cortina Gasa de Lino Brisa", color: "blanco" },
      { slot: "headboard", product: "Respaldo tapizado a medida", fabric: ["LIN-104", "crudo"] },
      { slot: "pillows", product: "Par de fundas Lino Lavado", color: "crudo" },
      { slot: "cushion", product: "Cojín Ikat Andino", color: "terracota" },
      { slot: "duvet", product: "Set dormitorio completo Toscana", color: "terracota" },
      { slot: "throw", product: "Manta waffle de algodón", color: "crudo" },
    ],
    tips: ["El blanco en cortinas y paredes deja protagonismo a la terracota.", "La gasa de lino filtra la luz sin oscurecer."],
  },
  {
    slug: "dormitorio-clasico", name: "Dormitorio clásico", type: "dormitorio", layout: "bedroom", collection: "clasica",
    title: "Terciopelo oliva y satén marfil",
    description: "Respaldo capitoné, piecera de terciopelo y blackout para un descanso profundo.",
    palette: { wall: "#E4DCCD", floor: "#9C7F62", wood: "#6E5440", accent: "#C49A42", light: 0.7 },
    decor: { rug: "#CDBFA7", art: "#C49A42", plant: "#5C6343", lamp: "#EADBC0" },
    spots: [
      { slot: "curtain", product: "Cortina Blackout Lino Look Noche", color: "arena" },
      { slot: "headboard", product: "Respaldo capitoné Terciopelo", color: "verde-oliva" },
      { slot: "pillows", product: "Par de fundas Percal 300", color: "blanco" },
      { slot: "cushion", product: "Cojín Terciopelo Milano", color: "mostaza" },
      { slot: "duvet", product: "Juego de sábanas Satén 400 hilos", color: "marfil" },
      { slot: "throw", product: "Piecera Terciopelo Milano", color: "verde-oliva", label: "Piecera" },
    ],
    tips: ["Repite el color del respaldo en la piecera para unir el conjunto.", "Un toque de mostaza ilumina los verdes profundos."],
  },
  {
    slug: "living-calido", name: "Living cálido", type: "living", layout: "living", collection: "contemporanea", featured: true,
    title: "Un sofá beige que gana color",
    description: "Funda de lino arena, cojines terracota y oliva, y un sillón retapizado en terciopelo mostaza.",
    palette: { wall: "#EFE9DE", floor: "#BFA88A", wood: "#9C7A58", accent: "#B97860", light: 0.9 },
    decor: { rug: "#D7C6AE", art: "#B97860", plant: "#5F6E4B", lamp: "#E6D8C0" },
    spots: [
      { slot: "curtain", product: "Cortina Lino Lavado onda perfecta", color: "crudo" },
      { slot: "sofa", product: "Funda holgada Lino Lavado para sofá", color: "arena" },
      { slot: "cushion", product: "Cojín Terciopelo Milano", color: "terracota" },
      { slot: "cushion2", product: "Cojín Lino Lavado con relleno", color: "verde-oliva" },
      { slot: "throw", product: "Manta de lana Patagonia", color: "musgo" },
      { slot: "armchair", product: "Retapizado de sillón", fabric: ["TER-301", "mostaza"], label: "Sillón retapizado" },
    ],
    tips: ["Sobre un sofá neutro, elige dos colores de acento y repítelos.", "Mezcla texturas: terciopelo, lino y lana en la misma gama."],
  },
  {
    slug: "living-minimal", name: "Living minimal", type: "living", layout: "living", collection: "minimalista",
    title: "Bouclé, luz y blancos rotos",
    description: "Funda a medida en bouclé, voile translúcido y acentos en carbón.",
    palette: { wall: "#F3EFE8", floor: "#D8CAB5", wood: "#C2A988", accent: "#45473E", light: 1 },
    decor: { rug: "#ECE4D6", art: "#45473E", plant: "#6F8A7F", lamp: "#F5EFE4" },
    spots: [
      { slot: "curtain", product: "Visillo Voile Niebla", color: "blanco" },
      { slot: "sofa", product: "Fundas de sofá a medida", fabric: ["BOU-401", "marfil"] },
      { slot: "cushion", product: "Cojín Bouclé Nube", color: "arena" },
      { slot: "cushion2", product: "Cojín Jacquard Nórdico", color: "carbon" },
      { slot: "throw", product: "Manta Chenilla Valle", color: "gris-piedra" },
      { slot: "armchair", product: "Funda elástica de sillón", color: "gris-perla" },
    ],
    tips: ["En paletas claras, la textura es la que da carácter.", "Un único acento oscuro ordena la composición."],
  },
  {
    slug: "living-campestre", name: "Living campestre", type: "living", layout: "living", collection: "campestre",
    title: "Espiga, cuadrillé y flores de huerto",
    description: "Un sofá retapizado en lino espiga, sitial en cuadrillé y cortinas florales.",
    palette: { wall: "#EAE1D0", floor: "#A88866", wood: "#7D5E43", accent: "#B48743", light: 0.8 },
    decor: { rug: "#C9B48F", art: "#9A5236", plant: "#5C6343", lamp: "#E2D2B4" },
    spots: [
      { slot: "curtain", product: "Cortina Floral Huerto", color: "salvia" },
      { slot: "sofa", product: "Retapizado de sofá 3 cuerpos", fabric: ["LIN-104", "crudo"], label: "Sofá retapizado" },
      { slot: "cushion", product: "Cojín lumbar Espiga", color: "ocre" },
      { slot: "cushion2", product: "Cojín Ikat Andino", color: "mostaza" },
      { slot: "throw", product: "Manta algodón Espiga", color: "carbon" },
      { slot: "armchair", product: "Retapizado de sitial o bergère", fabric: ["ALG-205", "verde-oliva"], label: "Sitial retapizado" },
    ],
    tips: ["Los estampados conviven mejor si comparten un color de fondo.", "La madera oscura sostiene la paleta cálida."],
  },
  {
    slug: "comedor-familiar", name: "Comedor familiar", type: "comedor", layout: "dining", collection: "natural", featured: true,
    title: "Una mesa para todos los días",
    description: "Mantel antimanchas, camino de lino con flecos y servilletas salvia.",
    palette: { wall: "#EEE7DB", floor: "#BCA483", wood: "#8E6E4F", accent: "#A5AF96", light: 0.9 },
    decor: { rug: "#D6C7B0", art: "#A5AF96", plant: "#64744F", lamp: "#2D2D2A", dish: "#F7F3EA" },
    spots: [
      { slot: "curtain", product: "Visillo Bruma", color: "arena" },
      { slot: "runner", product: "Camino de mesa Lino con flecos", color: "ocre" },
      { slot: "tablecloth", product: "Mantel Mesa Diaria antimanchas", color: "crudo" },
      { slot: "napkin", product: "Set 4 servilletas Lino Lavado", color: "salvia" },
      { slot: "chair", product: "Fundas de silla Lino (pack 2)", color: "blanco" },
    ],
    tips: ["Para la mesa diaria, elige telas lavables a 40 °C.", "Las servilletas son la forma más simple de cambiar el color de la mesa."],
  },
  {
    slug: "comedor-mediterraneo", name: "Comedor mediterráneo", type: "comedor", layout: "dining", collection: "mediterranea",
    title: "Almuerzos largos de verano",
    description: "Raya costera azul petróleo, individuales de lino y servilletas terracota.",
    palette: { wall: "#F4EFE6", floor: "#D9C7AA", wood: "#B08A62", accent: "#3F5F66", light: 1 },
    decor: { rug: "#E9DECB", art: "#3F5F66", plant: "#748458", lamp: "#B97860", dish: "#FBF8F2" },
    spots: [
      { slot: "curtain", product: "Cortina Lino Lavado onda perfecta", color: "blanco" },
      { slot: "runner", product: "Set 4 individuales Lino", color: "terracota", label: "Individuales" },
      { slot: "tablecloth", product: "Mantel Raya Costera", color: "azul-petroleo" },
      { slot: "napkin", product: "Set 4 servilletas Lino Lavado", color: "terracota" },
      { slot: "chair", product: "Fundas de silla Lino (pack 2)", color: "crudo" },
    ],
    tips: ["Azul y terracota son complementarios: equilíbralos con mucho blanco."],
  },
  {
    slug: "terraza-verano", name: "Terraza de verano", type: "terraza", layout: "terrace", collection: "estacional", featured: true,
    title: "Afuera también es casa",
    description: "Tapiz exterior en tono crudo, rayas náuticas y cortinas de lona para la tarde.",
    palette: { wall: "#E9DFCF", floor: "#C7B08D", wood: "#9C7A58", accent: "#3F5F66", light: 1 },
    decor: { rug: "#D9CBB2", plant: "#5F6E4B", lamp: "#C49A42", sky: "#DCE3E1" },
    spots: [
      { slot: "curtain", product: "Cortinas a medida", fabric: ["EXT-703", "blanco"], label: "Cortinas de lona" },
      { slot: "sofa", product: "Fundas de sofá a medida", fabric: ["EXT-701", "crudo"] },
      { slot: "cushion", product: "Cojín exterior Solar", color: "terracota" },
      { slot: "cushion2", product: "Funda de cojín Raya Náutica", color: "indigo" },
      { slot: "throw", product: "Manta waffle de algodón", color: "arena" },
    ],
    tips: ["Usa telas teñidas en masa para exteriores: resisten mejor el sol.", "Guarda los cojines en invierno en un lugar seco."],
  },
  {
    slug: "infantil-suenos", name: "Habitación infantil", type: "infantil", layout: "kids", collection: "campestre",
    title: "Cuadrillé y quilts para soñar",
    description: "Blackout para las siestas, funda de plumón cuadrillé y un quilt azul niebla.",
    palette: { wall: "#EDE6DA", floor: "#CDB898", wood: "#B79A76", accent: "#A9B8BE", light: 0.9 },
    decor: { rug: "#E2D5C1", art: "#B97860", plant: "#6F8A7F", lamp: "#F0E6D4", bunting: "#C49A42" },
    spots: [
      { slot: "curtain", product: "Cortina Blackout Sombra con presillas", color: "gris-perla" },
      { slot: "duvet", product: "Funda de plumón Cuadrillé Campo", color: "indigo" },
      { slot: "cushion", product: "Cojín Lino Lavado con relleno", color: "salvia" },
      { slot: "throw", product: "Quilt algodón costura simple", color: "azul-niebla", label: "Quilt" },
    ],
    tips: ["El blackout ayuda a mantener rutinas de siesta.", "Telas lavables a máquina para el uso diario."],
  },
  {
    slug: "restaurante-bistro", name: "Restaurante bistró", type: "comercial", layout: "commercial",
    title: "Mantelería y tapicería para restaurantes",
    description: "Damasco blanco, banquetas en terciopelo y sillas tapizadas de alta resistencia.",
    palette: { wall: "#E7DED0", floor: "#8E7259", wood: "#5E4637", accent: "#9A5236", light: 0.75 },
    decor: { rug: "#BFA98C", art: "#9A5236", plant: "#5C6343", lamp: "#C49A42", dish: "#FBF8F2" },
    spots: [
      { slot: "curtain", product: "Cortina Terciopelo Roma", color: "mostaza" },
      { slot: "tablecloth", product: "Mantel redondo Damasco", color: "blanco" },
      { slot: "napkin", product: "Set 6 servilletas Damasco", color: "marfil" },
      { slot: "chair", product: "Tapizado de silla completa", fabric: ["TER-302", "oxido"] },
      { slot: "sofa", product: "Retapizado de sofá 3 cuerpos", fabric: ["TER-301", "verde-oliva"], label: "Banqueta tapizada" },
    ],
    tips: ["Para uso comercial, elige telas sobre 40.000 ciclos Martindale.", "Coordina la mantelería con el color de la tapicería."],
  },
];

export function buildRooms(products: Product[], fabrics: Fabric[]): Room[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const fabIds = new Set(fabrics.map((f) => f.id));
  return defs.map((d, i) => {
    const slots = SCENE_SLOTS[d.layout];
    const hotspots: RoomHotspot[] = d.spots.map((s, j) => {
      const pid = prdId(s.product);
      const product = byId.get(pid);
      if (!product) throw new Error(`Ambiente ${d.slug}: producto inexistente ${s.product}`);
      const variant = s.color ? product.variants.find((v) => v.colorId === colorId(s.color!)) : undefined;
      if (s.color && !variant) throw new Error(`Ambiente ${d.slug}: color ${s.color} no existe en ${s.product}`);
      const pos = slots[s.slot];
      if (!pos) throw new Error(`Ambiente ${d.slug}: slot ${s.slot} inexistente`);
      const fabricId = s.fabric ? fabId(s.fabric[0]) : product.fabricId;
      if (fabricId && !fabIds.has(fabricId)) throw new Error(`Tela inexistente ${fabricId}`);
      return {
        id: `hs_${d.slug}_${j}`,
        slot: s.slot,
        x: pos.x,
        y: pos.y,
        productId: pid,
        variantId: variant?.id,
        fabricId,
        fabricVariantId: s.fabric ? fabVar(s.fabric[0], s.fabric[1]) : s.color && fabricId ? `${fabricId}_${s.color}` : undefined,
        label: s.label ?? pos.label,
      };
    });
    return {
      id: `room_${d.slug}`,
      slug: d.slug,
      name: d.name,
      type: d.type,
      title: d.title,
      description: d.description,
      collectionId: d.collection ? `col_${d.collection}` : undefined,
      layout: d.layout,
      palette: d.palette,
      hotspots,
      decor: d.decor,
      tips: d.tips,
      order: i,
      featured: d.featured ?? false,
      active: true,
    };
  });
}
