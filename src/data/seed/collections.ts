import type { Collection } from "@/domain";
import { colorHex } from "./attributes";

const C = (
  slug: string,
  name: string,
  tagline: string,
  description: string,
  palette: string[],
  roomSlug: string,
  order: number,
  season?: string,
): Collection => ({
  id: `col_${slug}`,
  slug,
  name,
  tagline,
  description,
  palette: palette.map(colorHex),
  roomId: `room_${roomSlug}`,
  season,
  order,
  featured: order < 6,
  active: true,
});

export const COLLECTIONS: Collection[] = [
  C("natural", "Natural", "Fibras nobles, tonos de tierra", "Lino, algodón y lana en su color de origen. Una base serena que se renueva con texturas y capas.", ["lino-natural", "crudo", "taupe", "musgo"], "dormitorio-lino-natural", 0),
  C("mediterranea", "Mediterránea", "Luz de verano y terracota", "Linos lavados, rayas costeras y el calor de la terracota para casas abiertas al sol.", ["blanco", "terracota", "azul-petroleo", "arena"], "dormitorio-mediterraneo", 1),
  C("campestre", "Campestre", "La mesa larga del campo", "Cuadrillés, espigas y flores de huerto. Textiles que invitan a quedarse.", ["crudo", "ocre", "verde-oliva", "burdeos"], "living-campestre", 2),
  C("clasica", "Clásica", "Terciopelos y damascos", "Piezas de oficio con terminaciones a mano: capitoné, vainillas y jacquards tejidos.", ["verde-oliva", "mostaza", "marfil", "burdeos"], "dormitorio-clasico", 3),
  C("contemporanea", "Contemporánea", "Color con intención", "Chenillas resistentes, canvas y geometrías suaves para la vida diaria.", ["arena", "terracota", "carbon", "salvia"], "living-calido", 4),
  C("minimalista", "Minimalista", "Menos, mejor", "Bouclé, gasas y blancos rotos. Volumen y luz con lo esencial.", ["marfil", "gris-perla", "arena", "blanco"], "living-minimal", 5),
  C("estacional", "Estacional", "Terraza y verano 2027", "Telas de exterior, rayas náuticas y capas livianas para la temporada.", ["azul-petroleo", "terracota", "crudo", "arena"], "terraza-verano", 6, "Verano"),
];
