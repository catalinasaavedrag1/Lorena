"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, FileText, FolderKanban, Handshake, LayoutDashboard, LogOut, Package, RefreshCcw, ShieldAlert, Users } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import type { Company, Customer } from "@/domain";
import { Button, buttonClass } from "@/components/ui/button";
import { Badge, Notice, Skeleton } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { INDUSTRY_LABELS } from "@/data/vocabulary";
import { useCurrentCustomer, useHydrated, useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { COMPANY_STATUS, companyOfCustomer, companyQuotes, demoCompanyAccounts, signInCompanyDemo } from "@/services/b2b";
import { quoteNeedsAction } from "@/services/account";
import { signOut } from "@/services/customers";
import { SIMULATED_LOGIN_NOTICE } from "@/features/account/sign-in-panel";
import { useNow } from "@/hooks/use-now";

export const PORTAL_LINKS = [
  { href: "/empresas/portal", label: "Resumen", icon: LayoutDashboard },
  { href: "/empresas/portal/proyectos", label: "Proyectos", icon: FolderKanban },
  { href: "/empresas/portal/cotizaciones", label: "Cotizaciones", icon: FileText, badge: true },
  { href: "/empresas/portal/pedidos", label: "Pedidos", icon: Package },
  { href: "/empresas/portal/recompra", label: "Recompra", icon: RefreshCcw },
  { href: "/empresas/portal/equipo", label: "Equipo", icon: Users },
  { href: "/empresas/portal/condiciones", label: "Condiciones", icon: Handshake },
] as const;

export const ACCESS_NOTICE = "Las restricciones de acceso de este portal son solo visuales (frontend) y no constituyen seguridad real.";

/** Empresa de la persona con sesión iniciada (o null). */
export function useCompanyAccount(): { hydrated: boolean; customer: Customer | null; company: Company | null } {
  const hydrated = useHydrated();
  const customer = useCurrentCustomer() ?? null;
  const company = useQuery((db) => companyOfCustomer(db, customer ?? undefined) ?? null, [customer?.companyId]);
  return { hydrated, customer, company: hydrated ? company : null };
}

const isActive = (href: string, pathname?: string) => !!pathname && (href === "/empresas/portal" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

export function PortalNav({ pathname }: { pathname?: string }) {
  const { company } = useCompanyAccount();
  const now = useNow();
  const pending = useQuery((db) => (company ? companyQuotes(db, company.id).filter((q) => quoteNeedsAction(q, now ?? undefined)).length : 0), [company?.id, now?.getTime()]);
  const mobileRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    mobileRef.current?.querySelector<HTMLElement>("[aria-current='page']")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);
  const badge = (label: string) =>
    pending > 0 && (
      <span className="rounded-full bg-terracotta px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums">
        {pending}
        <span className="sr-only"> {label}</span>
      </span>
    );
  return (
    <nav aria-label="Secciones del portal empresas" className="print:hidden">
      <ul ref={mobileRef} className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:-mx-6 sm:px-6 lg:hidden">
        {PORTAL_LINKS.map((l) => {
          const active = isActive(l.href, pathname);
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn("-mb-px inline-flex items-center gap-1.5 border-b-2 px-2.5 py-3 text-sm whitespace-nowrap transition-colors", active ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink")}
              >
                {l.label}
                {"badge" in l && badge("por responder")}
              </Link>
            </li>
          );
        })}
      </ul>
      <ul className="hidden space-y-0.5 lg:block">
        {PORTAL_LINKS.map((l) => {
          const active = isActive(l.href, pathname);
          const Icon = l.icon;
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors", active ? "bg-linen font-medium text-ink" : "text-ink-soft hover:bg-linen/60 hover:text-ink")}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="flex-1">{l.label}</span>
                {"badge" in l && badge("por responder")}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 hidden border-t border-line pt-4 text-[12px] leading-relaxed text-ink-faint lg:block">{ACCESS_NOTICE}</p>
    </nav>
  );
}

/** Variante con estado activo (usa la ruta actual; va dentro de <Suspense>). */
export function PortalNavActive() {
  const pathname = usePathname();
  return <PortalNav pathname={pathname} />;
}

function PortalSkeleton() {
  return (
    <div className="py-8" aria-busy="true">
      <span className="sr-only">Cargando el portal…</span>
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-3 h-8 w-72" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="hidden space-y-2 lg:block">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    </div>
  );
}

/** Ingreso simulado al portal con una cuenta empresa demostrativa. */
export function CompanySignIn({ customer }: { customer: Customer | null }) {
  const accounts = useQuery((db) => demoCompanyAccounts(db), []);
  const enter = (id?: string) => {
    if (signInCompanyDemo(id)) toast({ title: "Ingresaste al portal empresas (demo)" });
    else toast.error("No pudimos ingresar", "La cuenta demo no está disponible.");
  };
  return (
    <div className="mx-auto max-w-2xl py-10 lg:py-16">
      <p className="eyebrow mb-2">Portal empresas (demo)</p>
      <h1 className="text-title font-serif">Ingresa a la cuenta de tu empresa</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">Revisa proyectos, cotizaciones y pedidos de tu empresa, gestiona tu equipo y solicita recompras.</p>
      {customer && (
        <Notice tone="info" className="mt-6" title={`Tu sesión actual (${customer.name}) no está asociada a una empresa`}>
          Puedes entrar con una cuenta empresa demostrativa o{" "}
          <Link href="/empresas/cotizar" className="text-olive-deep underline underline-offset-4">
            registrar tu empresa con una solicitud de cotización
          </Link>
          .
        </Notice>
      )}
      <div className="mt-8 space-y-6">
        <div>
          <Button size="lg" onClick={() => enter()}>
            <Building2 aria-hidden /> Entrar como empresa demo
          </Button>
          <p className="mt-2 text-[13px] text-ink-soft">Hotel Bosque Nativo · Paula Méndez (datos ficticios).</p>
        </div>
        {accounts.length > 1 && (
          <div>
            <h2 className="mb-2 text-[13px] font-medium text-ink">Otras cuentas empresa de demostración</h2>
            <ul className="divide-y divide-line border-y border-line">
              {accounts
                .filter((a) => a.customer.id !== "cus_paula")
                .map(({ company, customer: c }) => (
                  <li key={company.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span>
                      <span className="block text-sm font-medium text-ink">{company.name}</span>
                      <span className="block text-[13px] text-ink-soft">
                        {INDUSTRY_LABELS[company.industry]} · {c.name}
                      </span>
                    </span>
                    <Button variant="secondary" size="sm" onClick={() => enter(c.id)}>
                      Entrar
                    </Button>
                  </li>
                ))}
            </ul>
          </div>
        )}
        <Notice tone="demo">
          {SIMULATED_LOGIN_NOTICE} {ACCESS_NOTICE}
        </Notice>
        <p className="text-sm text-ink-soft">
          ¿Aún no trabajas con nosotros?{" "}
          <Link href="/empresas" className="text-olive-deep underline underline-offset-4">
            Conoce el servicio para empresas
          </Link>{" "}
          o{" "}
          <Link href="/empresas/cotizar" className="text-olive-deep underline underline-offset-4">
            solicita una cotización
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

/**
 * Muestra el portal solo con una cuenta empresa; mientras hidrata, un esqueleto.
 * Los segmentos hijos siempre se renderizan (ocultos) para que Next.js pueda
 * validar la navegación instantánea; cada vista maneja la ausencia de empresa.
 */
export function PortalGate({ children }: { children: ReactNode }) {
  const { hydrated, customer, company } = useCompanyAccount();
  const ready = hydrated && !!company;
  return (
    <>
      {!hydrated && <PortalSkeleton />}
      {hydrated && !company && <CompanySignIn customer={customer} />}
      <div hidden={!ready}>{children}</div>
    </>
  );
}

export function PortalHeader() {
  const { customer, company } = useCompanyAccount();
  if (!customer || !company) return null;
  const status = COMPANY_STATUS[company.status];
  return (
    <div className="pt-6 pb-4 lg:pt-8 lg:pb-8 print:hidden">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1.5">Portal empresas (demo)</p>
          <p className="flex flex-wrap items-center gap-2 font-serif text-2xl text-ink">
            {company.name} <Badge tone={status.tone}>{status.label}</Badge>
          </p>
          <p className="mt-0.5 text-[13px] text-ink-soft">
            {INDUSTRY_LABELS[company.industry]} · RUT {company.rut} · {customer.name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/empresas/cotizar" className={buttonClass("secondary", "sm")}>
            Nueva solicitud
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              signOut();
              toast.info("Cerraste sesión", "Los datos siguen guardados en este navegador.");
            }}
          >
            <LogOut aria-hidden /> Cerrar sesión
          </Button>
        </div>
      </div>
      {company.status !== "activa" && (
        <Notice tone="warning" className="mt-5" title={company.status === "pendiente" ? "Cuenta en revisión" : "Cuenta suspendida"}>
          {company.status === "pendiente"
            ? "Estamos revisando los antecedentes de tu empresa (simulado). Mientras tanto puedes seguir tus solicitudes; las condiciones comerciales se asignan al activar la cuenta."
            : "Tu cuenta está suspendida. Contacta a tu ejecutivo para reactivarla (simulado)."}
        </Notice>
      )}
    </div>
  );
}

/** Aviso breve de que los permisos son visuales. */
export function AccessNotice({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-faint", className)}>
      <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      {ACCESS_NOTICE}
    </p>
  );
}
