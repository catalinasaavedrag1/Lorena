"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, ExternalLink, Plus, Trash2, Wand2 } from "lucide-react";
import { use, useId, useMemo, useState, type ReactNode } from "react";
import { Controller, useFieldArray, useForm, useWatch, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import type { Db, PhotoRef, Product, ProductBadge } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/choice";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { PhotoUploader } from "@/components/ui/photo-uploader";
import { toast } from "@/components/ui/toast";
import { COMMERCE_MODE_LABELS, PATTERN_LABELS, PRICE_MODE, ROOM_TYPE_LABELS, TEXTURE_LABELS } from "@/data/vocabulary";
import { ProductCard } from "@/features/catalog/product-card";
import { ActiveBadge, AdminPage, ConfirmDelete, FormSection, FullRow, KeyValueList, ListEditor, MultiPicker, Panel, SaveBar, type PickerOption } from "@/features/admin/ui";
import { useDb, useHydrated } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { slugify } from "@/lib/text";
import { categoryTree, deleteProduct, duplicateProduct, emptyProductInput, saveProduct, toProductInput, type ProductInput } from "@/services/admin/catalog";
import { attributeValue } from "@/services/catalog";
import { emptyToUndefined, formToInput, inputToForm, productSchema, toNumber, type ProductFormValues } from "./product-schema";

const BADGES: Array<{ value: ProductBadge; label: string }> = [
  { value: "nuevo", label: "Nuevo" },
  { value: "mas-vendido", label: "Más vendido" },
  { value: "destacado", label: "Destacado" },
  { value: "temporada", label: "Temporada" },
  { value: "oferta", label: "Oferta" },
];

const ctl = "h-9 text-sm";

/** Ruta /admin/productos/[id] ("nuevo" crea un producto). */
export function ProductEditorView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const hydrated = useHydrated();
  const db = useDb();
  if (!hydrated) return <PageSkeleton rows={1} />;
  const isNew = id === "nuevo";
  const product = isNew ? undefined : db.products.find((p) => p.id === id);
  if (!isNew && !product)
    return (
      <AdminPage title="Producto no encontrado" breadcrumbs={[{ label: "Catálogo" }, { label: "Productos", href: "/admin/productos" }, { label: "No encontrado" }]}>
        <EmptyState
          title="No encontramos este producto"
          description="Puede haber sido eliminado o los datos de demostración se restablecieron."
          action={
            <Button asChild size="sm">
              <Link href="/admin/productos">Volver a productos</Link>
            </Button>
          }
        />
      </AdminPage>
    );
  return <ProductForm key={product?.id ?? "nuevo"} product={product} initial={product ? toProductInput(product) : emptyProductInput(db)} />;
}

function categoryOptions(db: Db) {
  return categoryTree(db).map(({ category, depth }) => ({ value: category.id, label: `${"— ".repeat(depth)}${category.name}${category.active ? "" : " (inactiva)"}` }));
}

export function ProductForm({ product, initial }: { product?: Product; initial: ProductInput }) {
  const db = useDb();
  const router = useRouter();
  const isNew = !product;
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const form = useForm<ProductFormValues>({ resolver: zodResolver(productSchema), defaultValues: inputToForm(initial), mode: "onTouched" });
  const { register, control, handleSubmit, setValue, getValues, reset, setError, formState } = form;
  const { errors, isDirty, isSubmitting } = formState;

  const [commerceMode, fabricId, typeId, priceMode, slugValue] = useWatch({ control, name: ["commerceMode", "fabricId", "typeId", "priceMode", "slug"] });
  const type = db.productTypes.find((t) => t.id === typeId);
  const fabric = db.fabrics.find((f) => f.id === fabricId);

  const cats = useMemo(() => categoryOptions(db), [db]);
  const productOptions = useMemo<PickerOption[]>(() => db.products.filter((p) => p.id !== product?.id).map((p) => ({ value: p.id, label: p.name, hint: p.sku })), [db.products, product?.id]);
  const fabricOptions = useMemo<PickerOption[]>(() => db.fabrics.map((f) => ({ value: f.id, label: `${f.code} · ${f.name}`, swatch: f.variants[0]?.hex })), [db.fabrics]);
  const collectionOptions = useMemo<PickerOption[]>(() => db.collections.map((c) => ({ value: c.id, label: c.name, swatch: c.palette[0] })), [db.collections]);
  const attributeList = useMemo(() => {
    const ids = type?.attributeIds.length ? type.attributeIds : db.attributes.map((a) => a.id);
    return db.attributes.filter((a) => ids.includes(a.id)).sort((a, b) => a.order - b.order);
  }, [db.attributes, type]);

  const onSubmit = handleSubmit(
    async (values) => {
      const res = await saveProduct(formToInput(values), product?.id);
      if (!res.ok) {
        if (res.error.includes("slug")) setError("slug", { message: res.error });
        else if (res.error.includes("SKU")) setError("sku", { message: res.error });
        toast.error("No se pudo guardar", res.error);
        return;
      }
      toast({ title: isNew ? "Producto creado" : "Cambios guardados", description: `${res.value.name}${res.value.active ? " ya se muestra en la tienda." : " está oculto en la tienda."}`, action: res.value.active ? { label: "Ver en la tienda", href: `/producto/${res.value.slug}` } : undefined });
      reset(inputToForm(toProductInput(res.value)));
      if (isNew) router.replace(`/admin/productos/${res.value.id}`);
    },
    () => toast.error("Revisa los campos marcados", "Hay datos incompletos o inválidos en el formulario."),
  );

  const title = isNew ? "Nuevo producto" : product.name;

  return (
    <AdminPage
      title={title}
      breadcrumbs={[{ label: "Catálogo" }, { label: "Productos", href: "/admin/productos" }, { label: isNew ? "Nuevo" : product.name }]}
      meta={!isNew && <ActiveBadge active={product.active} on="Publicado" off="Oculto en la tienda" />}
      actions={
        !isNew && (
          <>
            {product.active && (
              <Button asChild variant="secondary" size="sm">
                <Link href={`/producto/${product.slug}`}>
                  <ExternalLink /> Ver en la tienda
                </Link>
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const copy = duplicateProduct(product.id);
                if (copy) {
                  toast({ title: "Producto duplicado", description: "La copia quedó oculta." });
                  router.push(`/admin/productos/${copy.id}`);
                }
              }}
            >
              <Copy /> Duplicar
            </Button>
            <ConfirmDelete
              variant="button"
              itemName={product.name}
              description="Se quitará del catálogo, de los productos relacionados, ambientes y contenidos. Los pedidos existentes conservan su copia. Para retirarlo sólo de la tienda, desactiva «Publicado»."
              onConfirm={() => {
                deleteProduct(product.id);
                toast({ title: "Producto eliminado", description: product.name });
                router.push("/admin/productos");
              }}
            />
          </>
        )
      }
    >
      <form id="product-form" onSubmit={onSubmit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 rounded-md border border-line bg-surface px-4 py-5 sm:px-5">
          <FormSection title="Datos generales" description="Nombre, identificación y ubicación en el catálogo.">
            <Field label="Nombre" error={errors.name?.message}>
              {(a) => (
                <Input
                  {...a}
                  className={ctl}
                  {...register("name", {
                    onChange: (e) => {
                      if (!slugTouched) setValue("slug", slugify(e.target.value), { shouldDirty: true });
                    },
                  })}
                />
              )}
            </Field>
            <Field label="Slug (URL)" error={errors.slug?.message} help={`/producto/${slugValue || "…"}`}>
              {(a) => <Input {...a} className={cn(ctl, "font-mono text-[13px]")} {...register("slug", { onChange: () => setSlugTouched(true) })} />}
            </Field>
            <Field label="SKU" optional error={errors.sku?.message}>
              {(a) => <Input {...a} className={cn(ctl, "font-mono text-[13px] uppercase")} {...register("sku")} />}
            </Field>
            <Field label="Tipo de producto" error={errors.typeId?.message} help={type ? `Ilustración: ${type.render} · unidad: ${type.unitLabel}` : undefined}>
              {(a) => (
                <Select
                  {...a}
                  className={ctl}
                  {...register("typeId", {
                    onChange: (e) => {
                      const t = db.productTypes.find((x) => x.id === e.target.value);
                      if (isNew && t) {
                        setValue("commerceMode", t.commerceMode);
                        setValue("priceMode", t.defaultPriceMode);
                        setValue("configuratorId", t.configuratorId);
                      }
                    },
                  })}
                >
                  {db.productTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Categoría principal" error={errors.categoryId?.message}>
              {(a) => (
                <Select {...a} className={ctl} {...register("categoryId")}>
                  {cats.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Categorías adicionales</p>
              <Controller control={control} name="extraCategoryIds" render={({ field }) => <MultiPicker label="Categorías adicionales" options={cats} value={field.value} onChange={field.onChange} placeholder="Agregar categorías" />} />
            </div>
            <FullRow>
              <Controller control={control} name="active" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Publicado en la tienda" description="Si está desactivado, el producto no aparece en listados, búsqueda ni ficha." />} />
            </FullRow>
          </FormSection>

          <FormSection title="Venta y precio" description="Los precios de la tienda incluyen IVA.">
            <Field label="Modo comercial" error={errors.commerceMode?.message}>
              {(a) => (
                <Select {...a} className={ctl} {...register("commerceMode")}>
                  {Object.entries(COMMERCE_MODE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Modo de precio" error={errors.priceMode?.message} help={PRICE_MODE[priceMode]?.description}>
              {(a) => (
                <Select {...a} className={ctl} {...register("priceMode")}>
                  {Object.entries(PRICE_MODE).map(([v, m]) => (
                    <option key={v} value={v}>
                      {m.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Precio base (CLP, IVA incluido)" error={errors.basePrice?.message} help="Precio fijo o precio «desde».">
              {(a) => <Input {...a} type="number" inputMode="numeric" min={0} step={10} className={ctl} {...register("basePrice", { setValueAs: toNumber })} />}
            </Field>
            <Field label="Configurador asociado" optional={commerceMode !== "made_to_measure"} error={errors.configuratorId?.message}>
              {(a) => (
                <Select {...a} className={ctl} {...register("configuratorId", { setValueAs: emptyToUndefined })}>
                  <option value="">Sin configurador</option>
                  {db.configurators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Plazo mín. (días hábiles)" error={errors.leadTime?.min?.message}>
                {(a) => <Input {...a} type="number" min={0} className={ctl} {...register("leadTime.min", { setValueAs: toNumber })} />}
              </Field>
              <Field label="Plazo máx." error={errors.leadTime?.max?.message}>
                {(a) => <Input {...a} type="number" min={0} className={ctl} {...register("leadTime.max", { setValueAs: toNumber })} />}
              </Field>
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Insignias</p>
              <Controller
                control={control}
                name="badges"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {BADGES.map((b) => (
                      <Checkbox key={b.value} label={b.label} checked={field.value.includes(b.value)} onCheckedChange={(on) => field.onChange(on ? [...field.value, b.value] : field.value.filter((x) => x !== b.value))} />
                    ))}
                  </div>
                )}
              />
            </div>
            {commerceMode === "service" && (
              <>
                <Field label="Mueble del servicio" optional>
                  {(a) => <Input {...a} className={ctl} placeholder="Ej.: sofa-3" {...register("service.furniture")} />}
                </Field>
                <Field label="Trabajo" optional>
                  {(a) => <Input {...a} className={ctl} placeholder="Ej.: retapizado" {...register("service.work")} />}
                </Field>
              </>
            )}
          </FormSection>

          <FormSection title="Descripción" description="Textos de la ficha del producto." columns={1}>
            <Field label="Bajada" error={errors.shortDescription?.message} help="Una o dos frases para listados y vista rápida.">
              {(a) => <Textarea {...a} rows={2} className="text-sm" {...register("shortDescription")} />}
            </Field>
            <Field label="Descripción" optional error={errors.description?.message}>
              {(a) => <Textarea {...a} rows={5} className="text-sm" {...register("description")} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[13px] font-medium text-ink">Características</p>
                <Controller control={control} name="features" render={({ field }) => <ListEditor label="Características" value={field.value} onChange={field.onChange} placeholder="Ej.: Cierre de botones" />} />
                {errors.features && <p className="mt-1 text-[12px] text-danger">Revisa las características: no dejes elementos vacíos.</p>}
              </div>
              <div>
                <p className="mb-1.5 text-[13px] font-medium text-ink">Cuidados</p>
                <Controller control={control} name="care" render={({ field }) => <ListEditor label="Cuidados" value={field.value} onChange={field.onChange} placeholder="Ej.: Lavar a 30 °C" />} />
                {errors.care && <p className="mt-1 text-[12px] text-danger">Revisa los cuidados: no dejes elementos vacíos.</p>}
              </div>
            </div>
          </FormSection>

          <FormSection title="Tela y materiales" description="Con tela maestra, la composición, textura y colores se heredan de la tela (y se puede pedir muestra).">
            <Field label="Tela maestra" optional>
              {(a) => (
                <Select {...a} className={ctl} {...register("fabricId", { setValueAs: (v) => v || "" })}>
                  <option value="">Sin tela maestra</option>
                  {db.fabrics.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} · {f.name}
                      {f.active ? "" : " (inactiva)"}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Composición" optional help={fabric ? `Heredada de la tela: ${fabric.composition}` : undefined}>
              {(a) => <Input {...a} className={ctl} disabled={!!fabric} placeholder="Ej.: 100 % lino" {...register("composition")} />}
            </Field>
            {!fabric && (
              <>
                <Field label="Material" optional>
                  {(a) => (
                    <Select {...a} className={ctl} {...register("materialId", { setValueAs: (v) => v || "" })}>
                      <option value="">Sin material</option>
                      {db.materials.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Diseño" optional>
                    {(a) => (
                      <Select {...a} className={ctl} {...register("pattern", { setValueAs: emptyToUndefined })}>
                        <option value="">—</option>
                        {Object.entries(PATTERN_LABELS).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label="Textura" optional>
                    {(a) => (
                      <Select {...a} className={ctl} {...register("texture", { setValueAs: emptyToUndefined })}>
                        <option value="">—</option>
                        {Object.entries(TEXTURE_LABELS).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                </div>
              </>
            )}
            <FullRow>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Telas compatibles</p>
              <Controller control={control} name="compatibleFabricIds" render={({ field }) => <MultiPicker label="Telas compatibles" options={fabricOptions} value={field.value} onChange={field.onChange} placeholder="Agregar telas" emptyText="Ninguna (sólo la tela maestra)" />} />
            </FullRow>
          </FormSection>

          <FormSection title="Atributos" description={type ? `Atributos aplicables al tipo «${type.name}». Alimentan los filtros de la tienda.` : "Valores para los filtros de la tienda."} columns={2}>
            {attributeList.map((attr) => (
              <div key={attr.id}>
                <p className="mb-1.5 text-[13px] font-medium text-ink">{attr.name}</p>
                <Controller
                  control={control}
                  name={`attributes.${attr.id}`}
                  defaultValue={[]}
                  render={({ field }) => (
                    <MultiPicker
                      label={attr.name}
                      options={[...attr.values].sort((a, b) => a.order - b.order).map((v) => ({ value: v.id, label: v.label, swatch: v.hex }))}
                      value={field.value ?? []}
                      onChange={field.onChange}
                      placeholder={`Elegir ${attr.name.toLowerCase()}`}
                    />
                  )}
                />
              </div>
            ))}
          </FormSection>

          <VariantsSection control={control} register={register} errors={errors} db={db} fabricId={fabricId} commerceMode={commerceMode} getValues={getValues} />

          <FormSection title="Relaciones" description="Sugerencias en la ficha, colecciones y ambientes.">
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Productos relacionados</p>
              <Controller control={control} name="relatedIds" render={({ field }) => <MultiPicker label="Productos relacionados" options={productOptions} value={field.value} onChange={field.onChange} placeholder="Agregar productos" max={12} />} />
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Complementarios («completa el look»)</p>
              <Controller control={control} name="complementaryIds" render={({ field }) => <MultiPicker label="Productos complementarios" options={productOptions} value={field.value} onChange={field.onChange} placeholder="Agregar productos" max={12} />} />
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Colecciones</p>
              <Controller control={control} name="collectionIds" render={({ field }) => <MultiPicker label="Colecciones" options={collectionOptions} value={field.value} onChange={field.onChange} placeholder="Agregar colecciones" />} />
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Ambientes</p>
              <Controller
                control={control}
                name="roomTypes"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {(Object.keys(ROOM_TYPE_LABELS) as Array<keyof typeof ROOM_TYPE_LABELS>).map((r) => (
                      <Checkbox key={r} label={ROOM_TYPE_LABELS[r]} checked={field.value.includes(r)} onCheckedChange={(on) => field.onChange(on ? [...field.value, r] : field.value.filter((x) => x !== r))} />
                    ))}
                  </div>
                )}
              />
            </div>
          </FormSection>

          <FormSection title="Fotografías" description="Las fotos subidas reemplazan la ilustración generada. Se guardan sólo en este navegador (IndexedDB)." columns={1}>
            <Controller
              control={control}
              name="photos"
              render={({ field }) => {
                const refs: PhotoRef[] = field.value.map((mediaId, i) => ({ id: `ph-${i}-${mediaId}`, slot: i === 0 ? "principal" : "extra", mediaId, name: i === 0 ? "Foto principal" : `Foto ${i + 1}` }));
                return (
                  <PhotoUploader
                    label="Fotografías del producto"
                    slots={[{ id: "principal", label: "Foto principal", hint: "Reemplaza la ilustración" }]}
                    maxExtra={5}
                    value={refs}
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
          <Panel title="Vista previa" description="Así se verá la tarjeta en la tienda (no interactiva).">
            <ProductPreview control={control} base={initial} id={product?.id} />
          </Panel>
          {!isNew && (
            <Panel title="Información">
              <KeyValueList
                columns={1}
                items={[
                  { label: "Creado", value: formatDate(product.createdAt) },
                  { label: "Unidades vendidas (demo)", value: product.salesCount },
                  { label: "Variantes", value: product.variants.length },
                ]}
              />
            </Panel>
          )}
        </aside>

        <div className="xl:col-span-2">
          <SaveBar dirty={isDirty || isNew} saving={isSubmitting} form="product-form" label={isNew ? "Crear producto" : "Guardar cambios"} onReset={isNew ? undefined : () => reset()} />
        </div>
      </form>
    </AdminPage>
  );
}

function ProductPreview({ control, base, id }: { control: Control<ProductFormValues>; base: ProductInput; id?: string }) {
  // Sin memo: useWatch puede devolver el mismo objeto mutado entre cambios.
  const values = useWatch({ control }) as ProductFormValues;
  const input = (() => {
    try {
      return formToInput({ ...inputToForm(base), ...values, variants: (values.variants ?? []).map((v) => ({ ...v, price: Number(v.price) || 0, stock: Number(v.stock) || 0, reorderPoint: Number(v.reorderPoint) || 0 })) });
    } catch {
      return base;
    }
  })();
  const preview: Product = { ...input, id: id ?? "preview", name: input.name || "Nombre del producto", basePrice: Number(input.basePrice) || 0, createdAt: "", salesCount: 0 };
  return (
    <div inert role="group" aria-label="Vista previa de la tarjeta de producto" className="mx-auto max-w-56">
      <ProductCard product={preview} sizes="sm" preview />
    </div>
  );
}

function VariantsSection({
  control,
  register,
  errors,
  db,
  fabricId,
  commerceMode,
  getValues,
}: {
  control: Control<ProductFormValues>;
  register: UseFormRegister<ProductFormValues>;
  errors: FieldErrors<ProductFormValues>;
  db: Db;
  fabricId?: string;
  commerceMode: ProductFormValues["commerceMode"];
  getValues: () => ProductFormValues;
}) {
  const { fields, append, remove } = useFieldArray({ control, name: "variants", keyName: "_key" });
  const fabric = db.fabrics.find((f) => f.id === fabricId);
  const colorAttr = db.attributes.find((a) => a.id === "color");
  const sizeAttr = db.attributes.find((a) => a.id === "medida");
  const colorOptions = fabric ? fabric.variants.map((v) => ({ value: v.colorId, label: `${v.name}` })) : (colorAttr?.values ?? []).map((v) => ({ value: v.id, label: v.label }));
  const sizeOptions = (sizeAttr?.values ?? []).map((v) => ({ value: v.id, label: v.label }));

  const generate = () => {
    const v = getValues();
    const colors = fabric ? fabric.variants.map((x) => x.colorId) : (v.attributes.color ?? []);
    const sizes = v.attributes.medida ?? [];
    const combos = (colors.length ? colors : [""]).flatMap((c) => (sizes.length ? sizes : [""]).map((s) => [c, s] as const));
    const existing = new Set(v.variants.map((x) => `${x.colorId ?? ""}|${x.sizeId ?? ""}`));
    const base = (v.sku || slugify(v.name).toUpperCase().slice(0, 10) || "SKU").toUpperCase();
    let added = 0;
    for (const [c, s] of combos) {
      if (!c && !s) continue;
      if (existing.has(`${c}|${s}`)) continue;
      const part = (id: string) => (id.split(":")[1] ?? id).slice(0, 6).toUpperCase();
      append({ id: "", sku: [base, c && part(c), s && part(s)].filter(Boolean).join("-"), colorId: c, sizeId: s, price: v.basePrice || 0, stock: 0, reorderPoint: 2, dimensions: "", madeToOrder: commerceMode !== "direct" });
      added++;
    }
    toast.info(added ? `Se agregaron ${added} variantes` : "No hay combinaciones nuevas", added ? "Completa precio y stock de cada una." : "Elige colores (o una tela maestra) y medidas en Atributos.");
  };

  return (
    <FormSection
      title="Variantes"
      description="Cada combinación de color y medida con su SKU, precio (IVA incluido) y stock. El stock bajo el punto de reorden genera alertas."
      columns={1}
      aside={
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => append({ id: "", sku: "", colorId: "", sizeId: "", price: getValues().basePrice || 0, stock: 0, reorderPoint: 2, dimensions: "", madeToOrder: commerceMode !== "direct" })}>
            <Plus /> Agregar variante
          </Button>
          <Button size="sm" variant="ghost" onClick={generate}>
            <Wand2 /> Generar desde atributos
          </Button>
        </div>
      }
    >
      {errors.variants?.message && <Notice tone="danger">{errors.variants.message}</Notice>}
      {errors.variants?.root?.message && <Notice tone="danger">{errors.variants.root.message}</Notice>}
      {fields.length === 0 ? (
        <p className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-soft">Sin variantes. {commerceMode === "direct" ? "Agrega al menos una para vender el producto." : "Opcional para confecciones y servicios."}</p>
      ) : (
        <ol className="space-y-2">
          {fields.map((f, i) => {
            const e = errors.variants?.[i];
            const label = [colorOptions.find((c) => c.value === f.colorId)?.label ?? attributeValue(db, f.colorId)?.label, sizeOptions.find((s) => s.value === f.sizeId)?.label].filter(Boolean).join(" · ") || `Variante ${i + 1}`;
            return (
              <li key={f._key} className="rounded-md border border-line bg-white p-2.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-medium text-ink">{label}</p>
                  <IconButton size="sm" label={`Quitar ${label}`} onClick={() => remove(i)} className="text-ink-soft hover:text-danger">
                    <Trash2 />
                  </IconButton>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                  <VField label="Color" className="col-span-2 sm:col-span-1 lg:col-span-1">
                    {(id) => (
                      <Select id={id} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.colorId`)}>
                        <option value="">—</option>
                        {colorOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </VField>
                  <VField label="Medida" className="col-span-2 sm:col-span-1 lg:col-span-1">
                    {(id) => (
                      <Select id={id} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.sizeId`)}>
                        <option value="">—</option>
                        {sizeOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </VField>
                  <VField label="SKU" error={e?.sku?.message} className="col-span-2">
                    {(id) => <Input id={id} aria-invalid={!!e?.sku || undefined} className="h-8 px-2 font-mono text-[12.5px] uppercase" {...register(`variants.${i}.sku`)} />}
                  </VField>
                  <VField label="Precio" error={e?.price?.message}>
                    {(id) => <Input id={id} type="number" min={0} aria-invalid={!!e?.price || undefined} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.price`, { setValueAs: toNumber })} />}
                  </VField>
                  <VField label="P. comparativo" error={e?.compareAtPrice?.message}>
                    {(id) => <Input id={id} type="number" min={0} aria-invalid={!!e?.compareAtPrice || undefined} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.compareAtPrice`, { setValueAs: toNumber })} />}
                  </VField>
                  <VField label="Stock" error={e?.stock?.message}>
                    {(id) => <Input id={id} type="number" min={0} aria-invalid={!!e?.stock || undefined} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.stock`, { setValueAs: toNumber })} />}
                  </VField>
                  <VField label="Reorden" error={e?.reorderPoint?.message}>
                    {(id) => <Input id={id} type="number" min={0} aria-invalid={!!e?.reorderPoint || undefined} className="h-8 px-2 text-[13px]" {...register(`variants.${i}.reorderPoint`, { setValueAs: toNumber })} />}
                  </VField>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <Controller control={control} name={`variants.${i}.madeToOrder`} render={({ field }) => <Checkbox label="Bajo pedido (se fabrica aunque no haya stock)" checked={!!field.value} onCheckedChange={field.onChange} />} />
                  <label className="flex items-center gap-1.5 text-[12.5px] text-ink-soft">
                    Medidas
                    <input className="h-7 w-44 rounded-sm border border-line-strong bg-white px-2 text-[12.5px] text-ink" placeholder="Ej.: 150 × 200 cm" {...register(`variants.${i}.dimensions`)} />
                  </label>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </FormSection>
  );
}

function VField({ label, error, className, children }: { label: string; error?: string; className?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-0.5 block text-[11.5px] text-ink-soft">
        {label}
      </label>
      {children(id)}
      {error && (
        <p role="alert" className="mt-0.5 text-[11.5px] leading-tight text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
