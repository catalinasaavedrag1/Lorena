"use client";

import Link from "next/link";
import { ExternalLink, Pencil, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { Collection, Db } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { ActiveBadge, AdminPage, ColorField, ConfirmDelete, MultiPicker, ReorderButtons, isHex } from "@/features/admin/ui";
import { useDb } from "@/hooks/use-store";
import { slugify } from "@/lib/text";
import { deleteCollection, moveCollection, saveCollection, type CollectionInput } from "@/services/admin/catalog";
import { SLUG_RE } from "@/features/admin/products/product-schema";

/** Colecciones editoriales y su asignación de productos. */
export function CollectionManager() {
  const db = useDb();
  const list = [...db.collections].sort((a, b) => a.order - b.order);
  const [editing, setEditing] = useState<{ collection?: Collection } | null>(null);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of db.products) for (const c of p.collectionIds) m.set(c, (m.get(c) ?? 0) + 1);
    return m;
  }, [db.products]);

  return (
    <AdminPage
      title="Colecciones"
      breadcrumbs={[{ label: "Catálogo" }, { label: "Colecciones" }]}
      description="Agrupaciones editoriales por estilo y temporada. El orden define cómo aparecen en la tienda y en el menú de inspiración."
      actions={
        <Button size="sm" onClick={() => setEditing({})}>
          <Plus /> Nueva colección
        </Button>
      }
    >
      <ul className="divide-y divide-line rounded-md border border-line bg-surface">
        {list.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
            <span className="flex h-8 w-20 shrink-0 overflow-hidden rounded-xs border border-ink/5" aria-hidden>
              {c.palette.map((hex, k) => (
                <span key={k} className="flex-1" style={{ background: hex }} />
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <button type="button" onClick={() => setEditing({ collection: c })} className="cursor-pointer text-left text-[13.5px] font-medium text-ink hover:underline">
                {c.name}
              </button>
              <span className="block truncate text-[12px] text-ink-soft">
                {c.tagline}
                {c.season && ` · ${c.season}`}
              </span>
            </span>
            <span className="flex items-center gap-2 text-[12px] text-ink-soft">
              <span className="tabular-nums">{counts.get(c.id) ?? 0} productos</span>
              {c.featured && <Badge tone="olive">Destacada</Badge>}
              <ActiveBadge active={c.active} on="Activa" off="Inactiva" />
            </span>
            <span className="flex items-center">
              <ReorderButtons index={i} count={list.length} label={c.name} onMove={(from, to) => moveCollection(c.id, to > from ? 1 : -1)} />
              <IconButton size="sm" label={`Editar ${c.name}`} onClick={() => setEditing({ collection: c })}>
                <Pencil />
              </IconButton>
              {c.active ? (
                <Link href={`/colecciones/${c.slug}`} className="inline-flex size-8 items-center justify-center rounded-sm hover:bg-linen" aria-label={`Ver ${c.name} en la tienda`} title="Ver en la tienda">
                  <ExternalLink className="size-4" aria-hidden />
                </Link>
              ) : (
                <span className="size-8" aria-hidden />
              )}
              <ConfirmDelete
                itemName={`la colección ${c.name}`}
                description="Los productos y telas dejarán de pertenecer a esta colección. Los productos no se eliminan."
                onConfirm={() => {
                  deleteCollection(c.id);
                  toast({ title: "Colección eliminada", description: c.name });
                }}
              />
            </span>
          </li>
        ))}
        {list.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-ink-soft">Aún no hay colecciones.</li>}
      </ul>
      {editing && <CollectionDialog db={db} collection={editing.collection} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

function CollectionDialog({ db, collection, onClose }: { db: Db; collection?: Collection; onClose: () => void }) {
  const [v, setV] = useState<CollectionInput>(
    collection
      ? { ...structuredClone(collection) }
      : { slug: "", name: "", tagline: "", description: "", palette: ["#D4C1A9", "#7B8266", "#B97860"], roomId: undefined, season: "", order: db.collections.length, featured: false, active: true },
  );
  const [productIds, setProductIds] = useState<string[]>(() => (collection ? db.products.filter((p) => p.collectionIds.includes(collection.id)).map((p) => p.id) : []));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof CollectionInput>(k: K, value: CollectionInput[K]) => setV((s) => ({ ...s, [k]: value }));
  const productOptions = useMemo(() => db.products.map((p) => ({ value: p.id, label: p.name, hint: p.active ? undefined : "oculto" })), [db.products]);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (v.name.trim().length < 2) e.name = "Ingresa un nombre.";
    if (!SLUG_RE.test(v.slug)) e.slug = "Usa sólo minúsculas, números y guiones.";
    if (!v.tagline.trim()) e.tagline = "Escribe una bajada breve.";
    if (v.palette.length === 0) e.palette = "Agrega al menos un color.";
    else if (v.palette.some((h) => !isHex(h))) e.palette = "Todos los colores deben tener formato #RRGGBB.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const res = await saveCollection({ ...v, palette: v.palette.map((h) => h.toUpperCase()), season: v.season?.trim() || undefined }, productIds, collection?.id);
    setSaving(false);
    if (!res.ok) return setErrors({ slug: res.error });
    toast({ title: collection ? "Colección actualizada" : "Colección creada", description: `${productIds.length} productos asignados.` });
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={collection ? `Editar ${collection.name}` : "Nueva colección"}
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="sm" loading={saving} onClick={submit}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre" error={errors.name}>
          {(a) => (
            <Input
              {...a}
              className="h-9 text-sm"
              value={v.name}
              onChange={(e) => {
                set("name", e.target.value);
                if (!collection) set("slug", slugify(e.target.value));
              }}
            />
          )}
        </Field>
        <Field label="Slug" error={errors.slug} help={`/colecciones/${v.slug || "…"}`}>
          {(a) => <Input {...a} className="h-9 font-mono text-[13px]" value={v.slug} onChange={(e) => set("slug", e.target.value)} />}
        </Field>
        <Field label="Bajada" error={errors.tagline}>
          {(a) => <Input {...a} className="h-9 text-sm" value={v.tagline} onChange={(e) => set("tagline", e.target.value)} />}
        </Field>
        <Field label="Temporada" optional>
          {(a) => <Input {...a} className="h-9 text-sm" value={v.season ?? ""} placeholder="Ej.: Otoño–invierno" onChange={(e) => set("season", e.target.value)} />}
        </Field>
        <div className="sm:col-span-2">
          <Field label="Descripción" optional>
            {(a) => <Textarea {...a} rows={2} className="text-sm" value={v.description} onChange={(e) => set("description", e.target.value)} />}
          </Field>
        </div>
        <Field label="Ambiente que la ilustra" optional>
          {(a) => (
            <Select {...a} className="h-9 text-sm" value={v.roomId ?? ""} onChange={(e) => set("roomId", e.target.value || undefined)}>
              <option value="">Sin ambiente</option>
              {db.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="space-y-2.5 pt-1">
          <Switch checked={v.featured} onCheckedChange={(x) => set("featured", x)} label="Destacada" />
          <Switch checked={v.active} onCheckedChange={(x) => set("active", x)} label="Activa en la tienda" />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-[13px] font-medium text-ink">Paleta de colores</legend>
          <div className="flex flex-wrap gap-2">
            {v.palette.map((hex, i) => (
              <div key={i} className="flex items-center gap-1">
                <div className="w-40">
                  <ColorField label={`Color ${i + 1} de la paleta`} value={hex} onChange={(x) => set("palette", v.palette.map((h, k) => (k === i ? x : h)))} />
                </div>
                <IconButton size="sm" label={`Quitar color ${i + 1}`} onClick={() => set("palette", v.palette.filter((_, k) => k !== i))}>
                  <X />
                </IconButton>
              </div>
            ))}
            {v.palette.length < 6 && (
              <Button size="sm" variant="secondary" className="h-9" onClick={() => set("palette", [...v.palette, "#D4C1A9"])}>
                <Plus /> Color
              </Button>
            )}
          </div>
          {errors.palette && (
            <p role="alert" className="mt-1 text-[12px] text-danger">
              {errors.palette}
            </p>
          )}
        </fieldset>
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-[13px] font-medium text-ink">Productos de la colección ({productIds.length})</p>
          <MultiPicker label="Productos de la colección" options={productOptions} value={productIds} onChange={setProductIds} placeholder="Asignar productos" />
        </div>
      </div>
    </Dialog>
  );
}
