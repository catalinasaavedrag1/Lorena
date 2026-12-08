"use client";

import { useMemo } from "react";
import type { AdminSection, RoleProfile, StaffMember } from "@/domain";
import { useDb, useSession } from "@/hooks/use-store";

export interface StaffContext {
  /** Persona del equipo con sesión simulada (si existe). */
  member?: StaffMember;
  /** Perfil del rol actual (secciones permitidas). */
  role?: RoleProfile;
  /** true si el rol actual incluye la sección (simulado, no es seguridad real). */
  can: (section: AdminSection) => boolean;
}

/**
 * Persona y rol simulados del panel. Úsalo después de `useHydrated()`:
 * antes de hidratar la sesión siempre devuelve `member: undefined`.
 */
export function useStaff(): StaffContext {
  const db = useDb();
  const { staffId, staffRole } = useSession((s) => ({ staffId: s.staffId, staffRole: s.staffRole }));
  return useMemo(() => {
    const member = db.staff.find((m) => m.id === staffId);
    const role = member ? db.settings.roles.find((r) => r.id === (staffRole ?? member.role)) : undefined;
    return { member, role, can: (section: AdminSection) => !!role?.sections.includes(section) };
  }, [db.staff, db.settings.roles, staffId, staffRole]);
}
