"use client";

import Link from "next/link";
import { Heart, LogOut, Menu as MenuIcon, Package, Ruler, Search, ShoppingBag, User, FileText } from "lucide-react";
import { Sheet } from "@/components/ui/dialog";
import { Menu } from "@/components/ui/overlay";
import { useDisclosure } from "@/hooks/use-disclosure";
import { useCartCount, useCurrentCustomer, useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { signOut } from "@/services/customers";
import { AnnouncementBar } from "./announcement-bar";
import { Logo } from "./logo";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";
import { SearchBox } from "./search-box";

function CountBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute -top-0.5 -right-0.5 grid min-w-[1.15rem] place-items-center rounded-full bg-terracotta px-1 text-[0.65rem] leading-[1.15rem] font-semibold text-white tabular-nums" aria-hidden>
      {count > 99 ? "99+" : count}
    </span>
  );
}

const iconLink = "relative inline-flex size-10 items-center justify-center rounded-sm text-ink transition-colors hover:bg-linen [&_svg]:size-[19px]";

export function SiteHeader() {
  const nav = useDisclosure();
  const searchSheet = useDisclosure();
  const cartCount = useCartCount();
  const favCount = useSession((s) => s.favorites.products.length + s.favorites.fabrics.length);
  const customer = useCurrentCustomer();

  return (
    <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
      <AnnouncementBar />
      <div className="container-page flex h-16 items-center gap-3 lg:h-[4.5rem] lg:gap-8">
        <button type="button" onClick={nav.onOpen} className={cn(iconLink, "-ml-2 lg:hidden")} aria-label="Abrir menú">
          <MenuIcon />
        </button>
        <Logo className="min-w-0" />
        <SearchBox className="mx-auto hidden w-full max-w-md lg:block" />
        <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
          <button type="button" onClick={searchSheet.onOpen} className={cn(iconLink, "lg:hidden")} aria-label="Buscar">
            <Search />
          </button>
          {customer ? (
            <Menu
              label="Mi cuenta"
              trigger={
                <button type="button" className={cn(iconLink, "hidden sm:inline-flex")} aria-label={`Mi cuenta (${customer.name.split(" ")[0]})`}>
                  <User />
                  <span className="absolute right-1.5 bottom-1.5 size-2 rounded-full bg-olive ring-2 ring-canvas" aria-hidden />
                </button>
              }
              items={[
                { label: <span className="font-medium">Hola, {customer.name.split(" ")[0]}</span>, href: "/mi-cuenta", icon: <User /> },
                "separator",
                { label: "Mis compras", href: "/mi-cuenta/pedidos", icon: <Package /> },
                { label: "Mis cotizaciones", href: "/mi-cuenta/cotizaciones", icon: <FileText /> },
                { label: "Medidas guardadas", href: "/mi-cuenta/medidas", icon: <Ruler /> },
                "separator",
                { label: "Cerrar sesión", onSelect: () => signOut(), icon: <LogOut /> },
              ]}
            />
          ) : (
            <Link href="/mi-cuenta" className={cn(iconLink, "hidden sm:inline-flex")} aria-label="Ingresar a mi cuenta">
              <User />
            </Link>
          )}
          <Link href="/favoritos" className={iconLink} aria-label={`Favoritos${favCount ? `, ${favCount} guardados` : ""}`}>
            <Heart />
            <CountBadge count={favCount} />
          </Link>
          <Link href="/carrito" className={cn(iconLink, "-mr-2 lg:mr-0")} aria-label={`Carro de compras${cartCount ? `, ${cartCount} productos` : ", vacío"}`}>
            <ShoppingBag />
            <CountBadge count={cartCount} />
          </Link>
        </div>
      </div>
      <div className="hidden border-t border-line/70 lg:block">
        <MainNav />
      </div>
      <div className="h-px bg-line lg:hidden" />
      <MobileNav open={nav.open} onOpenChange={nav.setOpen} />
      <Sheet open={searchSheet.open} onOpenChange={searchSheet.setOpen} side="bottom" title="Buscar" className="h-[88dvh]">
        <div className="p-4">
          <SearchBox autoFocus size="lg" onNavigate={searchSheet.onClose} />
        </div>
      </Sheet>
    </header>
  );
}
