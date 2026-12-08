/**
 * Navegación principal derivada de las categorías maestras y del contenido.
 * Es la única fuente para el menú de escritorio, el cajón móvil y el pie.
 */
import type { Db, ProductRender } from "@/domain";
import { categoryHref, childrenOf, configuratorPath } from "./catalog";

export interface NavLink {
  id: string;
  label: string;
  href: string;
  description?: string;
  art?: { render: ProductRender | "room"; hex: string; roomId?: string };
}
export interface NavColumn {
  id: string;
  title: string;
  links: NavLink[];
}
export interface NavNode {
  id: string;
  label: string;
  href: string;
  columns: NavColumn[];
  featured: NavLink[];
}

export function buildNavigation(db: Db): NavNode[] {
  const items = db.content.navigation.filter((n) => n.visible).sort((a, b) => a.order - b.order);
  return items.map((item): NavNode => {
    if (item.kind === "category" && item.categoryId) {
      const cat = db.categories.find((c) => c.id === item.categoryId);
      if (!cat) return { id: item.id, label: item.label, href: item.href ?? "/", columns: [], featured: [] };
      const children = childrenOf(db, cat.id);
      const links = children.map((c) => ({ id: c.id, label: c.name, href: categoryHref(db, c), description: c.description, art: c.art }));
      const custom = links.filter((l) => children.find((c) => c.id === l.id)?.configuratorId);
      const regular = links.filter((l) => !custom.includes(l));
      const half = Math.ceil(regular.length / 2);
      const columns: NavColumn[] = [
        { id: `${item.id}-a`, title: cat.kind === "services" ? "Servicios" : cat.kind === "fabrics" ? "Por uso" : "Productos", links: regular.slice(0, half) },
        { id: `${item.id}-b`, title: cat.kind === "fabrics" ? "Por material" : "Más", links: regular.slice(half) },
      ].filter((c) => c.links.length);
      if (custom.length) columns.push({ id: `${item.id}-c`, title: "Hecho a medida", links: custom });
      const featured: NavLink[] =
        cat.kind === "services"
          ? [
              { id: "f-cotizar", label: "Cotiza tu retapizado", href: "/tapiceria/cotizar", description: "Envía fotos y medidas de tus muebles", art: { render: "wingchair", hex: "#7B8266" } },
              { id: "f-galeria", label: "Antes y después", href: "/tapiceria#galeria", description: "Trabajos de renovación", art: { render: "sofa", hex: "#B97860" } },
            ]
          : cat.kind === "fabrics"
            ? [
                { id: "f-muestras", label: "Pide muestras", href: "/telas/muestras", description: `${db.settings.samples.freeCount} muestras sin costo por solicitud`, art: { render: "fabric-bolt", hex: "#D4C1A9" } },
                { id: "f-comparar", label: "Compara telas", href: "/telas/comparar", description: "Resistencia, composición y usos", art: { render: "fabric-bolt", hex: "#7B8266" } },
              ]
            : [
                ...custom.slice(0, 1).map((l) => ({ ...l, label: l.label, description: "Configura medidas, tela y terminaciones" })),
                ...regular.slice(0, custom.length ? 1 : 2),
              ];
      return { id: item.id, label: item.label, href: categoryHref(db, cat), columns, featured };
    }
    if (item.kind === "configurators") {
      const links = db.configurators
        .filter((c) => c.active)
        .map((c) => ({ id: c.id, label: c.name, href: configuratorPath(db, c.id), description: c.tagline }));
      return {
        id: item.id,
        label: item.label,
        href: item.href ?? "/a-medida",
        columns: [
          { id: "cfg", title: "Configura en línea", links: links.filter((l) => l.id !== "tapiceria") },
          { id: "svc", title: "Servicios", links: [...links.filter((l) => l.id === "tapiceria"), { id: "guias", label: "Guías para medir", href: "/guias", description: "Paso a paso con diagramas" }, { id: "medidas", label: "Mis medidas guardadas", href: "/mi-cuenta/medidas" }] },
        ],
        featured: [
          { id: "f-cortinas", label: "Cortinas a medida", href: configuratorPath(db, "cortinas"), description: "Precio al instante según tu ventana", art: { render: "curtain", hex: "#D4C1A9" } },
          { id: "f-manteles", label: "Manteles a medida", href: configuratorPath(db, "manteles"), description: "Cualquier forma y caída", art: { render: "tablecloth", hex: "#7B8266" } },
        ],
      };
    }
    if (item.kind === "inspiration") {
      const rooms = db.rooms.filter((r) => r.active).sort((a, b) => a.order - b.order);
      return {
        id: item.id,
        label: item.label,
        href: item.href ?? "/inspiracion",
        columns: [
          { id: "amb", title: "Compra por ambiente", links: rooms.slice(0, 6).map((r) => ({ id: r.id, label: r.name, href: `/ambientes/${r.slug}` })) },
          {
            id: "col",
            title: "Colecciones",
            links: db.collections.filter((c) => c.active).sort((a, b) => a.order - b.order).map((c) => ({ id: c.id, label: c.name, href: `/colecciones/${c.slug}` })),
          },
          {
            id: "ideas",
            title: "Ideas y ayuda",
            links: [
              { id: "articulos", label: "Artículos y paletas", href: "/inspiracion" },
              { id: "tableros", label: "Tableros de inspiración", href: "/tableros" },
              { id: "asesor", label: "Asesor de decoración (demo)", href: "/asesor" },
              { id: "guias", label: "Guías para medir", href: "/guias" },
            ],
          },
        ],
        featured: rooms.filter((r) => r.featured).slice(0, 2).map((r) => ({ id: `f-${r.id}`, label: r.name, href: `/ambientes/${r.slug}`, description: r.title, art: { render: "room" as const, hex: r.palette.accent, roomId: r.id } })),
      };
    }
    return { id: item.id, label: item.label, href: item.href ?? "/", columns: [], featured: [] };
  });
}
