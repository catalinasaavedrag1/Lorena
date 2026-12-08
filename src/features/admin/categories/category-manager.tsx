"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronRight, ExternalLink, Pencil, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import type { Category, Db, ProductRender } from "@/domain";
import { ProductArt } from "@/components/art/product-art";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Badge, Notice } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { ActiveBadge, AdminPage, ColorField, ConfirmDelete, ReorderButtons, SearchField } from "@/features/admin/ui";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { normalize, slugify } from "@/lib/text";
import { categorySubtree, categoryTree, deleteCategory, moveCategory, saveCategory, setCategoryActive } from "@/services/admin/catalog";
import { categoryHref } from "@/services/catalog";
import { SLUG_RE } from "@/features/admin/products/product-schema";

const KIND_LABELS: Record<Category["kind"], string> = { products: "Productos", fabrics: "Telas", services: "Servicios" };

const schema = z.object({
  name: z.string().trim().min(2, "Ingresa un nombre").max(60),
  slug: z.string().trim().min(2, "Ingresa un slug").regex(SLUG_RE, "Usa sólo minúsculas, números y guiones"),
  parentId: z.string(),
  kind: z.enum(["products", "fabrics", "services"]),
  description: z.string().trim().max(300, "Máximo 300 caracteres"),
  render: z.string().min(1),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Usa un color #RRGGBB"),
  configuratorId: z.string(),
  showInNav: z.boolean(),
  active: z.boolean(),
});
type Values = z.infer<typeof schema>;

/** Renders disponibles para la miniatura (derivados de tipos de producto y categorías existentes). */
function renderOptions(db: Db): ProductRender[] {
  return [...new Set<ProductRender>([...db.productTypes.map((t) => t.render), ...db.categories.map((c) => c.art.render)])].sort();
}

/** Árbol de categorías con edición, reordenamiento y activación. */
export function CategoryManager() {
  const db = useDb();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ category?: Category; parentId?: string | null } | null>(null);
  const tree = useMemo(() => categoryTree(db), [db]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of db.products) for (const c of [p.categoryId, ...p.extraCategoryIds]) map.set(c, (map.get(c) ?? 0) + 1);
    return map;
  }, [db.products]);
  const visible = q ? tree.filter(({ category }) => normalize(`${category.name} ${category.slug}`).includes(normalize(q))) : tree;

  return (
    <AdminPage
      title="Categorías"
      breadcrumbs={[{ label: "Catálogo" }, { label: "Categorías" }]}
      description="Árbol del catálogo. El menú principal, el cajón móvil y el pie de la tienda se derivan de estas categorías (y del orden definido aquí)."
      actions={
        <Button size="sm" onClick={() => setEditing({ parentId: null })}>
          <Plus /> Nueva categoría
        </Button>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <SearchField value={q} onChange={setQ} placeholder="Buscar categoría" className="w-full sm:w-64" />
        <p className="text-[12.5px] text-ink-soft">
          {db.categories.length} categorías · usa las flechas para reordenar entre hermanas.
        </p>
      </div>
      <ul className="divide-y divide-line rounded-md border border-line bg-surface" aria-label="Árbol de categorías">
        {visible.map(({ category: c, depth, siblings, index }) => {
          const count = categorySubtree(db, c.id).reduce((n, id) => n + (counts.get(id) ?? 0), 0);
          const children = db.categories.filter((x) => x.parentId === c.id).length;
          return (
            <li key={c.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5", !c.active && "bg-linen/40")}>
              <span className="flex min-w-0 flex-1 items-center gap-2" style={{ paddingLeft: `${depth * 1.25}rem` }}>
                {depth > 0 && <ChevronRight className="size-3.5 shrink-0 text-ink-faint" aria-hidden />}
                <span className="size-8 shrink-0 overflow-hidden rounded-xs bg-linen">
                  <ProductArt render={c.art.render} hex={c.art.hex} ratio="square" />
                </span>
                <span className="min-w-0">
                  <button type="button" onClick={() => setEditing({ category: c })} className={cn("block cursor-pointer truncate text-left text-[13.5px] hover:underline", depth === 0 ? "font-semibold" : "font-medium", !c.active && "text-ink-soft")}>
                    {c.name}
                  </button>
                  <span className="block truncate text-[11.5px] text-ink-faint">
                    /{c.slug} · {KIND_LABELS[c.kind]}
                    {c.configuratorId && ` · configurador: ${db.configurators.find((x) => x.id === c.configuratorId)?.name ?? c.configuratorId}`}
                  </span>
                </span>
              </span>
              <span className="flex items-center gap-2 text-[12px] text-ink-soft">
                <span className="tabular-nums">{count} prod.</span>
                {!c.showInNav && <Badge>Fuera del menú</Badge>}
                <button
                  type="button"
                  onClick={() => {
                    setCategoryActive(c.id, !c.active);
                    toast({ title: c.active ? "Categoría desactivada" : "Categoría activada", description: c.name });
                  }}
                  className="cursor-pointer rounded-xs"
                  title={c.active ? "Desactivar" : "Activar"}
                  aria-label={`${c.name}: ${c.active ? "activa, desactivar" : "inactiva, activar"}`}
                >
                  <ActiveBadge active={c.active} on="Activa" off="Inactiva" />
                </button>
              </span>
              <span className="flex items-center">
                <ReorderButtons index={index} count={siblings.length} label={c.name} onMove={(from, to) => moveCategory(c.id, to > from ? 1 : -1)} />
                <IconButton size="sm" label={`Agregar subcategoría a ${c.name}`} onClick={() => setEditing({ parentId: c.id })}>
                  <Plus />
                </IconButton>
                <IconButton size="sm" label={`Editar ${c.name}`} onClick={() => setEditing({ category: c })}>
                  <Pencil />
                </IconButton>
                {c.active ? (
                  <Link href={categoryHref(db, c)} className="inline-flex size-8 items-center justify-center rounded-sm text-ink hover:bg-linen" aria-label={`Ver ${c.name} en la tienda`} title="Ver en la tienda">
                    <ExternalLink className="size-4" aria-hidden />
                  </Link>
                ) : (
                  <span className="size-8" aria-hidden />
                )}
                <ConfirmDelete
                  itemName={c.name}
                  disabled={children > 0 || db.products.some((p) => p.categoryId === c.id)}
                  disabledReason={children > 0 ? `${c.name} tiene subcategorías` : `${c.name} es la categoría principal de productos`}
                  onConfirm={() => {
                    const res = deleteCategory(c.id);
                    if (!res.ok) toast.error("No se pudo eliminar", res.error);
                    else toast({ title: "Categoría eliminada", description: c.name });
                  }}
                />
              </span>
            </li>
          );
        })}
        {visible.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-ink-soft">Sin coincidencias.</li>}
      </ul>
      {editing && <CategoryDialog db={db} category={editing.category} parentId={editing.parentId ?? null} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

function CategoryDialog({ db, category, parentId, onClose }: { db: Db; category?: Category; parentId: string | null; onClose: () => void }) {
  const parent = db.categories.find((c) => c.id === (category?.parentId ?? parentId));
  const defaults: Values = category
    ? { name: category.name, slug: category.slug, parentId: category.parentId ?? "", kind: category.kind, description: category.description, render: category.art.render, hex: category.art.hex, configuratorId: category.configuratorId ?? "", showInNav: category.showInNav, active: category.active }
    : { name: "", slug: "", parentId: parentId ?? "", kind: parent?.kind ?? "products", description: "", render: parent?.art.render ?? "folded-stack", hex: parent?.art.hex ?? "#D4C1A9", configuratorId: "", showInNav: true, active: true };
  const [slugTouched, setSlugTouched] = useState(!!category);
  const { register, control, handleSubmit, setValue, setError, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults });
  const { errors, isSubmitting } = formState;
  const [render, hex] = useWatch({ control, name: ["render", "hex"] });
  const blocked = new Set(category ? categorySubtree(db, category.id) : []);
  const parents = categoryTree(db).filter(({ category: c }) => !blocked.has(c.id));

  const submit = handleSubmit(async (v) => {
    const res = await saveCategory(
      {
        name: v.name,
        slug: v.slug,
        parentId: v.parentId || null,
        kind: v.kind,
        description: v.description,
        art: { render: v.render as ProductRender, hex: v.hex.toUpperCase() },
        configuratorId: (v.configuratorId || undefined) as Category["configuratorId"],
        showInNav: v.showInNav,
        active: v.active,
        fabricFilter: category?.fabricFilter,
        filterAttributeIds: category?.filterAttributeIds,
      },
      category?.id,
    );
    if (!res.ok) {
      if (res.error.includes("slug")) setError("slug", { message: res.error });
      else setError("parentId", { message: res.error });
      return;
    }
    toast({ title: category ? "Categoría actualizada" : "Categoría creada", description: "El menú de la tienda ya refleja el cambio." });
    onClose();
  });

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={category ? `Editar ${category.name}` : parent ? `Nueva subcategoría de ${parent.name}` : "Nueva categoría"}
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="sm" type="submit" form="category-form" loading={isSubmitting}>
            {category ? "Guardar" : "Crear categoría"}
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate className="grid gap-3.5 sm:grid-cols-[1fr_9rem]">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre" error={errors.name?.message}>
            {(a) => <Input {...a} className="h-9 text-sm" {...register("name", { onChange: (e) => !slugTouched && setValue("slug", slugify(e.target.value)) })} />}
          </Field>
          <Field label="Slug" error={errors.slug?.message}>
            {(a) => <Input {...a} className="h-9 font-mono text-[13px]" {...register("slug", { onChange: () => setSlugTouched(true) })} />}
          </Field>
          <Field label="Categoría padre" error={errors.parentId?.message}>
            {(a) => (
              <Select {...a} className="h-9 text-sm" {...register("parentId")}>
                <option value="">— Nivel superior —</option>
                {parents.map(({ category: c, depth }) => (
                  <option key={c.id} value={c.id}>
                    {"— ".repeat(depth)}
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Tipo">
            {(a) => (
              <Select {...a} className="h-9 text-sm" {...register("kind")}>
                {Object.entries(KIND_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción" optional error={errors.description?.message}>
              {(a) => <Textarea {...a} rows={2} className="text-sm" {...register("description")} />}
            </Field>
          </div>
          <Field label="Ilustración (render)">
            {(a) => (
              <Select {...a} className="h-9 text-sm" {...register("render")}>
                {renderOptions(db).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Color de la ilustración" error={errors.hex?.message}>
            {(a) => <Controller control={control} name="hex" render={({ field }) => <ColorField id={a.id} label="Color de la ilustración" value={field.value} onChange={field.onChange} invalid={!!errors.hex} />} />}
          </Field>
          <Field label="Lleva a un configurador" optional help="Si se elige, la categoría enlaza directamente al configurador a medida.">
            {(a) => (
              <Select {...a} className="h-9 text-sm" {...register("configuratorId")}>
                <option value="">No</option>
                {db.configurators.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="space-y-3 pt-1 sm:col-span-2">
            <Controller control={control} name="showInNav" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Mostrar en el menú" description="Las subcategorías activas aparecen en el mega menú de su categoría superior." />} />
            <Controller control={control} name="active" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Activa" description="Las categorías inactivas y sus productos exclusivos no se muestran en la tienda." />} />
          </div>
          {category?.fabricFilter && <Notice tone="info" className="sm:col-span-2">Esta categoría filtra el catálogo maestro de telas con reglas predefinidas (se conservan al guardar).</Notice>}
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">Vista previa</p>
          <div className="aspect-square overflow-hidden rounded-sm bg-linen">
            <ProductArt render={render} hex={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#D4C1A9"} ratio="square" title="Miniatura de navegación" />
          </div>
        </div>
      </form>
    </Dialog>
  );
}
