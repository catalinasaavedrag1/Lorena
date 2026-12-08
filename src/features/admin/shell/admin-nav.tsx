"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { Suspense } from "react";
import { useHydrated } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { ADMIN_NAV, isActiveHref } from "./nav";
import { useStaff } from "./use-staff";

/** Lista de navegación del panel (barra lateral y cajón móvil). */
function NavList({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  const hydrated = useHydrated();
  const { member, can } = useStaff();
  const showLocks = hydrated && !!member;
  return (
    <ul className="space-y-4 px-2 py-3">
      {ADMIN_NAV.map((group) => (
        <li key={group.id}>
          {group.label && <p className="px-2.5 pb-1 text-[10.5px] font-semibold tracking-[0.14em] text-ink-faint uppercase">{group.label}</p>}
          <ul className="space-y-px">
            {group.items.map((item) => {
              const active = isActiveHref(pathname, item.href);
              const locked = showLocks && !can(item.section);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex h-8 items-center gap-2.5 rounded-sm px-2.5 text-[13.5px] transition-colors",
                      active ? "bg-ink text-white" : "text-ink-soft hover:bg-linen hover:text-ink",
                      locked && !active && "text-ink-faint",
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", active ? "text-white" : "text-ink-faint group-hover:text-ink")} aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {locked && (
                      <>
                        <Lock className="size-3 shrink-0 opacity-70" aria-hidden />
                        <span className="sr-only">(sin acceso con el rol actual)</span>
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function ActiveNavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return <NavList pathname={pathname} onNavigate={onNavigate} />;
}

/** Navegación con estado activo; mientras se resuelve la ruta se muestra sin resaltar. */
export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Secciones del panel">
      <Suspense fallback={<NavList pathname={null} onNavigate={onNavigate} />}>
        <ActiveNavList onNavigate={onNavigate} />
      </Suspense>
    </nav>
  );
}
