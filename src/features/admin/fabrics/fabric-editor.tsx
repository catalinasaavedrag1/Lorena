"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { use, useId, useMemo, useState, type ReactNode } from "react";
import { Controller, useFieldArray, useForm, useWatch, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import type { Db, Fabric, FabricApplicationId, PhotoRef } from "@/domain";
import { FabricSwatchArt } from "@/components/art/product-art";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/choice";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { PhotoUploader } from "@/components/ui/photo-uploader";
import { toast } from "@/components/ui/toast";
import { AVAILABILITY, PATTERN_LABELS, TEXTURE_LABELS, TRANSPARENCY_LABELS, USAGE_LABELS } from "@/data/vocabulary";
import { ActiveBadge, AdminPage, ColorField, ConfirmDelete, FormSection, FullRow, ListEditor, Panel, SaveBar } from "@/features/admin/ui";
import { useDb, useHydrated } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatMeters } from "@/lib/format";
import { slugify } from "@/lib/text";
import { deleteFabric, emptyFabricInput, fabricReferences, saveFabric, toFabricInput, type FabricInput } from "@/services/admin/catalog";
import { fabricVariantAvailability, variantStock } from "@/services/inventory";
import { toNumber } from "@/features/admin/products/product-schema";
import { fabricSchema, fabricToForm, formToFabric, type FabricFormValues } from "./fabric-schema";

const ctl = "h-9 text-sm";

/** Ruta /admin/telas/[id] ("nueva" crea una tela). */
export function FabricEditorView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const hydrated = useHydrated();
  const db = useDb();
  if (!hydrated) return <PageSkeleton rows={1} />;
  const isNew = id === "nueva" || id === "nuevo";
  const fabric = isNew ? undefined : db.fabrics.find((f) => f.id === id);
  if (!isNew && !fabric)
    return (
      <AdminPage title="Tela no encontrada" breadcrumbs={[{ label: "Catálogo" }, { label: "Telas", href: "/admin/telas" }, { label: "No encontrada" }]}>
        <EmptyState
          title="No encontramos esta tela"
          description="Puede haber sido eliminada o los datos de demostración se restablecieron."
          action={
            <Button asChild size="sm">
              <Link href="/admin/telas">Volver a telas</Link>
            </Button>
          }
        />
      </AdminPage>
    );
  return <FabricForm key={fabric?.id ?? "nueva"} fabric={fabric} initial={fabric ? toFabricInput(fabric) : emptyFabricInput(db)} />;
}

function FabricForm({ fabric, initial }: { fabric?: Fabric; initial: FabricInput }) {
  const db = useDb();
  const router = useRouter();
  const isNew = !fabric;
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const { register, control, handleSubmit, setValue, reset, setError, formState } = useForm<FabricFormValues>({ resolver: zodResolver(fabricSchema), defaultValues: fabricToForm(initial), mode: "onTouched" });
  const { errors, isDirty, isSubmitting } = formState;
  const [slug, pattern, texture] = useWatch({ control, name: ["slug", "pattern", "texture"] });
  const refs = fabric ? fabricReferences(db, fabric.id) : null;

  const onSubmit = handleSubmit(
    async (values) => {
      const res = await saveFabric(formToFabric(values), fabric?.id);
      if (!res.ok) {
        if (res.error.includes("slug")) setError("slug", { message: res.error });
        if (res.error.includes("código")) setError("code", { message: res.error });
        toast.error("No se pudo guardar", res.error);
        return;
      }
      toast({ title: isNew ? "Tela creada" : "Cambios guardados", description: res.value.name, action: res.value.active ? { label: "Ver en la tienda", href: `/telas/${res.value.slug}` } : undefined });
      reset(fabricToForm(toFabricInput(res.value)));
      if (isNew) router.replace(`/admin/telas/${res.value.id}`);
    },
    () => toast.error("Revisa los campos marcados", "Hay datos incompletos o inválidos."),
  );

  return (
    <AdminPage
      title={isNew ? "Nueva tela" : `${fabric.code} · ${fabric.name}`}
      breadcrumbs={[{ label: "Catálogo" }, { label: "Telas", href: "/admin/telas" }, { label: isNew ? "Nueva" : fabric.code }]}
      meta={!isNew && <ActiveBadge active={fabric.active} on="Publicada" off="Oculta en la tienda" />}
      actions={
        !isNew && (
          <>
            {fabric.active && (
              <Button asChild variant="secondary" size="sm">
                <Link href={`/telas/${fabric.slug}`}>
                  <ExternalLink /> Ver en la tienda
                </Link>
              </Button>
            )}
            <ConfirmDelete
              variant="button"
              itemName={fabric.name}
              disabled={!!refs && refs.rolls + refs.reservations + refs.products > 0}
              disabledReason="Tiene rollos, reservas o productos asociados: desactívala en su lugar."
              onConfirm={() => {
                const res = deleteFabric(fabric.id);
                if (!res.ok) return toast.error("No se pudo eliminar", res.error);
                toast({ title: "Tela eliminada", description: fabric.name });
                router.push("/admin/telas");
              }}
            />
          </>
        )
      }
    >
      <form id="fabric-form" onSubmit={onSubmit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 rounded-md border border-line bg-surface px-4 py-5 sm:px-5">
          <FormSection title="Identificación" description="Código interno, nombre comercial y clasificación.">
            <Field label="Código" error={errors.code?.message}>
              {(a) => <Input {...a} className={cn(ctl, "font-mono uppercase")} placeholder="LIN-110" {...register("code")} />}
            </Field>
            <Field label="Nombre" error={errors.name?.message}>
              {(a) => <Input {...a} className={ctl} {...register("name", { onChange: (e) => !slugTouched && setValue("slug", slugify(e.target.value), { shouldDirty: true }) })} />}
            </Field>
            <Field label="Slug (URL)" error={errors.slug?.message} help={`/telas/${slug || "…"}`}>
              {(a) => <Input {...a} className={cn(ctl, "font-mono text-[13px]")} {...register("slug", { onChange: () => setSlugTouched(true) })} />}
            </Field>
            <Field label="Material" error={errors.materialId?.message}>
              {(a) => (
                <Select {...a} className={ctl} {...register("materialId")}>
                  {db.materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Composición" error={errors.composition?.message}>
              {(a) => <Input {...a} className={ctl} placeholder="Ej.: 55 % lino, 45 % algodón" {...register("composition")} />}
            </Field>
            <Field label="Colección" optional>
              {(a) => (
                <Select {...a} className={ctl} {...register("collectionId")}>
                  <option value="">Sin colección</option>
                  {db.collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <FullRow>
              <Field label="Descripción" error={errors.description?.message}>
                {(a) => <Textarea {...a} rows={3} className="text-sm" {...register("description")} />}
              </Field>
            </FullRow>
          </FormSection>

          <FormSection title="Aspecto" description="Textura, diseño y repetición del motivo (para calcular consumos)." columns={3}>
            <Field label="Textura">
              {(a) => (
                <Select {...a} className={ctl} {...register("texture")}>
                  {Object.entries(TEXTURE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Diseño">
              {(a) => (
                <Select {...a} className={ctl} {...register("pattern")}>
                  {Object.entries(PATTERN_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Transparencia">
              {(a) => (
                <Select {...a} className={ctl} {...register("transparency")}>
                  {Object.entries(TRANSPARENCY_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Repetición vertical (cm)" error={errors.patternRepeat?.verticalCm?.message} help="0 si no tiene motivo.">
              {(a) => <Input {...a} type="number" min={0} step={0.5} className={ctl} {...register("patternRepeat.verticalCm", { setValueAs: toNumber })} />}
            </Field>
            <Field label="Repetición horizontal (cm)" error={errors.patternRepeat?.horizontalCm?.message}>
              {(a) => <Input {...a} type="number" min={0} step={0.5} className={ctl} {...register("patternRepeat.horizontalCm", { setValueAs: toNumber })} />}
            </Field>
            <Field label="Uso">
              {(a) => (
                <Select {...a} className={ctl} {...register("usage")}>
                  {Object.entries(USAGE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </FormSection>

          <FormSection title="Datos técnicos y precio" description="El precio por metro incluye IVA. Los configuradores usan el ancho del rollo y el encogimiento para calcular consumos." columns={3}>
            <Field label="Precio por metro (CLP, IVA incl.)" error={errors.pricePerMeter?.message}>
              {(a) => <Input {...a} type="number" min={0} step={100} className={ctl} {...register("pricePerMeter", { setValueAs: toNumber })} />}
            </Field>
            <Field label="Ancho del rollo (cm)" error={errors.rollWidthCm?.message}>
              {(a) => <Input {...a} type="number" min={0} className={ctl} {...register("rollWidthCm", { setValueAs: toNumber })} />}
            </Field>
            <Field label="Gramaje (g/m²)" error={errors.weightGsm?.message}>
              {(a) => <Input {...a} type="number" min={0} className={ctl} {...register("weightGsm", { setValueAs: toNumber })} />}
            </Field>
            <Field label="Resistencia (ciclos Martindale)" error={errors.abrasionCycles?.message}>
              {(a) => <Input {...a} type="number" min={0} step={1000} className={ctl} {...register("abrasionCycles", { setValueAs: toNumber })} />}
            </Field>
            <Field label="Encogimiento estimado (%)" error={errors.shrinkagePct?.message}>
              {(a) => <Input {...a} type="number" min={0} step={0.5} className={ctl} {...register("shrinkagePct", { setValueAs: toNumber })} />}
            </Field>
            <div className="flex flex-col justify-end gap-2 pb-1">
              <Controller control={control} name="railroadable" render={({ field }) => <Checkbox label="Se puede girar (railroading)" checked={field.value} onCheckedChange={field.onChange} />} />
            </div>
            <FullRow className="flex flex-wrap gap-x-6 gap-y-2">
              <Controller control={control} name="stainResistant" render={({ field }) => <Checkbox label="Antimanchas" checked={field.value} onCheckedChange={field.onChange} />} />
              <Controller control={control} name="petFriendly" render={({ field }) => <Checkbox label="Apta para mascotas" checked={field.value} onCheckedChange={field.onChange} />} />
            </FullRow>
            <FullRow>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Usos recomendados (aplicaciones)</p>
              <Controller
                control={control}
                name="applications"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                    {db.fabricApplications.map((app) => (
                      <Checkbox
                        key={app.id}
                        label={app.name}
                        description={app.minAbrasion ? `Recomendado ≥ ${app.minAbrasion.toLocaleString("es-CL")} ciclos` : undefined}
                        checked={field.value.includes(app.id)}
                        onCheckedChange={(on) => field.onChange(on ? [...field.value, app.id] : field.value.filter((x: FabricApplicationId) => x !== app.id))}
                      />
                    ))}
                  </div>
                )}
              />
              {errors.applications && <p className="mt-1 text-[12px] text-danger">{errors.applications.message}</p>}
            </FullRow>
            <FullRow>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Cuidados</p>
              <Controller control={control} name="care" render={({ field }) => <ListEditor label="Cuidados" value={field.value} onChange={field.onChange} placeholder="Ej.: Lavar a 30 °C en ciclo delicado" />} />
            </FullRow>
          </FormSection>

          <ColorsSection control={control} register={register} errors={errors} db={db} pattern={pattern} texture={texture} fabric={fabric} />

          <FormSection title="Reposición y muestras" description="El punto de reorden genera alertas de stock bajo en inventario." columns={3}>
            <Field label="Punto de reorden (m)" error={errors.reorderPointM?.message}>
              {(a) => <Input {...a} type="number" min={0} step={0.5} className={ctl} {...register("reorderPointM", { setValueAs: toNumber })} />}
            </Field>
            <Field label="Días de reposición" error={errors.restockDays?.message}>
              {(a) => <Input {...a} type="number" min={0} className={ctl} {...register("restockDays", { setValueAs: toNumber })} />}
            </Field>
            <div className="flex flex-col justify-end gap-2 pb-1">
              <Controller control={control} name="sampleAvailable" render={({ field }) => <Checkbox label="Muestra disponible" checked={field.value} onCheckedChange={field.onChange} />} />
            </div>
          </FormSection>

          <FormSection title="Publicación y fotos" description="Las fotos reemplazan la muestra ilustrada y se guardan sólo en este navegador." columns={1}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Controller control={control} name="active" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Publicada en la tienda" description="Visible en el catálogo, configuradores y muestras." />} />
              <Controller control={control} name="featured" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Destacada" description="Aparece primero en el catálogo de telas." />} />
            </div>
            <Controller
              control={control}
              name="photos"
              render={({ field }) => {
                const value: PhotoRef[] = field.value.map((mediaId, i) => ({ id: `ph-${i}-${mediaId}`, slot: i === 0 ? "principal" : "extra", mediaId, name: i === 0 ? "Foto principal" : `Foto ${i + 1}` }));
                return (
                  <PhotoUploader
                    label="Fotografías de la tela"
                    slots={[{ id: "principal", label: "Foto principal", hint: "Reemplaza la muestra ilustrada" }]}
                    maxExtra={4}
                    value={value}
                    onChange={(next) => {
                      const main = next.find((p) => p.slot === "principal");
                      field.onChange([...(main ? [main.mediaId] : []), ...next.filter((p) => p.slot === "extra").map((p) => p.mediaId)]);
                    }}
                  />
                );
              }}
            />
          </FormSection>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-28 xl:self-start">
          {fabric ? <StockPanel db={db} fabric={fabric} /> : <Notice tone="info">El stock se registra en Inventario una vez creada la tela (rollos y remanentes).</Notice>}
          {refs && (
            <Panel title="Uso en el catálogo">
              <p className="text-[13px] text-ink-soft">
                {refs.products} producto(s) usan esta tela como tela maestra; {refs.rolls} rollo(s) y {refs.reservations} reserva(s) registradas.
              </p>
            </Panel>
          )}
        </aside>

        <div className="xl:col-span-2">
          <SaveBar dirty={isDirty || isNew} saving={isSubmitting} form="fabric-form" label={isNew ? "Crear tela" : "Guardar cambios"} onReset={isNew ? undefined : () => reset()} />
        </div>
      </form>
    </AdminPage>
  );
}

/** Stock derivado de rollos y reservas (sólo lectura). */
function StockPanel({ db, fabric }: { db: Db; fabric: Fabric }) {
  const rows = fabric.variants.map((v) => ({ v, s: variantStock(db, v.id), availability: fabricVariantAvailability(db, fabric, v) }));
  const total = rows.reduce((n, r) => n + r.s.available, 0);
  return (
    <Panel
      title="Stock (sólo lectura)"
      description={`Calculado desde rollos, remanentes y reservas. Punto de reorden: ${formatMeters(fabric.reorderPointM)} por color.`}
      actions={
        <Link href="/admin/inventario" className="text-[12.5px] text-olive-deep underline underline-offset-4">
          Inventario
        </Link>
      }
      flush
    >
      <table className="w-full text-[12.5px]">
        <caption className="sr-only">Stock por color de {fabric.name}</caption>
        <thead>
          <tr className="border-b border-line text-left text-ink-soft">
            <th scope="col" className="px-3 py-1.5 font-medium">
              Color
            </th>
            <th scope="col" className="px-2 py-1.5 text-right font-medium">
              Disp.
            </th>
            <th scope="col" className="px-3 py-1.5 text-right font-medium">
              Reserv.
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ v, s, availability }) => (
            <tr key={v.id} className="border-b border-line last:border-b-0">
              <td className="px-3 py-1.5">
                <span className="flex items-start gap-1.5">
                  <span className="mt-0.5 size-3 shrink-0 rounded-full border border-ink/10" style={{ background: v.hex }} aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate">{v.name}</span>
                    {availability !== "in_stock" && <span className={cn("block text-[11px] leading-tight", availability === "out_of_stock" ? "text-danger" : "text-warning")}>{AVAILABILITY[availability].label}</span>}
                  </span>
                </span>
              </td>
              <td className="px-2 py-1.5 text-right whitespace-nowrap tabular-nums">{formatMeters(s.available)}</td>
              <td className="px-3 py-1.5 text-right whitespace-nowrap text-ink-soft tabular-nums">{formatMeters(s.reserved)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-line-strong font-medium">
            <td className="px-3 py-1.5">Total disponible</td>
            <td className="px-2 py-1.5 text-right whitespace-nowrap tabular-nums">{formatMeters(Math.round(total * 10) / 10)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </Panel>
  );
}

function ColorsSection({ control, register, errors, db, pattern, texture, fabric }: { control: Control<FabricFormValues>; register: UseFormRegister<FabricFormValues>; errors: FieldErrors<FabricFormValues>; db: Db; pattern: FabricFormValues["pattern"]; texture: FabricFormValues["texture"]; fabric?: Fabric }) {
  const { fields, append, remove } = useFieldArray({ control, name: "variants", keyName: "_key" });
  const variants = useWatch({ control, name: "variants" });
  const colors = useMemo(() => [...(db.attributes.find((a) => a.id === "color")?.values ?? [])].sort((a, b) => a.order - b.order), [db.attributes]);
  const usedIds = new Set((fabric ? db.fabricRolls.filter((r) => r.fabricId === fabric.id).map((r) => r.variantId) : []).concat(fabric ? db.reservations.filter((r) => r.fabricId === fabric.id).map((r) => r.variantId) : []));
  return (
    <FormSection
      title="Colores (variantes)"
      description="Cada color con su tono para las ilustraciones y el color maestro para filtros. La disponibilidad real se calcula con el inventario."
      columns={1}
      aside={
        <Button
          size="sm"
          variant="secondary"
          className="mt-3"
          onClick={() => {
            const c = colors.find((x) => !variants.some((v) => v.colorId === x.id)) ?? colors[0];
            append({ id: "", fabricId: fabric?.id ?? "", colorId: c?.id ?? "", name: c?.label ?? "", hex: c?.hex ?? "#D9CFC1", accentHex: "", availability: "in_stock" });
          }}
        >
          <Plus /> Agregar color
        </Button>
      }
    >
      {errors.variants?.message && <Notice tone="danger">{errors.variants.message}</Notice>}
      {errors.variants?.root?.message && <Notice tone="danger">{errors.variants.root.message}</Notice>}
      {fields.length === 0 ? (
        <p className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-soft">Sin colores. Agrega al menos uno.</p>
      ) : (
        <ol className="space-y-2">
          {fields.map((f, i) => {
            const e = errors.variants?.[i];
            const v = variants[i] ?? f;
            const locked = !!f.id && usedIds.has(f.id);
            return (
              <li key={f._key} className="flex gap-3 rounded-md border border-line bg-white p-2.5">
                <span className="size-14 shrink-0 overflow-hidden rounded-xs">
                  <FabricSwatchArt hex={/^#[0-9a-fA-F]{6}$/.test(v.hex) ? v.hex : "#D9CFC1"} accentHex={v.accentHex && /^#[0-9a-fA-F]{6}$/.test(v.accentHex) ? v.accentHex : undefined} pattern={pattern} texture={texture} folded={false} title={`Muestra ${v.name}`} />
                </span>
                <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 md:grid-cols-[1fr_1fr_1fr_auto] lg:grid-cols-[1.1fr_1fr_1fr_1fr_1fr_auto]">
                  <CField label="Nombre del color" error={e?.name?.message}>
                    {(id) => <Input id={id} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.name`)} />}
                  </CField>
                  <CField label="Color maestro (filtros)" error={e?.colorId?.message}>
                    {(id) => (
                      <Select id={id} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.colorId`)}>
                        {colors.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </CField>
                  <CField label="Tono (hex)" error={e?.hex?.message}>
                    {(id) => <Controller control={control} name={`variants.${i}.hex`} render={({ field }) => <ColorField id={id} label={`Tono de ${v.name}`} value={field.value} onChange={field.onChange} />} />}
                  </CField>
                  <CField label="Acento (opcional)" error={e?.accentHex?.message}>
                    {(id) => <Controller control={control} name={`variants.${i}.accentHex`} render={({ field }) => <ColorField id={id} label={`Acento de ${v.name}`} value={field.value ?? ""} onChange={field.onChange} />} />}
                  </CField>
                  <CField label="Disponibilidad declarada">
                    {(id) => (
                      <Select id={id} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.availability`)}>
                        {Object.entries(AVAILABILITY).map(([k, a]) => (
                          <option key={k} value={k}>
                            {a.label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </CField>
                  <div className="col-span-2 flex items-end justify-end md:col-span-1">
                    <IconButton size="sm" label={locked ? `${v.name} tiene rollos o reservas: no se puede quitar` : `Quitar color ${v.name}`} disabled={locked} onClick={() => remove(i)} className="text-ink-soft hover:text-danger">
                      <Trash2 />
                    </IconButton>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </FormSection>
  );
}

function CField({ label, error, children }: { label: string; error?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-0.5 block text-[11.5px] text-ink-soft">
        {label}
      </label>
      {children(id)}
      {error && (
        <p role="alert" className="mt-0.5 text-[11.5px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
