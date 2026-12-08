"use client";

import Link from "next/link";
import { ExternalLink, Menu as MenuIcon, ShieldAlert } from "lucide-react";
import { Sheet } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/feedback";
import { useDisclosure } from "@/hooks/use-disclosure";
import { useHydrated, useQuery } from "@/hooks/use-store";
import { AdminNav } from "./admin-nav";
import { NotificationsBell } from "./notifications-bell";
import { RoleSwitcher } from "./role-switcher";
import { useStaff } from "./use-staff";

/** Marca compacta del panel (monograma + nombre configurables). */
function AdminBrand() {
  const brand = useQuery((db) => db.settings.brand);
  return (
    <Link href="/admin" className="flex items-center gap-2.5 rounded-sm">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border border-ink/30 font-serif text-[0.72rem] tracking-wide text-ink">
        {brand.monogram}
      </span>
      <span className="flex min-w-0 flex-col leading-none">
        <span className="truncate font-serif text-[1.05rem] text-ink">{brand.name}</span>
        <span className="mt-0.5 text-[10.5px] tracking-[0.14em] text-ink-soft uppercase">
          Administración<span className="sr-only">: inicio del panel</span>
        </span>
      </span>
    </Link>
  );
}

/** Barra lateral fija (escritorio y tablet horizontal). */
export function AdminSidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-surface lg:flex print:hidden!">
      <div className="flex h-14 items-center border-b border-line px-4">
        <AdminBrand />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <AdminNav />
      </div>
      <p className="border-t border-line px-4 py-3 text-[11.5px] leading-snug text-ink-faint">Panel demostrativo: los datos se guardan sólo en este navegador.</p>
    </aside>
  );
}

/** Aviso permanente sobre los roles simulados. */
export function RolesDisclaimer() {
  return (
    <p className="flex items-center gap-2 border-b border-sand bg-sand-soft/60 px-4 py-1 text-[12px] leading-5 text-ink-soft sm:px-6">
      <ShieldAlert className="size-3.5 shrink-0 text-warning" aria-hidden />
      <span>
        <strong className="font-medium text-ink">Demostración.</strong> Roles y permisos simulados en el navegador: no constituyen seguridad real.
      </span>
    </p>
  );
}

/** Barra superior: menú móvil, notificaciones, rol simulado y acceso a la tienda. */
export function AdminTopbar() {
  const nav = useDisclosure();
  const hydrated = useHydrated();
  const { member } = useStaff();
  return (
    <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85 print:hidden">
      <RolesDisclaimer />
      <div className="flex h-12 items-center gap-2 border-b border-line px-3 sm:px-5">
        <button type="button" onClick={nav.onOpen} className="inline-flex size-9 cursor-pointer items-center justify-center rounded-sm text-ink hover:bg-linen lg:hidden" aria-label="Abrir menú del panel">
          <MenuIcon className="size-[18px]" aria-hidden />
        </button>
        <div className="lg:hidden">
          <AdminBrand />
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Link href="/" className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-[13px] text-ink-soft hover:bg-linen hover:text-ink">
            <ExternalLink className="size-4" aria-hidden />
            <span className="hidden sm:inline">Ver tienda</span>
            <span className="sr-only sm:hidden">Ver tienda</span>
          </Link>
          {!hydrated ? (
            <Skeleton className="h-8 w-28" />
          ) : member ? (
            <>
              <NotificationsBell />
              <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden />
              <RoleSwitcher />
            </>
          ) : null}
        </div>
      </div>
      <Sheet open={nav.open} onOpenChange={nav.setOpen} title="Menú del panel" side="left">
        <AdminNav onNavigate={nav.onClose} />
      </Sheet>
    </header>
  );
}
