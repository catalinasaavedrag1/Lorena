"use client";

import { Check, ChevronDown, LogOut, ShieldAlert } from "lucide-react";
import { useState } from "react";
import type { AdminSection, StaffMember } from "@/domain";
import { Popover } from "@/components/ui/overlay";
import { toast } from "@/components/ui/toast";
import { STAFF_ROLE_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/text";
import { signInStaff, signOutStaff } from "@/services/customers";
import { useStaff } from "./use-staff";

/** Avatar con iniciales para personas del equipo. */
export function StaffAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-olive-soft text-[11px] font-semibold text-olive-deep", className)}>
      {initials(name)}
    </span>
  );
}

/**
 * Lista de roles simulados con sus integrantes. `highlight` marca los roles
 * que incluyen una sección (útil desde la pantalla "sin acceso").
 */
export function RolePicker({ onPicked, highlight, compact }: { onPicked?: (m: StaffMember) => void; highlight?: AdminSection; compact?: boolean }) {
  const db = useDb();
  const { member } = useStaff();
  const roles = highlight ? db.settings.roles.filter((r) => r.sections.includes(highlight)) : db.settings.roles;
  return (
    <ul className={cn("divide-y divide-line", !compact && "rounded-md border border-line bg-surface")}>
      {roles.map((role) => {
        const people = db.staff.filter((s) => s.role === role.id);
        return (
          <li key={role.id} className={cn(compact ? "py-2" : "px-3 py-2.5")}>
            <p className="text-[13px] font-medium text-ink">{role.name}</p>
            <p className="text-[12px] leading-snug text-ink-soft">{role.description}</p>
            {people.length ? (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {people.map((p) => {
                  const current = p.id === member?.id;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => {
                          signInStaff(p);
                          toast.info(`Ahora usas el panel como ${p.name}`, `Rol simulado: ${role.name}.`);
                          onPicked?.(p);
                        }}
                        aria-pressed={current}
                        className={cn(
                          "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border pr-2.5 pl-0.5 text-[12.5px] transition-colors",
                          current ? "border-olive-deep bg-olive-soft/60 text-ink" : "border-line-strong bg-white text-ink-soft hover:border-ink hover:text-ink",
                        )}
                      >
                        <StaffAvatar name={p.name} className="size-6 text-[10px]" />
                        {p.name}
                        {current && <Check className="size-3.5 text-olive-deep" aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1 text-[12px] text-ink-faint">Sin integrantes en el equipo demo.</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Selector de persona/rol simulado de la barra superior. */
export function RoleSwitcher() {
  const { member, role } = useStaff();
  const [open, setOpen] = useState(false);
  if (!member) return null;
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="end"
      className="w-[min(24rem,calc(100vw-1.5rem))] p-0"
      trigger={
        <button type="button" className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-sm px-1.5 text-left hover:bg-linen">
          <StaffAvatar name={member.name} />
          {/* En móvil solo se ve el avatar: el nombre y el rol quedan para lectores de pantalla. */}
          <span className="sr-only min-w-0 flex-col leading-tight md:not-sr-only md:flex">
            <span className="truncate text-[13px] font-medium text-ink">{member.name}</span>
            <span className="truncate text-[11.5px] text-ink-soft">
              {role?.name ?? STAFF_ROLE_LABELS[member.role]} (simulado)<span className="sr-only">. Cambiar persona o rol</span>
            </span>
          </span>
          <ChevronDown className="size-3.5 text-ink-soft" aria-hidden />
        </button>
      }
    >
      <div className="border-b border-line px-3 py-2.5">
        <p className="text-[13px] font-medium text-ink">Cambiar persona o rol</p>
        <p className="mt-0.5 flex gap-1.5 text-[12px] leading-snug text-ink-soft">
          <ShieldAlert className="mt-px size-3.5 shrink-0 text-warning" aria-hidden />
          Roles y permisos simulados en el navegador: no constituyen seguridad real.
        </p>
      </div>
      <div className="max-h-[60dvh] overflow-y-auto px-3">
        <RolePicker compact onPicked={() => setOpen(false)} />
      </div>
      <div className="border-t border-line p-1.5">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            signOutStaff();
          }}
          className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-[13px] text-ink hover:bg-linen"
        >
          <LogOut className="size-4" aria-hidden /> Salir del panel
        </button>
      </div>
    </Popover>
  );
}
