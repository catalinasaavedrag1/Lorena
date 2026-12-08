"use client";

import Link from "next/link";
import { ChevronDown, ExternalLink, Info } from "lucide-react";
import { use, useMemo, useState } from "react";
import type { Condition, ConfiguratorField, ConfiguratorSchema, ConfiguratorStep, QuoteTrigger } from "@/domain";
import { Button } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/choice";
import { Badge, EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { AdminPage, MiniField, Panel, ReorderButtons, SaveBar, adminInputClass, moveItem } from "@/features/admin/ui";
import { useDb, useHydrated } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate } from "@/lib/format";
import { saveConfigurator } from "@/services/admin/catalog";
import { configuratorPath } from "@/services/catalog";

const KIND_LABELS: Record<ConfiguratorField["kind"], string> = {
  choice: "Opciones",
  "visual-choice": "Opciones ilustradas",
  "multi-choice": "Selección múltiple",
  measurement: "Medida",
  number: "Número",
  text: "Texto",
  textarea: "Texto largo",
  toggle: "Sí / no",
  fabric: "Tela",
  photos: "Fotos",
};

const UNIT_LABELS: Record<string, string> = { fijo: "por pieza", por_metro: "por m de tela", por_metro_lineal: "por m lineal", por_pano: "por paño", por_unidad: "por unidad", por_m2: "por m²" };

/** Condición que nunca se cumple: oculta un campo sin cambiar la estructura del esquema. */
const HIDDEN: Condition = { field: "__oculto_admin", op: "truthy" };
const isHiddenCond = (c?: Condition) => !!c && "field" in c && c.field === HIDDEN.field;

function describeCondition(c: Condition): string {
  if ("all" in c) return c.all.map(describeCondition).join(" y ");
  if ("any" in c) return c.any.map(describeCondition).join(" o ");
  const v = Array.isArray(c.value) ? c.value.join(", ") : c.value;
  const ops: Record<string, string> = { eq: "=", neq: "≠", in: "∈", nin: "∉", truthy: "activo", falsy: "inactivo", gt: ">", gte: "≥", lt: "<", lte: "≤", includes: "incluye" };
  return `${c.field} ${ops[c.op] ?? c.op}${v != null ? ` ${v}` : ""}`;
}

/** Ruta /admin/configuradores/[id]. */
export function ConfiguratorEditorView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const hydrated = useHydrated();
  const db = useDb();
  if (!hydrated) return <PageSkeleton rows={1} />;
  const schema = db.configurators.find((c) => c.id === id);
  if (!schema)
    return (
      <AdminPage title="Configurador no encontrado" breadcrumbs={[{ label: "Catálogo" }, { label: "Configuradores", href: "/admin/configuradores" }, { label: "No encontrado" }]}>
        <EmptyState
          title="No existe este configurador"
          action={
            <Button asChild size="sm">
              <Link href="/admin/configuradores">Volver</Link>
            </Button>
          }
        />
      </AdminPage>
    );
  return <ConfiguratorEditor key={`${schema.id}-${schema.version}`} schema={schema} />;
}

function ConfiguratorEditor({ schema }: { schema: ConfiguratorSchema }) {
  const db = useDb();
  const [draft, setDraft] = useState<ConfiguratorSchema>(() => structuredClone(schema));
  const [saving, setSaving] = useState(false);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(schema), [draft, schema]);
  const tryHref = configuratorPath(db, schema.id);

  const patch = (p: Partial<ConfiguratorSchema>) => setDraft((d) => ({ ...d, ...p }));
  const patchStep = (stepId: string, p: Partial<ConfiguratorStep>) => setDraft((d) => ({ ...d, steps: d.steps.map((s) => (s.id === stepId ? { ...s, ...p } : s)) }));
  const patchField = (stepId: string, fieldId: string, p: Partial<ConfiguratorField>) =>
    setDraft((d) => ({ ...d, steps: d.steps.map((s) => (s.id === stepId ? { ...s, fields: s.fields.map((f) => (f.id === fieldId ? { ...f, ...p } : f)) } : s)) }));
  const patchTrigger = (id: string, p: Partial<QuoteTrigger>) => setDraft((d) => ({ ...d, quoteTriggers: d.quoteTriggers.map((t) => (t.id === id ? { ...t, ...p } : t)) }));

  const save = async () => {
    setSaving(true);
    const res = await saveConfigurator(draft);
    setSaving(false);
    if (!res.ok) return toast.error("No se pudo guardar", res.error);
    toast({ title: "Configurador guardado", description: `Versión ${res.value.version}. Los cambios ya se aplican en la tienda.`, action: { label: "Probar en la tienda", href: tryHref } });
  };

  // Los pasos especiales (contacto, resumen) se mantienen al final.
  const movable = draft.steps.filter((s) => !s.component);

  return (
    <AdminPage
      title={draft.name || schema.name}
      breadcrumbs={[{ label: "Catálogo" }, { label: "Configuradores", href: "/admin/configuradores" }, { label: schema.name }]}
      meta={
        <>
          <Badge tone={schema.active ? "success" : "neutral"} dot>
            {schema.active ? "Activo" : "Inactivo"}
          </Badge>
          <span className="text-[12px] text-ink-soft">
            v{schema.version} · actualizado {formatDate(schema.updatedAt)}
          </span>
        </>
      }
      actions={
        <Button asChild variant="secondary" size="sm">
          <Link href={tryHref}>
            <ExternalLink /> Probar en la tienda
          </Link>
        </Button>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        id="configurator-form"
        noValidate
      >
        <Notice tone="info" className="mb-4">
          Edita textos, límites, valores por defecto y opciones. La estructura (identificadores de pasos, campos y opciones) se conserva porque la usan el motor de precios y la validación. Los recargos se expresan en pesos <strong>netos, sin IVA</strong>.
        </Notice>

        <Panel title="General" className="mb-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MiniField label="Nombre" htmlFor="cfg-name" error={!draft.name.trim() ? "El nombre es obligatorio" : undefined}>
              <input id="cfg-name" className={adminInputClass} value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
            </MiniField>
            <MiniField label="Bajada" htmlFor="cfg-tag" className="lg:col-span-2">
              <input id="cfg-tag" className={adminInputClass} value={draft.tagline} onChange={(e) => patch({ tagline: e.target.value })} />
            </MiniField>
            <div className="flex items-end pb-1">
              <Switch checked={draft.active} onCheckedChange={(active) => patch({ active })} label="Activo en la tienda" />
            </div>
            <MiniField label="Descripción" htmlFor="cfg-desc" className="sm:col-span-2 lg:col-span-2">
              <textarea id="cfg-desc" rows={2} className={cn(adminInputClass, "h-auto py-1.5")} value={draft.description} onChange={(e) => patch({ description: e.target.value })} />
            </MiniField>
            <MiniField label="Plazo mínimo (días hábiles)" htmlFor="cfg-lmin" error={draft.leadTime.min > draft.leadTime.max ? "El mínimo supera al máximo" : undefined}>
              <input id="cfg-lmin" type="number" min={0} className={adminInputClass} value={draft.leadTime.min} onChange={(e) => patch({ leadTime: { ...draft.leadTime, min: Number(e.target.value) } })} />
            </MiniField>
            <MiniField label="Plazo máximo" htmlFor="cfg-lmax">
              <input id="cfg-lmax" type="number" min={0} className={adminInputClass} value={draft.leadTime.max} onChange={(e) => patch({ leadTime: { ...draft.leadTime, max: Number(e.target.value) } })} />
            </MiniField>
          </div>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <nav aria-label="Pasos del configurador" className="lg:sticky lg:top-28 lg:self-start">
            <p className="mb-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-faint uppercase">Pasos</p>
            <ol className="space-y-px text-[13px]">
              {draft.steps.map((s, i) => (
                <li key={s.id}>
                  <a href={`#paso-${s.id}`} className="flex gap-2 rounded-sm px-2 py-1 text-ink-soft hover:bg-linen hover:text-ink">
                    <span className="w-4 text-right text-ink-faint tabular-nums">{i + 1}</span>
                    <span className="truncate">{s.shortTitle || s.title}</span>
                  </a>
                </li>
              ))}
              <li>
                <a href="#disparadores" className="flex gap-2 rounded-sm px-2 py-1 text-ink-soft hover:bg-linen hover:text-ink">
                  <span className="w-4" />
                  Disparadores
                </a>
              </li>
            </ol>
          </nav>

          <div className="min-w-0 space-y-3">
            {draft.steps.map((step) => {
              const mi = movable.findIndex((s) => s.id === step.id);
              return (
                <details key={step.id} id={`paso-${step.id}`} open={draft.steps[0]?.id === step.id} className="group scroll-mt-28 rounded-md border border-line bg-surface">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                    <ChevronDown className="size-4 shrink-0 text-ink-soft transition-transform group-open:rotate-180" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold text-ink">{step.title}</span>
                      <span className="block text-[12px] text-ink-soft">
                        {step.component ? (step.component === "contact" ? "Paso especial: datos de contacto" : "Paso especial: resumen") : `${step.fields.length} campos`}
                        {step.scope === "item" && " · se repite por pieza"}
                        {step.visibleIf && ` · visible si ${describeCondition(step.visibleIf)}`}
                      </span>
                    </span>
                    {mi >= 0 && (
                      <span onClick={(e) => e.preventDefault()}>
                        <ReorderButtons
                          index={mi}
                          count={movable.length}
                          label={`paso ${step.title}`}
                          onMove={(from, to) => {
                            const reordered = moveItem(movable, from, to);
                            patch({ steps: [...reordered, ...draft.steps.filter((s) => s.component)] });
                          }}
                        />
                      </span>
                    )}
                  </summary>
                  <div className="space-y-3 border-t border-line px-4 py-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <MiniField label="Título del paso" htmlFor={`st-${step.id}`}>
                        <input id={`st-${step.id}`} className={adminInputClass} value={step.title} onChange={(e) => patchStep(step.id, { title: e.target.value })} />
                      </MiniField>
                      <MiniField label="Título corto (barra de progreso)" htmlFor={`ss-${step.id}`}>
                        <input id={`ss-${step.id}`} className={adminInputClass} value={step.shortTitle} onChange={(e) => patchStep(step.id, { shortTitle: e.target.value })} />
                      </MiniField>
                      <MiniField label="Descripción" htmlFor={`sd-${step.id}`}>
                        <input id={`sd-${step.id}`} className={adminInputClass} value={step.description ?? ""} onChange={(e) => patchStep(step.id, { description: e.target.value || undefined })} />
                      </MiniField>
                    </div>
                    {step.fields.length > 0 && (
                      <ul className="space-y-2">
                        {step.fields.map((f) => (
                          <FieldEditor key={f.id} field={f} onChange={(p) => patchField(step.id, f.id, p)} />
                        ))}
                      </ul>
                    )}
                  </div>
                </details>
              );
            })}

            <Panel id="disparadores" title="Disparadores de cotización" description="Cuando se cumple la condición, el precio pasa a ser referencial y la solicitud requiere revisión del equipo." className="scroll-mt-28">
              {draft.quoteTriggers.length === 0 ? (
                <p className="text-[13px] text-ink-soft">Este configurador no tiene disparadores.</p>
              ) : (
                <ul className="space-y-2.5">
                  {draft.quoteTriggers.map((t) => {
                    const simple = "field" in t.when && ["gt", "gte", "lt", "lte"].includes(t.when.op) && typeof t.when.value === "number" ? t.when : null;
                    return (
                      <li key={t.id} className="grid gap-2 rounded-md border border-line bg-white p-2.5 sm:grid-cols-[1fr_10rem]">
                        <MiniField label={`Mensaje (${describeCondition(t.when)})`} htmlFor={`tr-${t.id}`}>
                          <input id={`tr-${t.id}`} className={adminInputClass} value={t.reason} onChange={(e) => patchTrigger(t.id, { reason: e.target.value })} />
                        </MiniField>
                        {simple ? (
                          <MiniField label={`Umbral (${simple.field} ${simple.op === "gt" ? ">" : simple.op === "gte" ? "≥" : simple.op === "lt" ? "<" : "≤"})`} htmlFor={`tv-${t.id}`}>
                            <input id={`tv-${t.id}`} type="number" className={adminInputClass} value={simple.value as number} onChange={(e) => patchTrigger(t.id, { when: { ...simple, value: Number(e.target.value) } })} />
                          </MiniField>
                        ) : (
                          <p className="self-end text-[12px] text-ink-faint">Condición compuesta (no editable).</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
        </div>

        <SaveBar dirty={dirty} saving={saving} form="configurator-form" onReset={() => setDraft(structuredClone(schema))} />
      </form>
    </AdminPage>
  );
}

function FieldEditor({ field: f, onChange }: { field: ConfiguratorField; onChange: (p: Partial<ConfiguratorField>) => void }) {
  const numeric = f.kind === "measurement" || f.kind === "number";
  const hidden = isHiddenCond(f.visibleIf);
  const conditional = !!f.visibleIf && !hidden;
  const rangeError = numeric && f.min != null && f.max != null && f.min > f.max ? "El mínimo supera al máximo" : undefined;
  const defaultError = numeric && typeof f.default === "number" && ((f.min != null && f.default < f.min) || (f.max != null && f.default > f.max)) ? "Fuera del rango" : undefined;
  const allDisabled = !!f.options?.length && f.options.every((o) => o.disabled);
  const id = (k: string) => `f-${f.id}-${k}`;
  return (
    <li className={cn("rounded-md border border-line bg-white p-2.5", hidden && "opacity-70")}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{KIND_LABELS[f.kind]}</Badge>
        <code className="text-[11px] text-ink-faint">{f.id}</code>
        {f.unit && <span className="text-[11.5px] text-ink-faint">({f.unit})</span>}
        {conditional && (
          <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-soft">
            <Info className="size-3" aria-hidden /> visible si {describeCondition(f.visibleIf!)}
          </span>
        )}
        <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1">
          <Checkbox label="Requerido" checked={!!f.required} onCheckedChange={(required) => onChange({ required })} />
          <Checkbox
            label="Visible"
            checked={!hidden}
            disabled={conditional || (!!f.required && !hidden)}
            onCheckedChange={(on) => onChange({ visibleIf: on ? undefined : HIDDEN })}
            description={conditional ? "Visibilidad condicionada" : f.required && !hidden ? "Quita «requerido» para ocultar" : undefined}
          />
        </span>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <MiniField label="Etiqueta" htmlFor={id("label")} error={!f.label.trim() ? "Obligatoria" : undefined}>
          <input id={id("label")} className={adminInputClass} value={f.label} onChange={(e) => onChange({ label: e.target.value })} />
        </MiniField>
        <MiniField label="Ayuda" htmlFor={id("help")}>
          <input id={id("help")} className={adminInputClass} value={f.help ?? ""} onChange={(e) => onChange({ help: e.target.value || undefined })} />
        </MiniField>
      </div>
      {numeric && (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <MiniField label="Mínimo" htmlFor={id("min")} error={rangeError}>
            <input id={id("min")} type="number" className={adminInputClass} value={f.min ?? ""} onChange={(e) => onChange({ min: e.target.value === "" ? undefined : Number(e.target.value) })} />
          </MiniField>
          <MiniField label="Máximo" htmlFor={id("max")}>
            <input id={id("max")} type="number" className={adminInputClass} value={f.max ?? ""} onChange={(e) => onChange({ max: e.target.value === "" ? undefined : Number(e.target.value) })} />
          </MiniField>
          <MiniField label="Paso" htmlFor={id("step")}>
            <input id={id("step")} type="number" min={0} className={adminInputClass} value={f.step ?? ""} onChange={(e) => onChange({ step: e.target.value === "" ? undefined : Number(e.target.value) })} />
          </MiniField>
          <MiniField label="Por defecto" htmlFor={id("def")} error={defaultError}>
            <input id={id("def")} type="number" className={adminInputClass} value={typeof f.default === "number" ? f.default : ""} onChange={(e) => onChange({ default: e.target.value === "" ? undefined : Number(e.target.value) })} />
          </MiniField>
        </div>
      )}
      {(f.kind === "text" || f.kind === "textarea") && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <MiniField label="Texto de ejemplo (placeholder)" htmlFor={id("ph")}>
            <input id={id("ph")} className={adminInputClass} value={f.placeholder ?? ""} onChange={(e) => onChange({ placeholder: e.target.value || undefined })} />
          </MiniField>
        </div>
      )}
      {f.kind === "toggle" && (
        <div className="mt-2 flex flex-wrap items-end gap-4">
          <Checkbox label="Activado por defecto" checked={f.default === true} onCheckedChange={(on) => onChange({ default: on })} />
          {f.priceDelta != null && (
            <MiniField label={`Recargo neto ${f.priceUnit ? UNIT_LABELS[f.priceUnit] : ""}`} htmlFor={id("delta")}>
              <input id={id("delta")} type="number" min={0} className={cn(adminInputClass, "w-36")} value={f.priceDelta} onChange={(e) => onChange({ priceDelta: Number(e.target.value) || 0 })} />
            </MiniField>
          )}
        </div>
      )}
      {f.options && f.options.length > 0 && (
        <div className="mt-2">
          {(f.kind === "choice" || f.kind === "visual-choice") && (
            <MiniField label="Opción por defecto" htmlFor={id("defopt")} className="mb-2 max-w-xs">
              <select id={id("defopt")} className={adminInputClass} value={typeof f.default === "string" ? f.default : ""} onChange={(e) => onChange({ default: e.target.value || undefined })}>
                <option value="">Sin opción por defecto</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value} disabled={o.disabled}>
                    {o.label}
                  </option>
                ))}
              </select>
            </MiniField>
          )}
          {allDisabled && <p className="mb-1.5 text-[12px] text-danger">Todas las opciones están inactivas.</p>}
          <div className="overflow-x-auto rounded-sm border border-line">
            <table className="w-full min-w-[36rem] text-[12.5px]">
              <caption className="sr-only">Opciones de {f.label}</caption>
              <thead className="bg-linen/50 text-left text-ink-soft">
                <tr>
                  <th scope="col" className="px-2 py-1 font-medium">
                    Opción
                  </th>
                  <th scope="col" className="px-2 py-1 font-medium">
                    Descripción
                  </th>
                  <th scope="col" className="px-2 py-1 text-right font-medium">
                    Recargo neto
                  </th>
                  <th scope="col" className="px-2 py-1 text-center font-medium">
                    Activa
                  </th>
                </tr>
              </thead>
              <tbody>
                {f.options.map((o, i) => {
                  const set = (p: Partial<typeof o>) => onChange({ options: f.options!.map((x, k) => (k === i ? { ...x, ...p } : x)) });
                  return (
                    <tr key={o.value} className="border-t border-line">
                      <td className="px-2 py-1">
                        <input aria-label={`Etiqueta de la opción ${o.value}`} className={cn(adminInputClass, "h-8")} value={o.label} onChange={(e) => set({ label: e.target.value })} />
                      </td>
                      <td className="px-2 py-1">
                        <input aria-label={`Descripción de la opción ${o.label}`} className={cn(adminInputClass, "h-8")} value={o.description ?? ""} onChange={(e) => set({ description: e.target.value || undefined })} />
                      </td>
                      <td className="px-2 py-1 text-right whitespace-nowrap">
                        {o.priceDelta != null ? (
                          <span className="inline-flex items-center gap-1">
                            <input aria-label={`Recargo neto de ${o.label}`} type="number" min={0} className={cn(adminInputClass, "h-8 w-24 text-right")} value={o.priceDelta} onChange={(e) => set({ priceDelta: Number(e.target.value) || 0 })} />
                            <span className="text-[11px] text-ink-faint">{UNIT_LABELS[o.priceUnit ?? "fijo"]}</span>
                          </span>
                        ) : (
                          <span className="text-ink-faint" title="Sin recargo">
                            {formatCLP(0)}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-1 text-center">
                        <input type="checkbox" aria-label={`Opción ${o.label} activa`} className="size-4 cursor-pointer accent-[var(--brand-olive-deep)]" checked={!o.disabled} onChange={(e) => set({ disabled: e.target.checked ? undefined : true })} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </li>
  );
}
