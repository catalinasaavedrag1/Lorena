"use client";

import type { Db, StaffRole } from "@/domain";
import { Select } from "@/components/ui/field";
import { STAFF_ROLE_LABELS } from "@/data/vocabulary";
import { useDb, useSession } from "@/hooks/use-store";

export const staffName = (db: Db, id: string | undefined) => (id ? (db.staff.find((s) => s.id === id)?.name ?? "—") : "Sin asignar");

/** Nombre de quien opera el panel (rol simulado) para registrar en historiales. */
export function useActingStaff() {
  const staffId = useSession((s) => s.staffId);
  const db = useDb();
  const member = db.staff.find((s) => s.id === staffId);
  return { id: member?.id, name: member?.name ?? "Equipo" };
}

/** Selector de responsable (equipo demostrativo). */
export function StaffSelect({
  id,
  value,
  onChange,
  roles,
  allowEmpty = true,
  emptyLabel = "Sin asignar",
  className,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  roles?: StaffRole[];
  allowEmpty?: boolean;
  emptyLabel?: string;
  className?: string;
  "aria-label"?: string;
}) {
  const staff = useDb().staff;
  const list = roles ? [...staff.filter((s) => roles.includes(s.role)), ...staff.filter((s) => !roles.includes(s.role))] : staff;
  return (
    <Select id={id} aria-label={ariaLabel} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} className={className}>
      {allowEmpty && <option value="">{emptyLabel}</option>}
      {list.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name} · {STAFF_ROLE_LABELS[s.role]}
        </option>
      ))}
    </Select>
  );
}
