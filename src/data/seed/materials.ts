import type { FabricApplication, Material } from "@/domain";

export const MATERIALS: Material[] = [
  { id: "lino", slug: "lino", name: "Lino", description: "Fibra natural de gran caída, fresca y con textura irregular característica." },
  { id: "algodon", slug: "algodon", name: "Algodón", description: "Suave, transpirable y fácil de lavar. Base de percales, satenes y lonas." },
  { id: "lino-algodon", slug: "lino-algodon", name: "Lino y algodón", description: "Mezcla que combina la textura del lino con la suavidad del algodón." },
  { id: "lana", slug: "lana", name: "Lana", description: "Fibra cálida y resiliente para mantas y tapicería de invierno." },
  { id: "poliester", slug: "poliester", name: "Poliéster", description: "Fibra resistente y estable, usada en telas técnicas y de fácil mantención." },
  { id: "acrilico", slug: "acrilico", name: "Acrílico teñido en masa", description: "Fibra para exteriores con buena resistencia a la luz." },
  { id: "viscosa", slug: "viscosa", name: "Viscosa", description: "Fibra de origen celulósico con brillo y caída suave." },
  { id: "metal", slug: "metal", name: "Metal", description: "Barras, rieles y accesorios metálicos." },
  { id: "madera", slug: "madera", name: "Madera", description: "Barras y argollas de madera." },
  { id: "espuma", slug: "espuma", name: "Espuma y rellenos", description: "Espumas, fibras y plumas para tapicería y cojines." },
];

export const FABRIC_APPLICATIONS: FabricApplication[] = [
  { id: "cortinas", name: "Cortinas", description: "Telas con caída adecuada para paños de cortina." },
  { id: "visillos", name: "Visillos", description: "Telas livianas y translúcidas que filtran la luz." },
  { id: "manteles", name: "Mantelería", description: "Telas lavables y estables para uso en mesa." },
  { id: "sabanas", name: "Ropa de cama", description: "Telas suaves de contacto directo con la piel." },
  { id: "cojines", name: "Cojines", description: "Telas decorativas para cojines y fundas." },
  { id: "fundas", name: "Fundas de muebles", description: "Telas para fundas removibles de sofás y sillas.", minAbrasion: 15000 },
  { id: "tapiceria", name: "Tapicería", description: "Telas de alta resistencia para retapizado.", minAbrasion: 25000 },
];
