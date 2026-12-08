"use client";

import Link from "next/link";
import { AlertTriangle, Calculator, ExternalLink, Pencil, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import type { ConfigValues, ConfiguratorSchema, Coupon, Db, PricingRule, PricingRuleSet } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Tabs } from "@/components/ui/disclosure";
import { Badge, EmptyState, Notice } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { AdminPage, ConfirmDelete, MiniField, Panel, SaveBar, adminInputClass } from "@/features/admin/ui";
import { useDb, useHydrated } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, formatNumber } from "@/lib/format";
import { savePricingRules } from "@/services/admin/catalog";
import { deleteCoupon, saveCoupon, setCouponActive, updateSamples } from "@/services/admin/settings";
import { configuratorPath } from "@/services/catalog";
import { defaultValues, effectiveValues } from "@/services/configurator/schema";
import { priceSingle } from "@/services/pricing/engine";

const UNIT_SUFFIX: Record<PricingRule["unit"], string> = { CLP: "$", "CLP/m": "$/m", "CLP/m²": "$/m²", "%": "%", cm: "cm", factor: "×", días: "días", un: "un" };

type Drafts = Record<string, Record<string, string>>;

const toDraft = (set: PricingRuleSet) => Object.fromEntries(set.rules.map((r) => [r.key, String(r.value)]));
const ruleError = (raw: string | undefined) => {
  if (raw == null) return undefined;
  if (raw.trim() === "" || !Number.isFinite(Number(raw))) return "Ingresa un número";
  if (Number(raw) < 0) return "No puede ser negativo";
  return undefined;
};
/** Reglas con los valores del borrador aplicados (los inválidos conservan el valor guardado). */
function applyDraft(set: PricingRuleSet, draft: Record<string, string> | undefined): PricingRule[] {
  return set.rules.map((r) => {
    const raw = draft?.[r.key];
    return raw != null && !ruleError(raw) ? { ...r, value: Number(raw) } : r;
  });
}
const isDirty = (set: PricingRuleSet, draft: Record<string, string> | undefined) => !!draft && set.rules.some((r) => draft[r.key] != null && draft[r.key] !== String(r.value));

/** Ruta /admin/precios. */
export function PricingAdmin() {
  const hydrated = useHydrated();
  const db = useDb();
  const taxPct = Math.round(db.settings.taxRate * 1000) / 10;
  return (
    <AdminPage
      title="Precios"
      breadcrumbs={[{ label: "Catálogo" }, { label: "Precios" }]}
      description="Parámetros de cálculo de la confección a medida, parámetros generales, muestras y cupones."
    >
      <Notice tone="info" className="mb-4" title="Montos netos, sin IVA">
        Todos los montos de las reglas de cálculo y los recargos de los configuradores son <strong>netos (sin IVA)</strong>. El IVA ({formatNumber(taxPct)} %) se suma al final del cálculo, y la tienda muestra los precios con IVA incluido.
      </Notice>
      {!hydrated ? (
        <div className="h-64 animate-pulse rounded-md bg-linen/60" />
      ) : (
        <Tabs
          tabs={[
            { id: "reglas", label: "Reglas por configurador", content: <RuleSetsEditor db={db} /> },
            { id: "generales", label: "Generales y muestras", content: <GeneralParams db={db} /> },
            { id: "cupones", label: `Cupones (${db.settings.coupons.length})`, content: <CouponsPanel coupons={db.settings.coupons} /> },
          ]}
        />
      )}
    </AdminPage>
  );
}

// ——— Reglas por configurador

function RuleSetsEditor({ db }: { db: Db }) {
  const sets = db.pricing.filter((s) => s.id !== "global");
  const [activeId, setActiveId] = useState<string>(sets[0]?.id ?? "");
  const [drafts, setDrafts] = useState<Drafts>({});
  const [saving, setSaving] = useState(false);
  const set = sets.find((s) => s.id === activeId) ?? sets[0];
  if (!set) return <EmptyState title="No hay reglas de precio" />;
  const draft = drafts[set.id];
  const dirty = isDirty(set, draft);
  const invalid = set.rules.some((r) => ruleError(draft?.[r.key]));
  const schema = db.configurators.find((c) => c.id === set.id);

  const save = async () => {
    if (invalid) return toast.error("Revisa los valores marcados");
    setSaving(true);
    const res = await savePricingRules(set.id, applyDraft(set, draft));
    setSaving(false);
    if (!res.ok) return toast.error("No se pudo guardar", res.error);
    setDrafts((d) => ({ ...d, [set.id]: {} }));
    toast({ title: "Reglas guardadas", description: `${set.name}. Los nuevos precios ya se aplican en la tienda.` });
  };

  return (
    <form
      id="pricing-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="grid gap-4 lg:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[12rem_minmax(0,1fr)_22rem]">
        <div>
          <label htmlFor="ruleset-select" className="mb-1 block text-[12.5px] font-medium text-ink lg:hidden">
            Configurador
          </label>
          <select id="ruleset-select" className={cn(adminInputClass, "lg:hidden")} value={set.id} onChange={(e) => setActiveId(e.target.value)}>
            {sets.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {isDirty(s, drafts[s.id]) ? " (sin guardar)" : ""}
              </option>
            ))}
          </select>
          <ul className="hidden space-y-px lg:block" aria-label="Conjuntos de reglas">
            {sets.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={s.id === set.id ? "true" : undefined}
                  onClick={() => setActiveId(s.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left text-[13px] text-ink-soft hover:bg-linen hover:text-ink",
                    s.id === set.id && "bg-linen font-medium text-ink",
                  )}
                >
                  <span className="truncate">{s.name}</span>
                  {isDirty(s, drafts[s.id]) && <span className="size-1.5 shrink-0 rounded-full bg-terracotta" title="Cambios sin guardar" aria-label="Cambios sin guardar" />}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-sans text-[15px] font-semibold tracking-normal text-ink">{set.name}</h2>
              <p className="text-[12.5px] text-ink-soft">{set.description}</p>
            </div>
            <span className="text-[12px] text-ink-faint">Actualizado {formatDate(set.updatedAt)}</span>
          </div>
          <RuleTable set={set} draft={draft} onChange={(key, value) => setDrafts((d) => ({ ...d, [set.id]: { ...d[set.id], [key]: value } }))} />
          {schema && (
            <p className="text-[12.5px] text-ink-soft">
              Los recargos de las opciones (forros, accesorios, terminaciones) se editan en el{" "}
              <Link href={`/admin/configuradores/${schema.id}`} className="text-olive-deep underline underline-offset-4">
                configurador {schema.name}
              </Link>
              .
            </p>
          )}
        </div>

        {schema && (
          <div className="lg:col-start-2 xl:col-start-auto">
            <TestCalculator key={schema.id} db={db} schema={schema} draftRules={applyDraft(set, draft)} dirty={dirty} />
          </div>
        )}
      </div>
      <SaveBar dirty={dirty} saving={saving} form="pricing-form" onReset={() => setDrafts((d) => ({ ...d, [set.id]: {} }))} label="Guardar reglas" />
    </form>
  );
}

/** Tabla de parámetros agrupados. `draft` guarda los textos tecleados por clave. */
function RuleTable({ set, draft, onChange }: { set: PricingRuleSet; draft?: Record<string, string>; onChange: (key: string, value: string) => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, PricingRule[]>();
    for (const r of set.rules) m.set(r.group, [...(m.get(r.group) ?? []), r]);
    return [...m];
  }, [set.rules]);
  return (
    <div className="overflow-hidden rounded-md border border-line bg-surface">
      <table className="w-full text-[13px]">
        <caption className="sr-only">Parámetros de {set.name}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Parámetro</th>
            <th scope="col">Valor</th>
          </tr>
        </thead>
        {groups.map(([group, rules]) => (
          <tbody key={group} className="border-b border-line last:border-b-0">
            <tr>
              <th colSpan={2} scope="colgroup" className="bg-linen/50 px-3 py-1.5 text-left text-[11px] font-semibold tracking-[0.1em] text-ink-soft uppercase">
                {group}
              </th>
            </tr>
            {rules.map((r) => {
              const raw = draft?.[r.key] ?? String(r.value);
              const err = ruleError(draft?.[r.key]);
              const changed = draft?.[r.key] != null && draft[r.key] !== String(r.value);
              const id = `rule-${set.id}-${r.key}`;
              return (
                <tr key={r.key} className="border-t border-line first:border-t-0">
                  <td className="px-3 py-1.5 align-top">
                    <label htmlFor={id} className="block text-ink">
                      {r.label}
                      {changed && <span className="ml-1.5 text-[11px] text-terracotta">(modificado · antes {formatNumber(r.value, 2)})</span>}
                    </label>
                    {r.help && <span className="block text-[12px] text-ink-faint">{r.help}</span>}
                  </td>
                  <td className="w-40 px-3 py-1.5 align-top">
                    <div className="relative">
                      <input
                        id={id}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        className={cn(adminInputClass, "h-8 pr-11 text-right tabular-nums", err && "border-danger")}
                        value={raw}
                        aria-invalid={!!err || undefined}
                        aria-describedby={err ? `${id}-err` : undefined}
                        onChange={(e) => onChange(r.key, e.target.value)}
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[11.5px] text-ink-faint">{UNIT_SUFFIX[r.unit]}</span>
                    </div>
                    {err && (
                      <p id={`${id}-err`} role="alert" className="mt-0.5 text-[11.5px] text-danger">
                        {err}
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

/**
 * Calculadora de prueba: precio de la configuración por defecto del
 * configurador (medidas editables), con las reglas guardadas y con el borrador.
 */
function TestCalculator({ db, schema, draftRules, dirty }: { db: Db; schema: ConfiguratorSchema; draftRules: PricingRule[]; dirty: boolean }) {
  const [values, setValues] = useState<ConfigValues>(() => defaultValues(schema));
  const numericFields = useMemo(
    () =>
      schema.steps
        .flatMap((s) => s.fields)
        .filter((f) => (f.kind === "measurement" || f.kind === "number") && !f.visibleIf)
        .slice(0, 6),
    [schema],
  );
  const fabricField = useMemo(() => schema.steps.flatMap((s) => s.fields).find((f) => f.kind === "fabric" && f.fabricApplication), [schema]);
  const fabricOptions = useMemo(() => (fabricField ? db.fabrics.filter((f) => f.active && f.applications.includes(fabricField.fabricApplication!)) : []), [db.fabrics, fabricField]);
  const fabricValue = fabricField ? (values[fabricField.id] as { fabricId?: string } | undefined)?.fabricId ?? "" : "";

  const result = useMemo(() => {
    try {
      const eff = effectiveValues(schema, values);
      const saved = priceSingle(schema, eff, { fabrics: db.fabrics, pricing: db.pricing, applications: db.fabricApplications });
      const pricing = db.pricing.map((p) => (p.id === schema.id ? { ...p, rules: draftRules } : p));
      const draft = priceSingle(schema, eff, { fabrics: db.fabrics, pricing, applications: db.fabricApplications });
      return { saved, draft };
    } catch {
      return null;
    }
  }, [schema, values, db.fabrics, db.pricing, db.fabricApplications, draftRules]);

  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-1.5">
          <Calculator className="size-4 text-ink-soft" aria-hidden /> Calculadora de prueba
        </span>
      }
      description="Configuración por defecto del configurador. Ajusta medidas o tela para ver el efecto de las reglas."
      actions={
        <Link href={configuratorPath(db, schema.id)} className="inline-flex items-center gap-1 text-[12px] text-olive-deep hover:underline">
          <ExternalLink className="size-3.5" aria-hidden /> Tienda
        </Link>
      }
      className="xl:sticky xl:top-28"
    >
      <div className="grid grid-cols-2 gap-2">
        {numericFields.map((f) => (
          <MiniField key={f.id} label={`${f.label}${f.unit ? ` (${f.unit})` : ""}`} htmlFor={`calc-${f.id}`}>
            <input
              id={`calc-${f.id}`}
              type="number"
              className={cn(adminInputClass, "h-8 tabular-nums")}
              min={f.min}
              max={f.max}
              step={f.step ?? "any"}
              value={typeof values[f.id] === "number" ? (values[f.id] as number) : ""}
              onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value === "" ? undefined : Number(e.target.value) }))}
            />
          </MiniField>
        ))}
        {fabricField && (
          <MiniField label="Tela" htmlFor="calc-fabric" className="col-span-2" help={!fabricValue ? "Sin elegir: se usa la tela compatible más económica." : undefined}>
            <select
              id="calc-fabric"
              className={cn(adminInputClass, "h-8")}
              value={fabricValue}
              onChange={(e) => {
                const fab = fabricOptions.find((f) => f.id === e.target.value);
                setValues((v) => ({ ...v, [fabricField.id]: fab ? { fabricId: fab.id, variantId: fab.variants[0]?.id } : undefined }));
              }}
            >
              <option value="">Tela de referencia</option>
              {fabricOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} · {formatCLP(f.pricePerMeter)}/m
                </option>
              ))}
            </select>
          </MiniField>
        )}
      </div>
      {!result ? (
        <Notice tone="warning" className="mt-3">
          No fue posible calcular con estos valores.
        </Notice>
      ) : (
        <div className="mt-3 space-y-2" aria-live="polite">
          {result.draft.requiresReview && (
            <p className="flex items-start gap-1.5 rounded-sm bg-sand/40 px-2 py-1.5 text-[12px] text-ink">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                <strong>Requiere revisión:</strong> {result.draft.reviewReasons.join(" ")}
              </span>
            </p>
          )}
          <ul className="divide-y divide-line text-[12.5px]">
            {result.draft.lines.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 py-1">
                <span className="min-w-0">
                  <span className="block text-ink">{l.label}</span>
                  {l.detail && <span className="block text-[11.5px] text-ink-faint">{l.detail}</span>}
                </span>
                <span className="shrink-0 tabular-nums">{formatCLP(l.amount)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-0.5 border-t border-line-strong pt-2 text-[12.5px]">
            <Row label="Neto (sin IVA)" value={formatCLP(result.draft.net)} />
            <Row label={`IVA ${formatNumber(result.draft.taxRate * 100)} %`} value={formatCLP(result.draft.tax)} />
            <Row label="Total con IVA" value={formatCLP(result.draft.total)} strong />
            {result.draft.range && <Row label="Rango referencial" value={`${formatCLP(result.draft.range.min)} – ${formatCLP(result.draft.range.max)}`} />}
            <Row label={`Abono ${Math.round(result.draft.depositPct * 100)} %`} value={formatCLP(result.draft.deposit)} />
          </dl>
          {dirty && (
            <p className="rounded-sm bg-linen px-2 py-1.5 text-[12px] text-ink-soft">
              Con las reglas guardadas: <span className="text-ink tabular-nums">{formatCLP(result.saved.total)}</span>{" "}
              <DeltaText value={result.draft.total - result.saved.total} />
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-3", strong && "text-[14px] font-semibold text-ink")}>
      <dt className={strong ? undefined : "text-ink-soft"}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function DeltaText({ value }: { value: number }) {
  if (value === 0) return <span>(sin diferencia)</span>;
  return (
    <span>
      ({value > 0 ? "+" : "−"}
      {formatCLP(Math.abs(value))} con los cambios)
    </span>
  );
}

// ——— Generales y muestras

function GeneralParams({ db }: { db: Db }) {
  const global = db.pricing.find((s) => s.id === "global");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  if (!global) return null;
  const dirty = isDirty(global, draft);
  const invalid = global.rules.some((r) => ruleError(draft[r.key]));
  const save = async () => {
    if (invalid) return toast.error("Revisa los valores marcados");
    const next = applyDraft(global, draft);
    const tax = next.find((r) => r.key === "taxRate")?.value ?? 19;
    const dep = next.find((r) => r.key === "depositPct")?.value ?? 50;
    if (tax > 50) return toast.error("El IVA debe estar entre 0 % y 50 %");
    if (dep > 100) return toast.error("El abono debe estar entre 0 % y 100 %");
    setSaving(true);
    const res = await savePricingRules("global", next);
    setSaving(false);
    if (!res.ok) return toast.error("No se pudo guardar", res.error);
    setDraft({});
    toast({ title: "Parámetros generales guardados" });
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form
        id="global-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Panel
          title="Parámetros generales"
          description="IVA y abono también aparecen en Configuración › Pagos e impuestos; ambos lugares quedan sincronizados."
          actions={
            <>
              <Button variant="ghost" size="sm" disabled={!dirty || saving} onClick={() => setDraft({})}>
                Descartar
              </Button>
              <Button type="submit" size="sm" loading={saving} disabled={!dirty}>
                Guardar
              </Button>
            </>
          }
          flush
        >
          <RuleTable set={global} draft={draft} onChange={(key, value) => setDraft((d) => ({ ...d, [key]: value }))} />
        </Panel>
      </form>
      <SamplesForm samples={db.settings.samples} />
    </div>
  );
}

/** Formulario de condiciones de muestras (también se usa en Configuración). */
export function SamplesForm({ samples }: { samples: Db["settings"]["samples"] }) {
  const [v, setV] = useState(() => ({ ...samples }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const dirty = JSON.stringify(v) !== JSON.stringify(samples);
  const fields: Array<{ key: keyof typeof v; label: string; suffix?: string; help?: string }> = [
    { key: "unitPrice", label: "Precio por muestra adicional", suffix: "$", help: "Precio final al cliente." },
    { key: "freeCount", label: "Muestras sin costo por solicitud", suffix: "un" },
    { key: "maxPerRequest", label: "Máximo de muestras por solicitud", suffix: "un" },
    { key: "shippingCost", label: "Costo de envío de muestras", suffix: "$" },
  ];
  const save = async () => {
    setSaving(true);
    const res = await updateSamples(v);
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setError(undefined);
    toast({ title: "Muestras actualizadas" });
  };
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Panel
        title="Muestras de tela"
        description="Condiciones del pedido de muestras en la tienda."
        actions={
          <>
            <Button variant="ghost" size="sm" disabled={!dirty || saving} onClick={() => setV({ ...samples })}>
              Descartar
            </Button>
            <Button type="submit" size="sm" loading={saving} disabled={!dirty}>
              Guardar
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <Field key={f.key} label={f.label} help={f.help}>
              {(a) => <Input {...a} type="number" min={0} className="h-9 text-sm tabular-nums" suffix={f.suffix} value={Number.isFinite(v[f.key]) ? v[f.key] : ""} onChange={(e) => setV((s) => ({ ...s, [f.key]: e.target.value === "" ? Number.NaN : Number(e.target.value) }))} />}
            </Field>
          ))}
        </div>
        {error && (
          <p role="alert" className="mt-2 text-[12.5px] text-danger">
            {error}
          </p>
        )}
      </Panel>
    </form>
  );
}

// ——— Cupones

function CouponsPanel({ coupons }: { coupons: Coupon[] }) {
  const [editing, setEditing] = useState<{ coupon?: Coupon } | null>(null);
  return (
    <Panel
      title="Cupones de descuento"
      description="Se aplican al subtotal con IVA de productos, telas por metro y confección a medida del carrito. No aplican a muestras ni a abonos de cotizaciones."
      actions={
        <Button size="sm" onClick={() => setEditing({})}>
          <Plus /> Nuevo cupón
        </Button>
      }
      flush
    >
      {coupons.length === 0 ? (
        <EmptyState title="Sin cupones" description="Crea un cupón para ofrecer descuentos en la tienda." className="py-8" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-[13px]">
            <caption className="sr-only">Cupones</caption>
            <thead className="border-b border-line text-left text-[12px] text-ink-soft">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Código
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Descripción
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Descuento
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Compra mínima
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Activo
                </th>
                <th scope="col" className="px-3 py-2">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.code} className="border-b border-line last:border-0">
                  <td className="px-3 py-1.5 font-mono text-[12.5px] font-medium">{c.code}</td>
                  <td className="px-3 py-1.5 text-ink-soft">{c.description}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{c.kind === "percent" ? `${c.value} %` : formatCLP(c.value)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{c.minSubtotal ? formatCLP(c.minSubtotal) : "—"}</td>
                  <td className="px-3 py-1.5">
                    <Switch checked={c.active} onCheckedChange={(on) => setCouponActive(c.code, on)} label={<span className="sr-only">{c.active ? `Desactivar ${c.code}` : `Activar ${c.code}`}</span>} />
                  </td>
                  <td className="px-3 py-1.5 text-right whitespace-nowrap">
                    <IconButton size="sm" label={`Editar ${c.code}`} onClick={() => setEditing({ coupon: c })}>
                      <Pencil />
                    </IconButton>
                    <ConfirmDelete
                      itemName={`el cupón ${c.code}`}
                      onConfirm={() => {
                        deleteCoupon(c.code);
                        toast({ title: "Cupón eliminado", description: c.code });
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <CouponDialog coupon={editing.coupon} onClose={() => setEditing(null)} />}
    </Panel>
  );
}

function CouponDialog({ coupon, onClose }: { coupon?: Coupon; onClose: () => void }) {
  const [v, setV] = useState<Coupon>(() => coupon ?? { code: "", kind: "percent", value: 10, minSubtotal: undefined, description: "", active: true });
  const [error, setError] = useState<string>();
  const set = <K extends keyof Coupon>(k: K, value: Coupon[K]) => setV((s) => ({ ...s, [k]: value }));
  const submit = () => {
    if (!v.description.trim()) return setError("Escribe una descripción para el cliente.");
    const res = saveCoupon({ ...v, description: v.description.trim() }, coupon?.code);
    if (!res.ok) return setError(res.error);
    toast({ title: coupon ? "Cupón actualizado" : "Cupón creado", description: res.value.code });
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={coupon ? `Editar cupón ${coupon.code}` : "Nuevo cupón"}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="sm" onClick={submit}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Código" help="Mayúsculas, números o guion.">
          {(a) => <Input {...a} className="h-9 font-mono text-[13px] uppercase" value={v.code} onChange={(e) => set("code", e.target.value.toUpperCase())} />}
        </Field>
        <Field label="Tipo">
          {(a) => (
            <Select {...a} className="h-9 text-sm" value={v.kind} onChange={(e) => set("kind", e.target.value as Coupon["kind"])}>
              <option value="percent">Porcentaje</option>
              <option value="fixed">Monto fijo</option>
            </Select>
          )}
        </Field>
        <Field label={v.kind === "percent" ? "Descuento (%)" : "Descuento ($, con IVA)"}>
          {(a) => <Input {...a} type="number" min={1} className="h-9 text-sm" suffix={v.kind === "percent" ? "%" : "$"} value={v.value} onChange={(e) => set("value", Number(e.target.value))} />}
        </Field>
        <Field label="Compra mínima ($, con IVA)" optional>
          {(a) => <Input {...a} type="number" min={0} className="h-9 text-sm" value={v.minSubtotal ?? ""} onChange={(e) => set("minSubtotal", e.target.value === "" ? undefined : Number(e.target.value))} />}
        </Field>
        <div className="sm:col-span-2">
          <Field label="Descripción visible para el cliente">
            {(a) => <Input {...a} className="h-9 text-sm" value={v.description} onChange={(e) => set("description", e.target.value)} />}
          </Field>
        </div>
        <Switch checked={v.active} onCheckedChange={(on) => set("active", on)} label="Activo" />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[12.5px] text-danger">
          {error}
        </p>
      )}
      <Badge className="mt-3" tone="neutral">
        Demo: los cupones se validan sólo en este navegador.
      </Badge>
    </Dialog>
  );
}

