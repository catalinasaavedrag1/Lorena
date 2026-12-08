"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { useState, type CSSProperties } from "react";
import type { Db } from "@/domain";
import type { BrandIdentity } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Badge, Notice } from "@/components/ui/feedback";
import { Field, Input, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { brandColorKeys, brandColorLabels, brandVarName, palette, type BrandColorKey } from "@/design-system/tokens";
import { ColorField, Panel, isHex } from "@/features/admin/ui";
import { cn } from "@/lib/cn";
import { setBrandColors, updateBrand } from "@/services/admin/settings";

/** Luminancia relativa WCAG de un color #RRGGBB. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
/** Razón de contraste WCAG entre dos colores. */
export function contrastRatio(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1! + 0.05) / (l2! + 0.05);
}

type Colors = Record<BrandColorKey, string>;
const defaults = Object.fromEntries(brandColorKeys.map((k) => [k, palette[k]])) as Colors;

/** Pestaña "Identidad": nombre, monograma, bajada y colores de marca (con vista previa en vivo). */
export function IdentitySettings({ db }: { db: Db }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <BrandForm brand={db.settings.brand} />
      <BrandColorsForm saved={db.settings.brandColors} />
    </div>
  );
}

function LogoPreview({ brand, className }: { brand: BrandIdentity; className?: string }) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 text-ink", className)}>
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border border-ink/30 font-serif text-[0.8rem] tracking-wide">
        {brand.monogram.trim().toUpperCase() || "?"}
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[1.35rem] tracking-[-0.01em]">{brand.name || "Nombre de la marca"}</span>
        <span className="mt-1 text-[0.62rem] tracking-[0.16em] text-ink-soft uppercase">{brand.tagline}</span>
      </span>
    </div>
  );
}

function BrandForm({ brand }: { brand: BrandIdentity }) {
  const [v, setV] = useState<BrandIdentity>(brand);
  const [errors, setErrors] = useState<Partial<Record<keyof BrandIdentity, string>>>({});
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(brand);
  const set = (k: keyof BrandIdentity, value: string) => setV((s) => ({ ...s, [k]: value }));

  const save = async () => {
    const e: typeof errors = {};
    if (!v.name.trim()) e.name = "El nombre es obligatorio.";
    if (!v.monogram.trim() || v.monogram.trim().length > 3) e.monogram = "Entre 1 y 3 caracteres.";
    if (!v.tagline.trim()) e.tagline = "Escribe una bajada breve.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const res = await updateBrand(v);
    setSaving(false);
    if (!res.ok) return toast.error("No se pudo guardar", res.error);
    setV(res.value);
    toast({ title: "Identidad actualizada", description: "El nuevo nombre ya se ve en la tienda y en los documentos." });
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
        title="Nombre y logotipo"
        description="La marca es provisional y configurable. Se usa en la cabecera, el pie, los correos simulados y los documentos."
        actions={
          <>
            <Button variant="ghost" size="sm" disabled={!dirty || saving} onClick={() => {
              setV(brand);
              setErrors({});
            }}>
              Descartar
            </Button>
            <Button type="submit" size="sm" loading={saving} disabled={!dirty}>
              Guardar
            </Button>
          </>
        }
      >
        <div className="mb-4 rounded-md border border-line bg-canvas px-4 py-3">
          <p className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-faint uppercase">Vista previa</p>
          <LogoPreview brand={v} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre" error={errors.name}>
            {(a) => <Input {...a} className="h-9 text-sm" value={v.name} onChange={(e) => set("name", e.target.value)} />}
          </Field>
          <Field label="Nombre corto" optional help="Para espacios reducidos.">
            {(a) => <Input {...a} className="h-9 text-sm" value={v.shortName} onChange={(e) => set("shortName", e.target.value)} />}
          </Field>
          <Field label="Monograma" error={errors.monogram} help="1 a 3 letras.">
            {(a) => <Input {...a} maxLength={3} className="h-9 w-24 text-sm uppercase" value={v.monogram} onChange={(e) => set("monogram", e.target.value)} />}
          </Field>
          <Field label="Bajada" error={errors.tagline}>
            {(a) => <Input {...a} className="h-9 text-sm" value={v.tagline} onChange={(e) => set("tagline", e.target.value)} />}
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción" optional help="Se usa en metadatos y en el pie de la tienda.">
              {(a) => <Textarea {...a} rows={2} className="text-sm" value={v.description} onChange={(e) => set("description", e.target.value)} />}
            </Field>
          </div>
        </div>
      </Panel>
    </form>
  );
}

function BrandColorsForm({ saved }: { saved: Db["settings"]["brandColors"] }) {
  const savedFull: Colors = { ...defaults, ...saved };
  const [v, setV] = useState<Colors>(savedFull);
  const dirty = brandColorKeys.some((k) => v[k].toUpperCase() !== savedFull[k].toUpperCase());
  const invalid = brandColorKeys.filter((k) => !isHex(v[k]));
  const previewVars = Object.fromEntries(brandColorKeys.filter((k) => isHex(v[k])).map((k) => [brandVarName(k), v[k]])) as CSSProperties;

  const checks = invalid.length
    ? []
    : [
        { label: "Texto y botón principal (carbón y marfil)", ratio: contrastRatio(v.charcoal, v.ivory), min: 4.5 },
        { label: "Acción oliva profundo sobre fondo", ratio: contrastRatio(v.oliveDeep, v.ivory), min: 4.5 },
        { label: "Acento terracota profundo sobre fondo", ratio: contrastRatio(v.terracottaDeep, v.ivory), min: 4.5 },
      ];
  const failing = checks.filter((c) => c.ratio < c.min);

  const save = () => {
    // Sólo se guardan los colores distintos de los predeterminados.
    const overrides = Object.fromEntries(brandColorKeys.filter((k) => v[k].toUpperCase() !== defaults[k].toUpperCase()).map((k) => [k, v[k]]));
    const res = setBrandColors(overrides);
    if (!res.ok) return toast.error("Color inválido", res.error);
    toast({ title: "Colores de marca aplicados", description: Object.keys(res.value).length ? "La tienda y el panel ya usan los nuevos colores." : "Se usan los colores predeterminados." });
  };

  return (
    <Panel
      title="Colores de marca"
      description="Se aplican en vivo a toda la plataforma al guardar. La vista previa muestra el efecto antes de aplicar."
      actions={
        <>
          <Button variant="ghost" size="sm" onClick={() => setV(defaults)} disabled={brandColorKeys.every((k) => v[k].toUpperCase() === defaults[k].toUpperCase())}>
            <RotateCcw /> Predeterminados
          </Button>
          <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => setV(savedFull)}>
            Descartar
          </Button>
          <Button size="sm" disabled={!dirty || invalid.length > 0} onClick={save}>
            Aplicar
          </Button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
        <ul className="space-y-2">
          {brandColorKeys.map((k) => (
            <li key={k} className="grid grid-cols-[minmax(0,1fr)_10.5rem] items-center gap-2">
              <label htmlFor={`brand-${k}`} className="text-[13px] text-ink">
                {brandColorLabels[k]}
                {v[k].toUpperCase() !== defaults[k].toUpperCase() && <span className="ml-1 text-[11px] text-ink-faint">(personalizado)</span>}
              </label>
              <ColorField id={`brand-${k}`} label={brandColorLabels[k]} value={v[k]} onChange={(hex) => setV((s) => ({ ...s, [k]: hex }))} invalid={!isHex(v[k])} />
            </li>
          ))}
        </ul>
        <div style={previewVars} role="group" className="space-y-2 rounded-md border border-line bg-canvas p-3" aria-label="Vista previa de colores">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-faint uppercase">Vista previa</p>
          <p className="font-serif text-lg text-ink">Lino lavado</p>
          <p className="text-[12.5px] text-ink-soft">Texto secundario sobre el fondo.</p>
          <div className="flex flex-wrap gap-1.5">
            <span className="inline-flex h-8 items-center rounded-sm bg-ink px-3 text-[12.5px] text-canvas">Agregar</span>
            <span className="inline-flex h-8 items-center rounded-sm border border-line-strong bg-white px-3 text-[12.5px] text-ink">Secundario</span>
          </div>
          <p className="text-[12.5px] text-olive-deep underline underline-offset-4">Enlace de acción</p>
          <div className="flex gap-1.5">
            <Badge tone="olive">Oliva</Badge>
            <span className="rounded-xs bg-terracotta-soft px-1.5 py-0.5 text-[11.5px] text-terracotta-deep">Oferta</span>
          </div>
          <div className="flex h-6 overflow-hidden rounded-xs" aria-hidden>
            {brandColorKeys.map((k) => (
              <span key={k} className="flex-1" style={{ background: isHex(v[k]) ? v[k] : "transparent" }} />
            ))}
          </div>
        </div>
      </div>
      {failing.length > 0 && (
        <Notice tone="warning" className="mt-3" title="Contraste insuficiente">
          <ul className="list-disc pl-4">
            {failing.map((c) => (
              <li key={c.label}>
                {c.label}: {c.ratio.toFixed(2)}:1 (mínimo {c.min}:1)
              </li>
            ))}
          </ul>
        </Notice>
      )}
      {checks.length > 0 && failing.length === 0 && (
        <p className="mt-3 text-[12px] text-ink-soft">Contraste de texto y botones: cumple WCAG AA (≥ 4,5:1).</p>
      )}
      {invalid.length > 0 && (
        <p role="alert" className="mt-3 flex items-center gap-1 text-[12.5px] text-danger">
          <AlertTriangle className="size-3.5" aria-hidden /> Usa el formato #RRGGBB en todos los colores.
        </p>
      )}
    </Panel>
  );
}
