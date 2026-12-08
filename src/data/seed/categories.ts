import type { Category, FabricFilter, ProductRender } from "@/domain";
import { colorHex } from "./attributes";

type Def = {
  slug: string;
  name: string;
  description: string;
  render: ProductRender;
  color: string;
  kind?: Category["kind"];
  fabricFilter?: FabricFilter;
  configuratorId?: Category["configuratorId"];
  children?: Def[];
};

const tree: Def[] = [
  {
    slug: "dormitorio",
    name: "Dormitorio",
    description: "Ropa de cama de fibras naturales, capas suaves y respaldos tapizados para descansar mejor.",
    render: "bed-set",
    color: "crudo",
    children: [
      { slug: "sabanas", name: "Sábanas", description: "Juegos de sábanas de percal, satén y lino.", render: "folded-stack", color: "blanco" },
      { slug: "juegos-de-cama", name: "Juegos de cama", description: "Sets completos coordinados.", render: "bed-set", color: "lino-natural" },
      { slug: "sabanas-ajustables", name: "Sábanas ajustables", description: "Con elástico perimetral para colchones de distintas alturas.", render: "folded-stack", color: "gris-perla" },
      { slug: "sabanas-superiores", name: "Sábanas superiores", description: "Con terminaciones de vainilla y vivo.", render: "folded-stack", color: "marfil" },
      { slug: "fundas-de-almohada", name: "Fundas de almohada", description: "Pares y fundas europeas.", render: "pillowcase", color: "salvia" },
      { slug: "cubrecamas", name: "Cubrecamas", description: "Capas ligeras acolchadas.", render: "quilt", color: "arena" },
      { slug: "quilts", name: "Quilts", description: "Quilts de algodón con pespuntes.", render: "quilt", color: "azul-niebla" },
      { slug: "plumones", name: "Plumones", description: "Rellenos para cada estación.", render: "duvet", color: "blanco" },
      { slug: "fundas-de-plumon", name: "Fundas de plumón", description: "Fundas lavables con cierre de botones.", render: "duvet", color: "terracota" },
      { slug: "mantas-de-cama", name: "Mantas", description: "Mantas para los pies de la cama.", render: "throw", color: "taupe" },
      { slug: "pieceras", name: "Pieceras", description: "Caminos de cama decorativos.", render: "bed-runner", color: "verde-oliva" },
      { slug: "respaldos-de-cama", name: "Respaldos de cama", description: "Respaldos tapizados estándar y a medida.", render: "headboard", color: "salvia" },
    ],
  },
  {
    slug: "manteleria",
    name: "Mantelería",
    description: "Manteles, caminos y servilletas para la mesa de todos los días y las grandes ocasiones.",
    render: "tablecloth",
    color: "crudo",
    children: [
      { slug: "manteles-estandar", name: "Manteles estándar", description: "Medidas listas para usar.", render: "tablecloth", color: "blanco" },
      { slug: "manteles-a-medida", name: "Manteles a medida", description: "Confeccionados según tu mesa.", render: "tablecloth", color: "salvia", configuratorId: "manteles" },
      { slug: "manteles-rectangulares", name: "Manteles rectangulares", description: "Para mesas rectangulares.", render: "tablecloth", color: "lino-natural" },
      { slug: "manteles-cuadrados", name: "Manteles cuadrados", description: "Para mesas cuadradas.", render: "tablecloth", color: "terracota" },
      { slug: "manteles-redondos", name: "Manteles redondos", description: "Para mesas redondas.", render: "tablecloth-round", color: "marfil" },
      { slug: "manteles-ovalados", name: "Manteles ovalados", description: "Para mesas ovaladas.", render: "tablecloth", color: "arena" },
      { slug: "individuales", name: "Individuales", description: "Sets de individuales.", render: "placemat", color: "verde-oliva" },
      { slug: "caminos-de-mesa", name: "Caminos de mesa", description: "Caminos con flecos y dobladillos.", render: "runner", color: "mostaza" },
      { slug: "servilletas", name: "Servilletas", description: "Sets de servilletas.", render: "napkin", color: "rosa-empolvado" },
      { slug: "manteleria-para-eventos", name: "Mantelería para eventos", description: "Formatos amplios y servilletas por volumen.", render: "tablecloth-round", color: "blanco" },
      { slug: "manteleria-corporativa", name: "Mantelería corporativa", description: "Bordados y proyectos para empresas.", render: "napkin", color: "carbon" },
    ],
  },
  {
    slug: "cortinas",
    name: "Cortinas",
    description: "Luz filtrada, privacidad y calidez. Cortinas estándar, a medida, rieles y accesorios.",
    render: "curtain",
    color: "lino-natural",
    children: [
      { slug: "cortinas-estandar", name: "Cortinas estándar", description: "Paños listos para instalar.", render: "curtain", color: "crudo" },
      { slug: "cortinas-a-medida", name: "Cortinas a medida", description: "Diseña tus cortinas paso a paso.", render: "curtain", color: "verde-oliva", configuratorId: "cortinas" },
      { slug: "cortinas-de-lino", name: "Cortinas de lino", description: "La caída natural del lino.", render: "curtain", color: "arena" },
      { slug: "cortinas-de-algodon", name: "Cortinas de algodón", description: "Algodones lisos y estampados.", render: "curtain", color: "salvia" },
      { slug: "visillos", name: "Visillos", description: "Telas translúcidas que filtran la luz.", render: "sheer", color: "blanco" },
      { slug: "blackout", name: "Blackout", description: "Oscuridad total para dormitorios.", render: "curtain", color: "gris-piedra" },
      { slug: "cortinas-decorativas", name: "Cortinas decorativas", description: "Terciopelos y estampados.", render: "curtain", color: "terracota" },
      { slug: "barras", name: "Barras", description: "Barras de metal y madera.", render: "rod", color: "negro" },
      { slug: "rieles", name: "Rieles", description: "Rieles para onda perfecta y techo.", render: "rod", color: "gris-perla" },
      { slug: "accesorios-cortinas", name: "Accesorios", description: "Abrazaderas, argollas y ganchos.", render: "rod", color: "lino-natural" },
    ],
  },
  {
    slug: "living",
    name: "Living",
    description: "Cojines, mantas y fundas para renovar el living sin cambiar los muebles.",
    render: "cushion",
    color: "terracota",
    children: [
      { slug: "cojines-decorativos", name: "Cojines decorativos", description: "Con relleno incluido.", render: "cushion", color: "terracota" },
      { slug: "fundas-de-cojines", name: "Fundas de cojines", description: "Solo funda, con cierre oculto.", render: "cushion", color: "verde-oliva" },
      { slug: "mantas", name: "Mantas", description: "Mantas tejidas y de chenilla.", render: "throw", color: "mostaza" },
      { slug: "fundas-de-sofa", name: "Fundas de sofá", description: "Fundas estándar y a medida.", render: "sofa-cover", color: "arena" },
      { slug: "cubretapices", name: "Cubretapices", description: "Protegen y renuevan tu sofá.", render: "protector", color: "taupe" },
      { slug: "protectores", name: "Protectores", description: "Protectores para mascotas y uso diario.", render: "protector", color: "gris-piedra" },
      { slug: "fundas-de-sillones", name: "Fundas de sillones", description: "Para sillones y sitiales.", render: "armchair-cover", color: "salvia" },
      { slug: "fundas-de-sillas", name: "Fundas de sillas", description: "Para sillas de comedor.", render: "chair-cover", color: "crudo" },
      { slug: "fundas-personalizadas", name: "Fundas personalizadas", description: "Fundas a la medida de tu mueble.", render: "sofa-cover", color: "eucalipto", configuratorId: "fundas" },
    ],
  },
  {
    slug: "tapiceria",
    name: "Tapicería",
    description: "Retapizado, restauración y cambio de espumas realizados en taller.",
    render: "armchair",
    color: "verde-oliva",
    kind: "services",
    children: [
      { slug: "retapizado-de-sofas", name: "Retapizado de sofás", description: "Sofás de 2, 3 cuerpos y seccionales.", render: "sofa", color: "terracota", kind: "services" },
      { slug: "retapizado-de-sillones", name: "Retapizado de sillones", description: "Sillones individuales.", render: "armchair", color: "mostaza", kind: "services" },
      { slug: "retapizado-de-sitiales", name: "Retapizado de sitiales", description: "Sitiales y bergères.", render: "wingchair", color: "verde-oliva", kind: "services" },
      { slug: "tapizado-de-sillas", name: "Tapizado de sillas", description: "Asientos y sillas completas.", render: "chair", color: "azul-petroleo", kind: "services" },
      { slug: "tapizado-de-respaldos", name: "Respaldos de cama", description: "Tapizado y renovación de respaldos.", render: "headboard", color: "rosa-empolvado", kind: "services" },
      { slug: "cambio-de-espuma", name: "Cambio de espuma", description: "Espumas de alta densidad a medida.", render: "foam", color: "crudo", kind: "services" },
      { slug: "renovacion-de-rellenos", name: "Renovación de rellenos", description: "Plumas, fibras y mezclas.", render: "cushion", color: "marfil", kind: "services" },
      { slug: "reparacion-estructural", name: "Reparación estructural", description: "Bastidores, resortes y uniones.", render: "chair", color: "chocolate", kind: "services" },
      { slug: "restauracion", name: "Restauración de muebles tapizados", description: "Restauración integral.", render: "wingchair", color: "burdeos", kind: "services" },
    ],
  },
  {
    slug: "telas",
    name: "Telas",
    description: "Catálogo maestro de telas para confección, tapicería y compra por metro.",
    render: "fabric-bolt",
    color: "verde-oliva",
    kind: "fabrics",
    children: [
      { slug: "telas-lino", name: "Lino", description: "Linos puros y mezclas.", render: "fabric-bolt", color: "lino-natural", kind: "fabrics", fabricFilter: { materialIds: ["lino", "lino-algodon"] } },
      { slug: "telas-algodon", name: "Algodón", description: "Percales, satenes, lonas y estampados.", render: "fabric-bolt", color: "blanco", kind: "fabrics", fabricFilter: { materialIds: ["algodon"] } },
      { slug: "telas-terciopelo", name: "Terciopelo", description: "Brillo profundo y tacto suave.", render: "fabric-bolt", color: "verde-oliva", kind: "fabrics", fabricFilter: { textures: ["terciopelo"] } },
      { slug: "telas-boucle", name: "Bouclé", description: "Rizos suaves y volumen.", render: "fabric-bolt", color: "marfil", kind: "fabrics", fabricFilter: { textures: ["boucle"] } },
      { slug: "telas-chenilla", name: "Chenilla", description: "Suavidad aterciopelada y resistencia.", render: "fabric-bolt", color: "arena", kind: "fabrics", fabricFilter: { textures: ["chenilla"] } },
      { slug: "telas-antimanchas", name: "Telas antimanchas", description: "Acabados de fácil limpieza.", render: "fabric-bolt", color: "taupe", kind: "fabrics", fabricFilter: { stainResistant: true } },
      { slug: "telas-mascotas", name: "Resistentes a mascotas", description: "Tramas cerradas y alta resistencia.", render: "fabric-bolt", color: "gris-piedra", kind: "fabrics", fabricFilter: { petFriendly: true } },
      { slug: "telas-exterior", name: "Telas para exteriores", description: "Para terrazas y jardines.", render: "fabric-bolt", color: "azul-petroleo", kind: "fabrics", fabricFilter: { usage: ["exterior", "mixto"] } },
      { slug: "telas-blackout", name: "Telas blackout", description: "Bloqueo total de luz.", render: "fabric-bolt", color: "carbon", kind: "fabrics", fabricFilter: { transparency: ["blackout"] } },
      { slug: "telas-visillos", name: "Visillos", description: "Gasas y voiles translúcidos.", render: "fabric-bolt", color: "blanco", kind: "fabrics", fabricFilter: { transparency: ["translucido"] } },
      { slug: "muestras", name: "Muestras", description: "Solicita muestras físicas antes de decidir.", render: "fabric-bolt", color: "terracota", kind: "fabrics", fabricFilter: { samplesOnly: true } },
    ],
  },
];

export function buildCategories(): Category[] {
  const out: Category[] = [];
  const walk = (defs: Def[], parentId: string | null) => {
    defs.forEach((d, i) => {
      const id = `cat_${d.slug}`;
      out.push({
        id,
        slug: d.slug,
        name: d.name,
        parentId,
        kind: d.kind ?? "products",
        description: d.description,
        order: i,
        active: true,
        showInNav: true,
        art: { render: d.render, hex: colorHex(d.color) },
        fabricFilter: d.fabricFilter,
        configuratorId: d.configuratorId,
      });
      if (d.children) walk(d.children, id);
    });
  };
  walk(tree, null);
  return out;
}

export const catId = (slug: string) => `cat_${slug}`;
