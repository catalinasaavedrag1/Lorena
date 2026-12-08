"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, CalendarDays, FileText, LayoutDashboard, LayoutGrid, LogOut, MapPin, Package, Palette, Ruler, SlidersHorizontal, UserRound } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { useCurrentCustomer, useHydrated, useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { quoteNeedsAction } from "@/services/account";
import { signOut } from "@/services/customers";
import { SignInPanel } from "./sign-in-panel";
import { useNow } from "@/hooks/use-now";

export const ACCOUNT_LINKS = [
  { href: "/mi-cuenta", label: "Resumen", icon: LayoutDashboard },
  { href: "/mi-cuenta/pedidos", label: "Pedidos", icon: Package },
  { href: "/mi-cuenta/cotizaciones", label: "Cotizaciones", icon: FileText, badge: "quotes" as const },
  { href: "/mi-cuenta/citas", label: "Citas", icon: CalendarDays },
  { href: "/mi-cuenta/medidas", label: "Medidas", icon: Ruler },
  { href: "/mi-cuenta/configuraciones", label: "Configuraciones", icon: SlidersHorizontal },
  { href: "/mi-cuenta/muestras", label: "Muestras", icon: Palette },
  { href: "/mi-cuenta/datos", label: "Mis datos", icon: UserRound },
  { href: "/mi-cuenta/direcciones", label: "Direcciones", icon: MapPin },
  { href: "/tableros", label: "Tableros", icon: LayoutGrid },
] as const;

const isActive = (href: string, pathname?: string) => !!pathname && (href === "/mi-cuenta" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

/** Navegación de la cuenta: lateral en escritorio y pestañas desplazables en móvil. */
export function AccountNav({ pathname }: { pathname?: string }) {
  const customer = useCurrentCustomer();
  const now = useNow();
  const pending = useQuery((db) => (customer ? db.quotes.filter((q) => q.customerId === customer.id && quoteNeedsAction(q, now ?? undefined)).length : 0), [customer?.id, now?.getTime()]);
  const mobileRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    mobileRef.current?.querySelector<HTMLElement>("[aria-current='page']")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);
  return (
    <nav aria-label="Secciones de mi cuenta" className="print:hidden">
      <ul ref={mobileRef} className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:-mx-6 sm:px-6 lg:hidden">
        {ACCOUNT_LINKS.map((l) => {
          const active = isActive(l.href, pathname);
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn("-mb-px inline-flex items-center gap-1.5 border-b-2 px-2.5 py-3 text-sm whitespace-nowrap transition-colors", active ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink")}
              >
                {l.label}
                {"badge" in l && pending > 0 && <span className="rounded-full bg-terracotta px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums">{pending}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <ul className="hidden space-y-0.5 lg:block">
        {ACCOUNT_LINKS.map((l) => {
          const active = isActive(l.href, pathname);
          const Icon = l.icon;
          return (
            <li key={l.href} className={cn(l.href === "/tableros" && "mt-3 border-t border-line pt-3")}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors", active ? "bg-linen font-medium text-ink" : "text-ink-soft hover:bg-linen/60 hover:text-ink")}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="flex-1">{l.label}</span>
                {"badge" in l && pending > 0 && (
                  <span className="rounded-full bg-terracotta px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums">
                    {pending}
                    <span className="sr-only"> por responder</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Variante con estado activo (usa la ruta actual; va dentro de <Suspense>). */
export function AccountNavActive() {
  const pathname = usePathname();
  return <AccountNav pathname={pathname} />;
}

export function AccountSkeleton() {
  return (
    <div className="py-8" aria-busy="true">
      <span className="sr-only">Cargando tu cuenta…</span>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-3 h-8 w-64" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="hidden space-y-2 lg:block">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    </div>
  );
}

/**
 * Muestra el contenido de la cuenta solo con sesión; mientras hidrata, un esqueleto.
 * Los segmentos hijos siempre se renderizan (ocultos) para que Next.js pueda
 * validar la navegación instantánea; cada vista maneja la ausencia de cliente.
 */
export function AccountGate({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const customer = useCurrentCustomer();
  const ready = hydrated && !!customer;
  return (
    <>
      {!hydrated && <AccountSkeleton />}
      {hydrated && !customer && <SignInPanel />}
      <div hidden={!ready}>{children}</div>
    </>
  );
}

export function AccountHeader() {
  const customer = useCurrentCustomer();
  if (!customer) return null;
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 pt-6 pb-4 lg:pt-8 lg:pb-8 print:hidden">
      <div>
        <p className="eyebrow mb-1.5">Mi cuenta</p>
        <p className="font-serif text-2xl text-ink">Hola, {customer.name.split(" ")[0]}</p>
        <p className="mt-0.5 text-[13px] text-ink-soft">
          {customer.email}
          {customer.kind === "empresa" && " · cuenta empresa"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {customer.companyId && (
          <Link href="/empresas/portal" className="inline-flex h-9 items-center gap-1.5 px-2 text-sm text-olive-deep underline underline-offset-4">
            <Building2 className="size-4" aria-hidden /> Portal empresas
          </Link>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            signOut();
            toast.info("Cerraste sesión", "Tus datos siguen guardados en este navegador.");
          }}
        >
          <LogOut aria-hidden /> Cerrar sesión
        </Button>
      </div>
    </div>
  );
}
