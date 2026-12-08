"use client";

import { Lock } from "lucide-react";
import { useState } from "react";
import type { AdminSection, Db, WorkKind, WorkStageDef } from "@/domain";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { ADMIN_NAV } from "@/features/admin/shell/nav";
import { StaffAvatar } from "@/features/admin/shell/role-switcher";
import { MiniField, Panel, adminInputClass } from "@/features/admin/ui";
import { cn } from "@/lib/cn";
import { setRoleSections, updatePipeline } from "@/services/admin/settings";

/** Pestaña "Roles": matriz de secciones por rol (simulado) y equipo demostrativo. */
export function RolesSettings({ db }: { db: Db }) {
  const roles = db.settings.roles;
  const toggle = (roleId: (typeof roles)[number]["id"], section: AdminSection, on: boolean) => {
    const role = roles.find((r) => r.id === roleId)!;
    setRoleSections(roleId, on ? [...role.sections, section] : role.sections.filter((s) => s !== section));
  };
  return (
    <div className="space-y-4">
      <Notice tone="warning" title="Permisos simulados">
        Estas restricciones sólo ocultan secciones en este navegador: <strong>no constituyen seguridad real</strong>. Cualquier persona con acceso al navegador puede cambiar de rol.
      </Notice>
      <Panel title="Secciones por rol" description="Marca las secciones que cada rol puede abrir. Los cambios se aplican de inmediato." flush>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-[13px]">
            <caption className="sr-only">Matriz de acceso por rol</caption>
            <thead className="border-b border-line text-[12px] text-ink-soft">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-medium">Sección</th>
                {roles.map((r) => (
                  <th key={r.id} scope="col" className="px-2 py-2 text-center font-medium" title={r.description}>
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            {ADMIN_NAV.map((g) => (
              <tbody key={g.id} className="border-b border-line last:border-0">
                {g.label && (
                  <tr>
                    <th scope="colgroup" colSpan={roles.length + 1} className="bg-linen/50 px-3 py-1 text-left text-[11px] font-semibold tracking-[0.1em] text-ink-soft uppercase">
                      {g.label}
                    </th>
                  </tr>
                )}
                {g.items.map((item) => (
                  <tr key={item.section} className="border-t border-line first:border-t-0 hover:bg-white">
                    <th scope="row" className="px-3 py-1.5 text-left font-normal text-ink">
                      <span className="inline-flex items-center gap-2">
                        <item.icon className="size-4 text-ink-soft" aria-hidden />
                        {item.label}
                      </span>
                    </th>
                    {roles.map((r) => {
                      const locked = r.id === "admin" && item.section === "configuracion";
                      const on = r.sections.includes(item.section);
                      return (
                        <td key={r.id} className="px-2 py-1.5 text-center">
                          {locked ? (
                            <span className="inline-flex text-ink-faint" title="Administración conserva siempre Configuración">
                              <Lock className="size-4" aria-label={`${item.label}: siempre habilitado para ${r.name}`} />
                            </span>
                          ) : (
                            <input
                              type="checkbox"
                              className="size-4 cursor-pointer accent-[var(--brand-olive-deep)]"
                              checked={on}
                              aria-label={`${item.label} para ${r.name}`}
                              onChange={(e) => toggle(r.id, item.section, e.target.checked)}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </Panel>
      <Panel title="Equipo (demo)" description="Personas ficticias para probar los roles. Se elige quién usa el panel desde el menú superior; no hay contraseñas." flush>
        <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
          {db.staff.map((m) => (
            <li key={m.id} className="flex items-center gap-2.5 px-4 py-2 sm:border-b sm:border-line">
              <StaffAvatar name={m.name} />
              <span className="min-w-0">
                <span className="block text-[13px] text-ink">{m.name}</span>
                <span className="block text-[12px] text-ink-soft">{roles.find((r) => r.id === m.role)?.name ?? m.role}</span>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

const KIND_LABEL: Record<WorkKind, string> = { tapiceria: "Tapicería", confeccion: "Confección", instalacion: "Instalación" };

/** Pestaña "Flujos": etiquetas y descripciones de las etapas de producción. */
export function PipelinesSettings({ db }: { db: Db }) {
  return (
    <div className="space-y-4">
      <p className="text-[12.5px] text-ink-soft">Las etapas (y su orden) son fijas porque las usan las órdenes de trabajo; puedes cambiar cómo se llaman y cómo se explican al cliente en el seguimiento.</p>
      <div className="grid gap-4 xl:grid-cols-3">
        {(Object.keys(KIND_LABEL) as WorkKind[]).map((k) => (
          <PipelineForm key={k} kind={k} stages={db.settings.pipelines[k]} />
        ))}
      </div>
    </div>
  );
}

function PipelineForm({ kind, stages }: { kind: WorkKind; stages: WorkStageDef[] }) {
  const [v, setV] = useState<WorkStageDef[]>(() => structuredClone(stages));
  const [error, setError] = useState<string>();
  const dirty = JSON.stringify(v) !== JSON.stringify(stages);
  const save = () => {
    const res = updatePipeline(kind, v);
    if (!res.ok) return setError(res.error);
    setError(undefined);
    toast({ title: `Flujo de ${KIND_LABEL[kind].toLowerCase()} actualizado` });
  };
  return (
    <Panel
      title={KIND_LABEL[kind]}
      description={`${stages.length} etapas`}
      actions={
        <>
          <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => setV(structuredClone(stages))}>
            Descartar
          </Button>
          <Button size="sm" disabled={!dirty} onClick={save}>
            Guardar
          </Button>
        </>
      }
    >
      <ol className="space-y-2.5">
        {v.map((s, i) => (
          <li key={s.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2">
            <span className="pt-7 text-right text-[12px] text-ink-faint tabular-nums">{i + 1}</span>
            <div className="space-y-1">
              <MiniField label={<span className="inline-flex items-center gap-1.5">Etapa <code className="text-[10.5px] font-normal text-ink-faint">{s.id}</code></span>} htmlFor={`stage-${kind}-${s.id}`}>
                <input id={`stage-${kind}-${s.id}`} className={cn(adminInputClass, !s.label.trim() && "border-danger")} value={s.label} onChange={(e) => setV((l) => l.map((x) => (x.id === s.id ? { ...x, label: e.target.value } : x)))} />
              </MiniField>
              <textarea aria-label={`Descripción de ${s.label}`} rows={2} className={cn(adminInputClass, "h-auto py-1.5 text-[12.5px] leading-snug")} value={s.description} onChange={(e) => setV((l) => l.map((x) => (x.id === s.id ? { ...x, description: e.target.value } : x)))} />
            </div>
          </li>
        ))}
      </ol>
      {error && (
        <p role="alert" className="mt-2 text-[12.5px] text-danger">
          {error}
        </p>
      )}
    </Panel>
  );
}
