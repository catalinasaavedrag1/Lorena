import type { Attribute, AttributeValue } from "@/domain";

type ValueDef = [slug: string, label: string, hex?: string, synonyms?: string[]];

function values(attributeId: string, defs: ValueDef[]): AttributeValue[] {
  return defs.map(([slug, label, hex, synonyms], i) => ({
    id: `${attributeId}:${slug}`,
    attributeId,
    slug,
    label,
    hex,
    synonyms,
    order: i,
  }));
}

/** Paleta maestra de colores: compartida por productos y telas. */
export const COLOR_DEFS: ValueDef[] = [
  ["blanco", "Blanco", "#F6F3EC", ["blanca", "white"]],
  ["marfil", "Marfil", "#EDE5D3", ["hueso", "off white", "crema"]],
  ["crudo", "Crudo", "#E3D8C2", ["natural", "beige", "ecru"]],
  ["arena", "Arena", "#D4C1A9", ["beige", "beis", "tostado"]],
  ["lino-natural", "Lino natural", "#C8B597", ["natural", "beige", "lino"]],
  ["taupe", "Taupe", "#A49584", ["topo", "gris pardo"]],
  ["gris-perla", "Gris perla", "#CCCAC2", ["gris", "gris claro"]],
  ["gris-piedra", "Gris piedra", "#8F8C83", ["gris", "piedra"]],
  ["carbon", "Carbón", "#45473E", ["gris oscuro", "grafito", "antracita"]],
  ["verde-oliva", "Verde oliva", "#7B8266", ["verde", "oliva", "olivo"]],
  ["salvia", "Salvia", "#A5AF96", ["verde", "verde claro", "menta"]],
  ["eucalipto", "Eucalipto", "#6F8A7F", ["verde", "verde azulado"]],
  ["musgo", "Musgo", "#5C6343", ["verde", "verde oscuro"]],
  ["terracota", "Terracota", "#B97860", ["ladrillo", "teja", "naranja", "naranjo"]],
  ["oxido", "Óxido", "#9A5236", ["cobre", "naranja", "rojizo"]],
  ["mostaza", "Mostaza", "#C49A42", ["amarillo", "ocre"]],
  ["ocre", "Ocre", "#B48743", ["amarillo", "dorado", "mostaza"]],
  ["rosa-empolvado", "Rosa empolvado", "#D8B2A2", ["rosa", "rosado", "palo rosa"]],
  ["malva", "Malva", "#A28C95", ["lila", "morado", "lavanda"]],
  ["azul-niebla", "Azul niebla", "#A9B8BE", ["azul", "celeste", "gris azulado"]],
  ["azul-petroleo", "Azul petróleo", "#3F5F66", ["azul", "petroleo", "turquesa oscuro"]],
  ["indigo", "Índigo", "#3D4A69", ["azul", "azul marino", "navy"]],
  ["chocolate", "Chocolate", "#5E4637", ["café", "marrón", "cafe"]],
  ["burdeos", "Burdeos", "#6E3035", ["rojo", "vino", "granate"]],
  ["negro", "Negro", "#2D2D2A", ["negra"]],
];

export const SIZE_DEFS: ValueDef[] = [
  ["plaza", "1 plaza (90 × 190)"],
  ["plaza-y-media", "1½ plaza (105 × 200)"],
  ["dos-plazas", "2 plazas (150 × 200)"],
  ["queen", "Queen (160 × 200)"],
  ["king", "King (180 × 200)"],
  ["super-king", "Super King (200 × 200)"],
  ["funda-50x70", "50 × 70 cm"],
  ["funda-50x90", "50 × 90 cm"],
  ["funda-65x65", "65 × 65 cm (europea)"],
  ["manta-130x170", "130 × 170 cm"],
  ["manta-150x200", "150 × 200 cm"],
  ["mantel-140x140", "140 × 140 cm"],
  ["mantel-150x200", "150 × 200 cm"],
  ["mantel-150x250", "150 × 250 cm"],
  ["mantel-160x300", "160 × 300 cm"],
  ["mantel-r180", "Redondo Ø 180 cm"],
  ["mantel-r240", "Redondo Ø 240 cm"],
  ["mantel-ov160x240", "Ovalado 160 × 240 cm"],
  ["mantel-300x300", "300 × 300 cm"],
  ["servilleta-45", "45 × 45 cm"],
  ["individual-35x50", "35 × 50 cm"],
  ["camino-40x150", "40 × 150 cm"],
  ["camino-40x220", "40 × 220 cm"],
  ["cojin-45", "45 × 45 cm"],
  ["cojin-50", "50 × 50 cm"],
  ["cojin-60", "60 × 60 cm"],
  ["cojin-30x50", "30 × 50 cm"],
  ["cojin-40x60", "40 × 60 cm"],
  ["cojin-r40", "Redondo Ø 40 cm"],
  ["cilindro-20x50", "Cilindro Ø 20 × 50 cm"],
  ["cortina-140x160", "140 × 160 cm"],
  ["cortina-140x220", "140 × 220 cm"],
  ["cortina-140x250", "140 × 250 cm"],
  ["cortina-280x250", "280 × 250 cm"],
  ["barra-160", "160 cm"],
  ["barra-200", "200 cm"],
  ["barra-240", "240 cm"],
  ["barra-300", "300 cm"],
  ["sofa-2c", "Sofá 2 cuerpos (hasta 180 cm)"],
  ["sofa-3c", "Sofá 3 cuerpos (hasta 230 cm)"],
  ["sillon-1c", "Sillón (hasta 100 cm)"],
  ["silla-std", "Silla estándar"],
  ["unica", "Medida única"],
];

export const STYLE_DEFS: ValueDef[] = [
  ["nordico", "Nórdico"],
  ["bohemio", "Bohemio"],
  ["rustico", "Rústico"],
  ["romantico", "Romántico"],
  ["moderno", "Moderno"],
  ["tradicional", "Tradicional"],
  ["costero", "Costero"],
];

export const MAKE_DEFS: ValueDef[] = [
  ["onda-perfecta", "Onda perfecta"],
  ["pliegue-frances", "Pliegue francés"],
  ["argollas", "Argollas"],
  ["presillas", "Presillas"],
  ["cinta-fruncidora", "Cinta fruncidora"],
  ["dobladillo-doble", "Dobladillo doble"],
  ["vainilla", "Vainilla"],
  ["vivo", "Vivo perimetral"],
  ["flecos", "Flecos"],
  ["acolchado", "Acolchado"],
  ["cremallera", "Cierre oculto"],
  ["ajuste-elastico", "Ajuste elástico"],
];

export function buildAttributes(): Attribute[] {
  return [
    {
      id: "color",
      slug: "color",
      name: "Color",
      kind: "color",
      filterable: true,
      description: "Paleta maestra compartida por productos y telas.",
      order: 0,
      values: values("color", COLOR_DEFS),
    },
    {
      id: "medida",
      slug: "medida",
      name: "Medida",
      kind: "select",
      filterable: true,
      description: "Medidas estándar. Las dimensiones pueden variar entre fabricantes.",
      order: 1,
      values: values("medida", SIZE_DEFS),
    },
    { id: "estilo", slug: "estilo", name: "Estilo", kind: "multiselect", filterable: true, order: 2, values: values("estilo", STYLE_DEFS) },
    {
      id: "confeccion",
      slug: "tipo-de-confeccion",
      name: "Tipo de confección",
      kind: "multiselect",
      filterable: true,
      order: 3,
      values: values("confeccion", MAKE_DEFS),
    },
  ];
}

export const colorId = (slug: string) => `color:${slug}`;
export const sizeId = (slug: string) => `medida:${slug}`;
export const styleId = (slug: string) => `estilo:${slug}`;
export const makeId = (slug: string) => `confeccion:${slug}`;
export const colorHex = (slug: string): string => COLOR_DEFS.find((c) => c[0] === slug)?.[2] ?? "#CCCCCC";
