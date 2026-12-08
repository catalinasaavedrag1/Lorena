import type { Fabric, FabricApplicationId, FabricUsage, PatternKind, TextureKind, Transparency } from "@/domain";
import { colorHex, colorId } from "./attributes";
import { slugify } from "@/lib/text";

type Def = {
  code: string;
  name: string;
  material: string;
  composition: string;
  texture: TextureKind;
  pattern?: PatternKind;
  repeat?: [number, number];
  /** color slug o "color/acento". */
  colors: string[];
  roll: number;
  price: number;
  gsm: number;
  abrasion: number;
  transparency: Transparency;
  stain?: boolean;
  pet?: boolean;
  usage?: FabricUsage;
  shrink: number;
  apps: FabricApplicationId[];
  railroad?: boolean;
  restock: number;
  collection?: string;
  featured?: boolean;
  description: string;
  care: string[];
};

const CARE = {
  lino: ["Lavar a máquina en ciclo delicado a 30 °C", "No usar blanqueador", "Secar a la sombra", "Planchar húmedo a temperatura media"],
  algodon: ["Lavar a máquina a 40 °C", "No usar blanqueador con cloro", "Secadora a baja temperatura", "Planchar a temperatura media"],
  tapiz: ["Aspirar regularmente con boquilla suave", "Limpiar manchas con paño húmedo sin frotar", "Limpieza profunda en seco profesional", "Evitar exposición solar directa prolongada"],
  lavable: ["Fundas removibles lavables a 30 °C", "Secar extendido", "No usar secadora", "Planchar a baja temperatura por el revés"],
  exterior: ["Limpiar con agua tibia y jabón neutro", "Secar al aire antes de guardar", "Guardar en lugar seco en invierno"],
  visillo: ["Lavar a mano o ciclo delicado a 30 °C", "Colgar húmedo para evitar arrugas", "No retorcer"],
  lana: ["Limpieza en seco recomendada", "Ventilar al aire libre", "Cepillar suavemente en dirección del pelo"],
};

const defs: Def[] = [
  { code: "LIN-101", name: "Lino Lavado Toscana", material: "lino", composition: "100 % lino", texture: "lino", colors: ["crudo", "arena", "blanco", "salvia", "verde-oliva", "terracota", "carbon"], roll: 280, price: 24900, gsm: 190, abrasion: 12000, transparency: "semitransparente", shrink: 0.04, apps: ["cortinas", "manteles", "cojines", "sabanas"], railroad: true, restock: 21, collection: "mediterranea", featured: true, description: "Lino de lavado suave con arrugas naturales y caída fluida. Filtra la luz con calidez.", care: CARE.lino },
  { code: "LIN-102", name: "Lino Belga Natural", material: "lino", composition: "100 % lino", texture: "lino", colors: ["lino-natural", "marfil", "gris-piedra", "musgo", "chocolate"], roll: 150, price: 29900, gsm: 260, abrasion: 25000, transparency: "opaco", shrink: 0.03, apps: ["cortinas", "cojines", "fundas", "manteles", "tapiceria"], restock: 30, collection: "natural", featured: true, description: "Lino de trama firme y tono natural, apto para tapicería de uso moderado.", care: CARE.lino },
  { code: "LIN-103", name: "Gasa de Lino Brisa", material: "lino", composition: "100 % lino", texture: "gasa", colors: ["blanco", "marfil", "crudo", "arena", "gris-perla"], roll: 300, price: 19900, gsm: 110, abrasion: 5000, transparency: "translucido", shrink: 0.04, apps: ["visillos", "cortinas"], railroad: true, restock: 21, collection: "minimalista", description: "Gasa liviana de lino con trama abierta. Ideal para visillos con luz difusa.", care: CARE.visillo },
  { code: "LIN-104", name: "Lino Rústico Espiga", material: "lino", composition: "100 % lino", texture: "lino", pattern: "espiga", repeat: [2, 2], colors: ["crudo", "carbon", "ocre"], roll: 150, price: 27900, gsm: 300, abrasion: 28000, transparency: "opaco", shrink: 0.03, apps: ["cojines", "fundas", "tapiceria", "manteles"], restock: 30, collection: "campestre", description: "Tejido en espiga de lino grueso con textura visible y carácter artesanal.", care: CARE.tapiz },
  { code: "LIN-105", name: "Lino Raya Costera", material: "lino-algodon", composition: "55 % lino, 45 % algodón", texture: "lino", pattern: "rayas", repeat: [0, 6], colors: ["crudo/azul-petroleo", "crudo/terracota", "crudo/verde-oliva"], roll: 150, price: 22900, gsm: 210, abrasion: 15000, transparency: "opaco", shrink: 0.03, apps: ["manteles", "cojines", "cortinas"], restock: 21, collection: "mediterranea", description: "Raya clásica de inspiración marinera sobre base de lino y algodón.", care: CARE.lino },
  { code: "ALG-201", name: "Percal 300 Hilos", material: "algodon", composition: "100 % algodón, 300 hilos", texture: "percal", colors: ["blanco", "marfil", "gris-perla", "azul-niebla", "salvia", "rosa-empolvado"], roll: 280, price: 14900, gsm: 120, abrasion: 8000, transparency: "semitransparente", shrink: 0.03, apps: ["sabanas"], railroad: true, restock: 14, collection: "natural", featured: true, description: "Percal de tacto fresco y mate, de trama cerrada y gran durabilidad.", care: CARE.algodon },
  { code: "ALG-202", name: "Satén de Algodón 400 Hilos", material: "algodon", composition: "100 % algodón, 400 hilos", texture: "saten", colors: ["blanco", "marfil", "gris-piedra", "carbon"], roll: 280, price: 19900, gsm: 135, abrasion: 8000, transparency: "opaco", shrink: 0.02, apps: ["sabanas", "manteles"], railroad: true, restock: 14, collection: "clasica", description: "Satén con brillo sutil y caída suave, de tacto sedoso.", care: CARE.algodon },
  { code: "ALG-203", name: "Algodón Lavado Nube", material: "algodon", composition: "100 % algodón", texture: "algodon", colors: ["blanco", "arena", "salvia", "azul-niebla", "malva"], roll: 260, price: 16900, gsm: 140, abrasion: 9000, transparency: "semitransparente", shrink: 0.04, apps: ["sabanas", "cojines", "manteles"], railroad: true, restock: 14, collection: "minimalista", description: "Algodón prelavado con textura relajada y tacto muy suave.", care: CARE.algodon },
  { code: "ALG-204", name: "Canvas Taller", material: "algodon", composition: "100 % algodón", texture: "lona", colors: ["crudo", "arena", "verde-oliva", "mostaza", "indigo", "carbon"], roll: 150, price: 15900, gsm: 340, abrasion: 30000, transparency: "opaco", shrink: 0.03, apps: ["cojines", "fundas", "tapiceria", "cortinas"], restock: 14, collection: "contemporanea", description: "Lona de algodón de trama firme, versátil y resistente.", care: CARE.lavable },
  { code: "ALG-205", name: "Cuadrillé Campo", material: "algodon", composition: "100 % algodón", texture: "algodon", pattern: "cuadros", repeat: [4, 4], colors: ["crudo/burdeos", "crudo/verde-oliva", "crudo/indigo"], roll: 150, price: 13900, gsm: 180, abrasion: 12000, transparency: "opaco", shrink: 0.03, apps: ["manteles", "cojines", "cortinas", "sabanas"], restock: 21, collection: "campestre", description: "Cuadrillé teñido en hilo, el clásico de la mesa de campo.", care: CARE.algodon },
  { code: "ALG-206", name: "Floral Huerto", material: "algodon", composition: "100 % algodón", texture: "algodon", pattern: "floral", repeat: [64, 70], colors: ["crudo/salvia", "crudo/rosa-empolvado", "crudo/ocre"], roll: 145, price: 17900, gsm: 170, abrasion: 10000, transparency: "opaco", shrink: 0.03, apps: ["cortinas", "cojines", "manteles"], restock: 30, collection: "campestre", description: "Estampado botánico de trazo suave inspirado en huertos de verano.", care: CARE.algodon },
  { code: "ALG-207", name: "Blackout Térmico Sombra", material: "poliester", composition: "70 % poliéster, 30 % algodón", texture: "blackout", colors: ["blanco", "marfil", "arena", "gris-perla", "gris-piedra", "carbon"], roll: 280, price: 18900, gsm: 320, abrasion: 15000, transparency: "blackout", shrink: 0.01, apps: ["cortinas"], railroad: true, restock: 14, collection: "contemporanea", description: "Tela de tres capas que bloquea la luz y ayuda a aislar el ambiente.", care: CARE.lavable },
  { code: "ALG-208", name: "Damasco Real", material: "algodon", composition: "100 % algodón", texture: "jacquard", pattern: "damasco", repeat: [32, 32], colors: ["blanco", "marfil", "gris-perla"], roll: 280, price: 21900, gsm: 230, abrasion: 15000, transparency: "opaco", shrink: 0.02, apps: ["manteles"], railroad: true, restock: 30, collection: "clasica", description: "Jacquard de algodón con motivo de damasco tejido.", care: CARE.algodon },
  { code: "TER-301", name: "Terciopelo Milano", material: "algodon", composition: "100 % algodón", texture: "terciopelo", colors: ["verde-oliva", "terracota", "mostaza", "azul-petroleo", "burdeos", "rosa-empolvado", "carbon"], roll: 140, price: 32900, gsm: 380, abrasion: 40000, transparency: "opaco", shrink: 0.02, apps: ["tapiceria", "cojines", "cortinas", "fundas"], restock: 30, collection: "clasica", featured: true, description: "Terciopelo de algodón con pelo corto y color profundo.", care: CARE.tapiz },
  { code: "TER-302", name: "Terciopelo Lavable Siena", material: "poliester", composition: "100 % poliéster", texture: "terciopelo", colors: ["arena", "taupe", "eucalipto", "oxido", "indigo", "chocolate"], roll: 140, price: 27900, gsm: 360, abrasion: 60000, transparency: "opaco", stain: true, pet: true, shrink: 0.01, apps: ["tapiceria", "cojines", "fundas"], restock: 21, collection: "contemporanea", description: "Terciopelo técnico de fácil limpieza para uso intensivo.", care: CARE.tapiz },
  { code: "BOU-401", name: "Bouclé Nube", material: "poliester", composition: "80 % poliéster, 20 % lana", texture: "boucle", colors: ["marfil", "crudo", "arena", "gris-perla"], roll: 140, price: 34900, gsm: 520, abrasion: 35000, transparency: "opaco", shrink: 0.01, apps: ["tapiceria", "cojines"], restock: 30, collection: "minimalista", featured: true, description: "Bouclé de rizo redondo y volumen suave.", care: CARE.tapiz },
  { code: "BOU-402", name: "Bouclé Andes", material: "lana", composition: "60 % lana, 40 % poliéster", texture: "boucle", colors: ["crudo", "taupe", "musgo", "chocolate"], roll: 140, price: 39900, gsm: 610, abrasion: 40000, transparency: "opaco", shrink: 0.01, apps: ["tapiceria", "cojines"], restock: 45, collection: "natural", description: "Bouclé grueso con lana, de aspecto artesanal.", care: CARE.lana },
  { code: "CHE-501", name: "Chenilla Valle", material: "poliester", composition: "85 % poliéster, 15 % algodón", texture: "chenilla", colors: ["arena", "gris-piedra", "salvia", "terracota", "azul-niebla", "carbon"], roll: 140, price: 24900, gsm: 450, abrasion: 45000, transparency: "opaco", stain: true, shrink: 0.01, apps: ["tapiceria", "fundas", "cojines"], restock: 21, collection: "contemporanea", featured: true, description: "Chenilla suave de tacto aterciopelado y alta resistencia.", care: CARE.tapiz },
  { code: "CHE-502", name: "Chenilla Jacquard Atlas", material: "poliester", composition: "70 % poliéster, 30 % algodón", texture: "chenilla", pattern: "geometrico", repeat: [18, 14], colors: ["crudo/ocre", "crudo/verde-oliva", "crudo/indigo"], roll: 140, price: 28900, gsm: 480, abrasion: 40000, transparency: "opaco", shrink: 0.01, apps: ["tapiceria", "cojines"], restock: 30, collection: "contemporanea", description: "Chenilla con dibujo geométrico tejido en relieve.", care: CARE.tapiz },
  { code: "ANT-601", name: "Easy Clean Tierra", material: "poliester", composition: "100 % poliéster con acabado repelente", texture: "chenilla", colors: ["arena", "taupe", "gris-piedra", "musgo", "terracota", "carbon"], roll: 140, price: 26900, gsm: 430, abrasion: 80000, transparency: "opaco", stain: true, pet: true, shrink: 0.01, apps: ["tapiceria", "fundas", "cojines"], restock: 21, collection: "natural", featured: true, description: "Tela de fácil limpieza: los líquidos tardan en penetrar y se retiran con paño húmedo.", care: CARE.tapiz },
  { code: "ANT-602", name: "Pet Tech Microtrama", material: "poliester", composition: "100 % poliéster microfibra", texture: "algodon", colors: ["crudo", "gris-perla", "salvia", "azul-petroleo", "chocolate"], roll: 140, price: 25900, gsm: 400, abrasion: 100000, transparency: "opaco", stain: true, pet: true, shrink: 0.01, apps: ["tapiceria", "fundas"], restock: 21, collection: "contemporanea", description: "Microtrama muy cerrada que dificulta enganches de uñas y acumulación de pelos.", care: CARE.tapiz },
  { code: "ANT-603", name: "Lino Prisma Antimanchas", material: "lino-algodon", composition: "50 % lino, 50 % poliéster con acabado repelente", texture: "lino", colors: ["marfil", "arena", "verde-oliva", "azul-niebla"], roll: 150, price: 23900, gsm: 280, abrasion: 30000, transparency: "opaco", stain: true, shrink: 0.02, apps: ["fundas", "cojines", "manteles", "tapiceria"], restock: 21, collection: "mediterranea", description: "Aspecto de lino con acabado de fácil limpieza.", care: CARE.lavable },
  { code: "EXT-701", name: "Solar Acrílico Exterior", material: "acrilico", composition: "100 % acrílico teñido en masa", texture: "lona", colors: ["crudo", "arena", "terracota", "azul-petroleo", "verde-oliva", "carbon"], roll: 140, price: 29900, gsm: 300, abrasion: 50000, transparency: "opaco", stain: true, usage: "exterior", shrink: 0.01, apps: ["cojines", "fundas", "tapiceria"], restock: 30, collection: "estacional", featured: true, description: "Tela para exteriores con buena solidez a la luz y secado rápido.", care: CARE.exterior },
  { code: "EXT-702", name: "Raya Náutica Exterior", material: "acrilico", composition: "100 % acrílico teñido en masa", texture: "lona", pattern: "rayas", repeat: [0, 10], colors: ["blanco/indigo", "crudo/terracota"], roll: 140, price: 31900, gsm: 300, abrasion: 50000, transparency: "opaco", stain: true, usage: "exterior", shrink: 0.01, apps: ["cojines", "fundas"], restock: 30, collection: "estacional", description: "Raya ancha para terrazas y quinchos.", care: CARE.exterior },
  { code: "EXT-703", name: "Lona Exterior Bahía", material: "poliester", composition: "100 % poliéster", texture: "lona", colors: ["blanco", "arena", "gris-piedra"], roll: 280, price: 16900, gsm: 220, abrasion: 20000, transparency: "semitransparente", usage: "mixto", shrink: 0.01, apps: ["cortinas"], railroad: true, restock: 21, collection: "estacional", description: "Lona liviana para cortinas de terraza y pérgolas.", care: CARE.exterior },
  { code: "VIS-801", name: "Voile Niebla", material: "poliester", composition: "100 % poliéster", texture: "gasa", colors: ["blanco", "marfil", "crudo", "gris-perla"], roll: 300, price: 9900, gsm: 70, abrasion: 3000, transparency: "translucido", shrink: 0.01, apps: ["visillos"], railroad: true, restock: 14, collection: "minimalista", description: "Voile liviano y translúcido, fácil de lavar.", care: CARE.visillo },
  { code: "VIS-802", name: "Visillo Bruma", material: "poliester", composition: "70 % poliéster, 30 % lino", texture: "gasa", colors: ["blanco", "arena", "gris-piedra", "salvia"], roll: 300, price: 12900, gsm: 95, abrasion: 4000, transparency: "translucido", shrink: 0.02, apps: ["visillos", "cortinas"], railroad: true, restock: 14, collection: "natural", description: "Visillo con aspecto de lino y trama irregular.", care: CARE.visillo },
  { code: "LAN-901", name: "Tweed Patagonia", material: "lana", composition: "80 % lana, 20 % poliamida", texture: "tweed", colors: ["gris-piedra", "musgo", "chocolate", "terracota"], roll: 140, price: 36900, gsm: 480, abrasion: 50000, transparency: "opaco", shrink: 0.02, apps: ["tapiceria", "cojines"], restock: 45, collection: "estacional", description: "Tweed jaspeado de lana con abrigo visual para el invierno.", care: CARE.lana },
  { code: "ALG-209", name: "Franela Invierno", material: "algodon", composition: "100 % algodón perchado", texture: "algodon", colors: ["gris-perla", "azul-niebla", "burdeos", "crudo"], roll: 240, price: 15900, gsm: 170, abrasion: 8000, transparency: "opaco", shrink: 0.05, apps: ["sabanas"], railroad: true, restock: 21, collection: "estacional", description: "Franela perchada, cálida al tacto para las noches frías.", care: CARE.algodon },
  { code: "JAC-210", name: "Jacquard Nórdico", material: "algodon", composition: "60 % algodón, 40 % poliéster", texture: "jacquard", pattern: "geometrico", repeat: [12, 12], colors: ["crudo/carbon", "crudo/mostaza", "crudo/salvia"], roll: 140, price: 22900, gsm: 350, abrasion: 30000, transparency: "opaco", shrink: 0.02, apps: ["cojines", "tapiceria", "cortinas"], restock: 30, collection: "contemporanea", description: "Jacquard de dibujo geométrico pequeño, gráfico y versátil.", care: CARE.tapiz },
  { code: "IKA-211", name: "Ikat Andino", material: "algodon", composition: "100 % algodón", texture: "algodon", pattern: "ikat", repeat: [24, 30], colors: ["crudo/indigo", "crudo/terracota", "crudo/mostaza"], roll: 145, price: 19900, gsm: 200, abrasion: 15000, transparency: "opaco", shrink: 0.03, apps: ["cojines", "cortinas", "manteles"], restock: 30, collection: "mediterranea", description: "Ikat de contornos difusos con espíritu artesanal.", care: CARE.algodon },
  { code: "MES-212", name: "Mesa Diaria Lino Algodón", material: "lino-algodon", composition: "45 % lino, 55 % algodón con acabado repelente", texture: "lino", colors: ["blanco", "crudo", "salvia", "azul-niebla", "terracota", "mostaza"], roll: 280, price: 18900, gsm: 210, abrasion: 15000, transparency: "opaco", stain: true, shrink: 0.02, apps: ["manteles", "cojines"], railroad: true, restock: 14, collection: "natural", featured: true, description: "Tela para uso diario en la mesa, con acabado que facilita retirar derrames.", care: CARE.algodon },
  { code: "PAN-213", name: "Panamá Algodón", material: "algodon", composition: "100 % algodón", texture: "algodon", colors: ["blanco", "crudo", "arena", "salvia", "gris-piedra"], roll: 280, price: 13900, gsm: 230, abrasion: 15000, transparency: "opaco", shrink: 0.03, apps: ["cortinas", "manteles", "cojines"], railroad: true, restock: 14, collection: "natural", description: "Tejido panamá de trama visible, noble y fácil de confeccionar.", care: CARE.algodon },
  { code: "TER-303", name: "Terciopelo Roma Cortina", material: "poliester", composition: "100 % poliéster", texture: "terciopelo", colors: ["verde-oliva", "mostaza", "azul-petroleo", "rosa-empolvado", "gris-piedra"], roll: 280, price: 26900, gsm: 290, abrasion: 20000, transparency: "opaco", shrink: 0.01, apps: ["cortinas"], railroad: true, restock: 21, collection: "clasica", description: "Terciopelo liviano en rollo ancho, pensado para cortinas sin costuras.", care: CARE.tapiz },
  { code: "BLK-214", name: "Blackout Lino Look Noche", material: "poliester", composition: "100 % poliéster", texture: "blackout", colors: ["crudo", "arena", "gris-piedra", "carbon"], roll: 280, price: 21900, gsm: 340, abrasion: 15000, transparency: "blackout", shrink: 0.01, apps: ["cortinas"], railroad: true, restock: 14, collection: "natural", description: "Blackout con cara de aspecto lino para dormitorios.", care: CARE.lavable },
  { code: "SAT-215", name: "Satén Hotelero", material: "algodon", composition: "60 % algodón, 40 % poliéster", texture: "saten", colors: ["blanco", "marfil"], roll: 280, price: 12900, gsm: 150, abrasion: 12000, transparency: "opaco", shrink: 0.02, apps: ["sabanas", "manteles"], railroad: true, restock: 7, collection: "clasica", description: "Satén de mezcla para uso intensivo y lavado industrial.", care: CARE.algodon },
  { code: "SAR-216", name: "Sarga Eventos", material: "poliester", composition: "100 % poliéster", texture: "algodon", colors: ["blanco", "marfil", "arena", "carbon", "negro"], roll: 300, price: 9900, gsm: 200, abrasion: 20000, transparency: "opaco", stain: true, shrink: 0.01, apps: ["manteles"], railroad: true, restock: 7, collection: "clasica", description: "Sarga de poliéster para mantelería de eventos, estable al lavado.", care: CARE.lavable },
  { code: "GAB-217", name: "Gabardina Tapiz Firme", material: "poliester", composition: "65 % poliéster, 35 % algodón", texture: "algodon", colors: ["crudo", "gris-perla", "eucalipto", "indigo", "chocolate"], roll: 150, price: 17900, gsm: 320, abrasion: 50000, transparency: "opaco", pet: true, shrink: 0.01, apps: ["tapiceria", "fundas"], restock: 21, collection: "contemporanea", description: "Gabardina de trama diagonal, firme y de bajo mantenimiento.", care: CARE.lavable },
  { code: "LIN-106", name: "Lino Envejecido Pesado", material: "lino", composition: "100 % lino", texture: "lino", colors: ["lino-natural", "taupe", "salvia", "carbon"], roll: 280, price: 33900, gsm: 340, abrasion: 30000, transparency: "opaco", shrink: 0.04, apps: ["fundas", "tapiceria", "cojines", "cortinas"], railroad: true, restock: 30, collection: "natural", description: "Lino grueso con lavado a la piedra y aspecto vivido.", care: CARE.lino },
  { code: "PUN-218", name: "Punto Elástico Ajuste", material: "poliester", composition: "92 % poliéster, 8 % elastano", texture: "punto", colors: ["arena", "gris-perla", "carbon", "salvia", "indigo"], roll: 160, price: 14900, gsm: 260, abrasion: 20000, transparency: "opaco", shrink: 0.01, apps: ["fundas"], restock: 14, collection: "contemporanea", description: "Punto con elastano que se adapta a la forma del mueble.", care: CARE.lavable },
];

export function buildFabrics(createdAt: string): Fabric[] {
  return defs.map((d) => {
    const id = `fab_${d.code.toLowerCase()}`;
    return {
      id,
      slug: slugify(d.name),
      code: d.code,
      name: d.name,
      materialId: d.material,
      composition: d.composition,
      collectionId: d.collection ? `col_${d.collection}` : undefined,
      texture: d.texture,
      pattern: d.pattern ?? "liso",
      patternRepeat: d.repeat ? { verticalCm: d.repeat[0], horizontalCm: d.repeat[1] } : undefined,
      variants: d.colors.map((c, i) => {
        const [base, accent] = c.split("/") as [string, string | undefined];
        const named = accent ?? base;
        return {
          id: `${id}_${named}`,
          fabricId: id,
          colorId: colorId(named),
          name: accent ? `${labelOf(base)} con ${labelOf(accent).toLowerCase()}` : labelOf(base),
          hex: colorHex(base),
          accentHex: accent ? colorHex(accent) : undefined,
          availability: i === d.colors.length - 1 && d.colors.length > 4 ? "low_stock" : "in_stock",
        };
      }),
      rollWidthCm: d.roll,
      pricePerMeter: d.price,
      weightGsm: d.gsm,
      abrasionCycles: d.abrasion,
      transparency: d.transparency,
      stainResistant: d.stain ?? false,
      petFriendly: d.pet ?? false,
      usage: d.usage ?? "interior",
      care: d.care,
      shrinkage: d.shrink,
      applications: d.apps,
      sampleAvailable: true,
      restockDays: d.restock,
      railroadable: d.railroad ?? false,
      description: d.description,
      reorderPointM: d.roll >= 280 ? 30 : 20,
      photos: [],
      featured: d.featured ?? false,
      active: true,
      createdAt,
    };
  });
}

import { COLOR_DEFS } from "./attributes";
function labelOf(slug: string): string {
  return COLOR_DEFS.find((c) => c[0] === slug)?.[1] ?? slug;
}

export const fabId = (code: string) => `fab_${code.toLowerCase()}`;
export const fabVar = (code: string, color: string) => `${fabId(code)}_${color}`;
