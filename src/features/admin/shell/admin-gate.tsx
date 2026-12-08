"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { AdminSection } from "@/domain";
import { Skeleton } from "@/components/ui/feedback";
import { useHydrated } from "@/hooks/use-store";
import { RolePicker } from "./role-switcher";
import { SECTION_HREF, SECTION_LABELS, sectionFromPath } from "./nav";
import { useStaff } from "./use-staff";

/** Esqueleto del área de contenido mientras se cargan los datos locales. */
export function AdminContentSkeleton() {
  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando panel…</span>
      <Skeleton className="h-3 w-32" />
      <Skeleton className="mt-3 h-7 w-64" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <div className="mt-6 space-y-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-9" />
        ))}
      </div>
    </div>
  );
}

/** Ingreso simulado: elegir una persona del equipo demo (sin contraseñas). */
export function StaffSignIn() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <p className="eyebrow">Panel de administración</p>
      <h1 className="mt-2 font-serif text-[1.75rem] leading-tight">Ingreso simulado</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Elige una persona del equipo demostrativo para entrar con su rol. No se usan contraseñas ni cuentas reales: el rol sólo cambia qué secciones se muestran.
      </p>
      <p className="mt-3 flex gap-2 rounded-md border border-sand bg-sand-soft/50 px-3 py-2 text-[13px] text-ink-soft">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        Roles y permisos simulados en el navegador: no constituyen seguridad real.
      </p>
      <div className="mt-6">
        <RolePicker />
      </div>
    </div>
  );
}

/** Estado "sin acceso" para un rol que no incluye la sección. */
export function NoAccess({ section, roleName }: { section: AdminSection; roleName: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="flex size-11 items-center justify-center rounded-full bg-linen text-ink-soft">
        <Lock className="size-5" aria-hidden />
      </div>
      <h1 className="mt-4 font-serif text-[1.6rem] leading-tight">
        Sin acceso con el rol {roleName} (simulado)
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        La sección <strong className="font-medium text-ink">{SECTION_LABELS[section]}</strong> no está habilitada para este rol. Puedes cambiar a una persona con un rol que la incluya.
        Recuerda que esta restricción es sólo una simulación en el navegador y no constituye seguridad real.
      </p>
      <div className="mt-6">
        <RolePicker highlight={section} />
      </div>
      <p className="mt-4 text-[13px] text-ink-soft">
        O vuelve al{" "}
        <Link href={SECTION_HREF.dashboard} className="text-olive-deep underline underline-offset-4">
          resumen del panel
        </Link>
        .
      </p>
    </div>
  );
}

/**
 * Decide qué mostrar según la sesión simulada: ingreso, sin acceso o la página.
 * Exportado para pruebas: recibe la ruta explícitamente.
 */
export function AdminGateView({ pathname, children }: { pathname: string | null; children: ReactNode }) {
  const hydrated = useHydrated();
  const { member, role, can } = useStaff();
  const section = sectionFromPath(pathname);
  let gate: ReactNode = null;
  if (!hydrated) gate = <AdminContentSkeleton />;
  else if (!member || !role) gate = <StaffSignIn />;
  else if (section && !can(section)) gate = <NoAccess section={section} roleName={role.name} />;
  // La página siempre se monta (oculta mientras hay una pantalla de guardia):
  // Next.js valida la navegación instantánea de cada segmento y no admite
  // layouts que omitan `children`. Ocultarla NO es un mecanismo de seguridad.
  return (
    <>
      {gate}
      <div hidden={!!gate} inert={!!gate || undefined} data-admin-content>
        {children}
      </div>
    </>
  );
}

/** Guardia de secciones del panel (usar dentro de `<Suspense>`). */
export function AdminGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <AdminGateView pathname={pathname}>{children}</AdminGateView>;
}
