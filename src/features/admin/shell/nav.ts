/**
 * Mapa de navegación del panel de administración. Única fuente para la barra
 * lateral, el cajón móvil, las migas de pan y la guardia de secciones por rol.
 */
import {
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardList,
  Factory,
  FileText,
  FolderTree,
  LayoutDashboard,
  Layers,
  type LucideIcon,
  Newspaper,
  Package,
  Palette,
  Settings,
  SlidersHorizontal,
  Tags,
  Users,
  Wand2,
  Warehouse,
} from "lucide-react";
import type { AdminSection } from "@/domain";

export interface AdminNavItem {
  section: AdminSection;
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface AdminNavGroup {
  id: string;
  /** Rótulo del grupo (sin rótulo, el ítem va suelto). */
  label?: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
  { id: "resumen", items: [{ section: "dashboard", label: "Resumen", href: "/admin", icon: LayoutDashboard }] },
  {
    id: "catalogo",
    label: "Catálogo",
    items: [
      { section: "productos", label: "Productos", href: "/admin/productos", icon: Package },
      { section: "categorias", label: "Categorías", href: "/admin/categorias", icon: FolderTree },
      { section: "atributos", label: "Atributos", href: "/admin/atributos", icon: Tags },
      { section: "telas", label: "Telas", href: "/admin/telas", icon: Layers },
      { section: "configuradores", label: "Configuradores", href: "/admin/configuradores", icon: Wand2 },
      { section: "precios", label: "Precios", href: "/admin/precios", icon: SlidersHorizontal },
      { section: "colecciones", label: "Colecciones", href: "/admin/colecciones", icon: Palette },
    ],
  },
  {
    id: "ventas",
    label: "Ventas",
    items: [
      { section: "cotizaciones", label: "Cotizaciones", href: "/admin/cotizaciones", icon: FileText },
      { section: "pedidos", label: "Pedidos", href: "/admin/pedidos", icon: ClipboardList },
      { section: "clientes", label: "Clientes", href: "/admin/clientes", icon: Users },
      { section: "empresas", label: "Empresas", href: "/admin/empresas", icon: Building2 },
    ],
  },
  {
    id: "operacion",
    label: "Operación",
    items: [
      { section: "produccion", label: "Producción", href: "/admin/produccion", icon: Factory },
      { section: "inventario", label: "Inventario", href: "/admin/inventario", icon: Warehouse },
      { section: "agenda", label: "Agenda", href: "/admin/agenda", icon: CalendarDays },
    ],
  },
  { id: "contenido", items: [{ section: "contenido", label: "Contenido", href: "/admin/contenido", icon: Newspaper }] },
  { id: "reportes", items: [{ section: "reportes", label: "Reportes", href: "/admin/reportes", icon: BarChart3 }] },
  { id: "configuracion", items: [{ section: "configuracion", label: "Configuración", href: "/admin/configuracion", icon: Settings }] },
];

export const ADMIN_NAV_ITEMS: AdminNavItem[] = ADMIN_NAV.flatMap((g) => g.items);

export const SECTION_LABELS = Object.fromEntries(ADMIN_NAV_ITEMS.map((i) => [i.section, i.label])) as Record<AdminSection, string>;

export const SECTION_HREF = Object.fromEntries(ADMIN_NAV_ITEMS.map((i) => [i.section, i.href])) as Record<AdminSection, string>;

/** Grupo (Catálogo, Ventas, Operación) al que pertenece una sección. */
export const sectionGroup = (section: AdminSection) => ADMIN_NAV.find((g) => g.items.some((i) => i.section === section));

/** Sección del panel a partir de la ruta (`/admin/telas/tel_1` → "telas"). */
export function sectionFromPath(pathname: string | null | undefined): AdminSection | null {
  if (!pathname) return null;
  const parts = pathname.split("?")[0]!.split("/").filter(Boolean);
  if (parts[0] !== "admin") return null;
  if (parts.length === 1) return "dashboard";
  const seg = parts[1]!;
  return ADMIN_NAV_ITEMS.some((i) => i.section === seg) ? (seg as AdminSection) : null;
}

/** true si `href` corresponde a la ruta activa (coincidencia exacta para el resumen). */
export const isActiveHref = (pathname: string | null, href: string) => (href === "/admin" ? pathname === "/admin" : !!pathname && (pathname === href || pathname.startsWith(`${href}/`)));
