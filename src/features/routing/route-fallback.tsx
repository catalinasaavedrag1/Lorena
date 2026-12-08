"use client";

import { Compass } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { lazy, Suspense, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { StoreFrame } from "@/components/layout/store-frame";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { defaultBrand } from "@/config/brand";
import { SECTION_REDIRECTS } from "@/config/redirects";
import { AccountFrame } from "@/features/account/account-frame";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { AdminShell } from "@/features/admin/shell/admin-shell";
import { appPathname } from "@/lib/base-path";

/*
 * Respaldo de rutas para la exportación estática (GitHub Pages).
 *
 * Los pedidos, cotizaciones, tableros o productos creados durante la demo viven
 * sólo en el navegador, así que no existe un HTML prerenderizado para sus URL y
 * el hosting responde con `404.html`. Esta pantalla reconoce esas rutas
 * dinámicas y monta la misma vista con su marco (tienda, cuenta o panel). Con
 * `next start` las rutas dinámicas se resuelven en el servidor y aquí sólo
 * llegan las direcciones que de verdad no existen.
 */

const view = {
  product: lazy(() => import("@/features/product/product-view").then((m) => ({ default: m.ProductView }))),
  category: lazy(() => import("@/features/catalog/category-view").then((m) => ({ default: m.CategoryView }))),
  fabric: lazy(() => import("@/features/fabrics/fabric-detail").then((m) => ({ default: m.FabricDetailView }))),
  room: lazy(() => import("@/features/rooms/room-view").then((m) => ({ default: m.RoomView }))),
  collection: lazy(() => import("@/features/collections/collection-view").then((m) => ({ default: m.CollectionView }))),
  article: lazy(() => import("@/features/content/article-view").then((m) => ({ default: m.ArticleView }))),
  help: lazy(() => import("@/features/help/help-page-view").then((m) => ({ default: m.HelpPageView }))),
  configurator: lazy(() => import("@/features/configurator/configurator-route").then((m) => ({ default: m.ConfiguratorRoute }))),
  board: lazy(() => import("@/features/boards/board-view").then((m) => ({ default: m.BoardView }))),
  order: lazy(() => import("@/features/tracking/order-detail").then((m) => ({ default: m.OrderDetail }))),
  quote: lazy(() => import("@/features/quotes-client/quote-view").then((m) => ({ default: m.QuoteView }))),
  adminCustomer: lazy(() => import("@/features/admin/customers/customer-detail").then((m) => ({ default: m.CustomerDetailView }))),
  adminConfigurator: lazy(() => import("@/features/admin/configurators/configurator-editor").then((m) => ({ default: m.ConfiguratorEditorView }))),
  adminQuote: lazy(() => import("@/features/admin/quotes/quote-detail").then((m) => ({ default: m.QuoteDetailView }))),
  adminCompany: lazy(() => import("@/features/admin/companies/company-detail").then((m) => ({ default: m.CompanyDetailView }))),
  adminOrder: lazy(() => import("@/features/admin/orders/order-detail").then((m) => ({ default: m.OrderDetailView }))),
  adminWorkOrder: lazy(() => import("@/features/admin/production/work-order-detail").then((m) => ({ default: m.WorkOrderDetailView }))),
  adminProduct: lazy(() => import("@/features/admin/products/product-editor").then((m) => ({ default: m.ProductEditorView }))),
  adminFabric: lazy(() => import("@/features/admin/fabrics/fabric-editor").then((m) => ({ default: m.FabricEditorView }))),
};

/** Sirve tanto a las vistas que leen `id` como a las que leen `slug`. */
type RouteParams = Promise<{ id: string; slug: string }>;
type Frame = "store" | "account" | "admin";
interface DynamicRoute {
  prefix: string;
  frame: Frame;
  title: string;
  render: (params: RouteParams) => ReactNode;
}

const ROUTES: DynamicRoute[] = [
  { prefix: "/producto", frame: "store", title: "Producto", render: (p) => <view.product params={p} /> },
  { prefix: "/categoria", frame: "store", title: "Categoría", render: (p) => <view.category params={p} /> },
  { prefix: "/telas", frame: "store", title: "Tela", render: (p) => <view.fabric params={p} /> },
  { prefix: "/ambientes", frame: "store", title: "Ambiente", render: (p) => <view.room params={p} /> },
  { prefix: "/colecciones", frame: "store", title: "Colección", render: (p) => <view.collection params={p} /> },
  { prefix: "/guias", frame: "store", title: "Guía para medir", render: (p) => <view.article params={p} section="guias" /> },
  { prefix: "/inspiracion", frame: "store", title: "Inspiración", render: (p) => <view.article params={p} section="inspiracion" /> },
  { prefix: "/ayuda", frame: "store", title: "Ayuda", render: (p) => <view.help params={p} /> },
  { prefix: "/a-medida", frame: "store", title: "Configurador a medida", render: (p) => <view.configurator params={p} /> },
  { prefix: "/tableros", frame: "store", title: "Tablero de inspiración", render: (p) => <view.board params={p} /> },
  { prefix: "/mi-cuenta/pedidos", frame: "account", title: "Detalle del pedido", render: (p) => <view.order params={p} /> },
  { prefix: "/mi-cuenta/cotizaciones", frame: "account", title: "Cotización", render: (p) => <view.quote params={p} /> },
  { prefix: "/admin/clientes", frame: "admin", title: "Cliente", render: (p) => <view.adminCustomer params={p} /> },
  { prefix: "/admin/configuradores", frame: "admin", title: "Configurador", render: (p) => <view.adminConfigurator params={p} /> },
  { prefix: "/admin/cotizaciones", frame: "admin", title: "Cotización", render: (p) => <view.adminQuote params={p} /> },
  { prefix: "/admin/empresas", frame: "admin", title: "Empresa", render: (p) => <view.adminCompany params={p} /> },
  { prefix: "/admin/pedidos", frame: "admin", title: "Pedido", render: (p) => <view.adminOrder params={p} /> },
  { prefix: "/admin/produccion", frame: "admin", title: "Orden de trabajo", render: (p) => <view.adminWorkOrder params={p} /> },
  { prefix: "/admin/productos", frame: "admin", title: "Producto", render: (p) => <view.adminProduct params={p} /> },
  { prefix: "/admin/telas", frame: "admin", title: "Tela", render: (p) => <view.adminFabric params={p} /> },
];

/** Ruta dinámica (`/prefijo/valor`) que corresponde a una dirección, si la hay. */
export function matchDynamicRoute(pathname: string) {
  for (const route of ROUTES) {
    if (!pathname.startsWith(`${route.prefix}/`)) continue;
    const rest = pathname.slice(route.prefix.length + 1);
    if (rest && !rest.includes("/")) return { route, value: decodeURIComponent(rest) };
  }
  return undefined;
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readPathname = () => appPathname(window.location.pathname);

/**
 * Título de la pestaña. Los metadatos de Next se vuelven a aplicar después de
 * montar la página de respaldo, así que se mantiene mientras esté visible.
 */
function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return;
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [title]);
}

export function RouteFallback() {
  // En el servidor no se conoce la URL: se decide al montar en el navegador.
  const pathname = useSyncExternalStore(subscribe, readPathname, () => null);
  const router = useRouter();
  const redirect = pathname ? SECTION_REDIRECTS.find((r) => r.source === pathname)?.destination : undefined;
  const match = useMemo(() => {
    const found = pathname ? matchDynamicRoute(pathname) : undefined;
    // Una sola promesa por dirección: `use(params)` en la vista la necesita estable.
    return found && { ...found, params: Promise.resolve({ id: found.value, slug: found.value }) };
  }, [pathname]);

  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);
  const suffix = match?.route.frame === "admin" ? "Administración" : defaultBrand.name;
  useDocumentTitle(pathname === null || redirect ? undefined : `${match ? match.route.title : "Página no encontrada"} · ${suffix}`);

  if (pathname === null || redirect) {
    return (
      <div className="container-page py-16" aria-busy="true">
        <span className="sr-only">Cargando…</span>
        <PageSkeleton rows={1} />
      </div>
    );
  }

  if (!match) {
    return (
      <StoreFrame>
        <div className="container-page py-10 lg:py-16">
          <EmptyState
            icon={<Compass aria-hidden />}
            title={<span role="heading" aria-level={1}>No encontramos esta página</span>}
            description="Puede que la dirección esté mal escrita o que el contenido ya no esté disponible en esta demostración."
            action={
              <>
                <Link href="/" className={buttonClass("primary", "md")}>
                  Ir al inicio
                </Link>
                <Link href="/buscar" className={buttonClass("secondary", "md")}>
                  Buscar productos
                </Link>
              </>
            }
          />
        </div>
      </StoreFrame>
    );
  }

  const content = match.route.render(match.params);
  if (match.route.frame === "admin") {
    return (
      <AdminShell>
        <Suspense fallback={<AdminContentSkeleton />}>{content}</Suspense>
      </AdminShell>
    );
  }
  const body = <Suspense fallback={<PageSkeleton rows={1} />}>{content}</Suspense>;
  return <StoreFrame>{match.route.frame === "account" ? <AccountFrame>{body}</AccountFrame> : body}</StoreFrame>;
}
