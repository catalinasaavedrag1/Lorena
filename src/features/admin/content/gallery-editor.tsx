"use client";

import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import type { BeforeAfterProject, Db } from "@/domain";
import { ProjectBeforeAfter } from "@/components/art/project-before-after";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { ActiveBadge, ColorField, ConfirmDelete, isHex } from "@/features/admin/ui";
import { deleteGalleryItem, saveGalleryItem } from "@/services/admin/content";

const FURNITURE: Record<BeforeAfterProject["furniture"], string> = { sofa: "Sofá", armchair: "Sillón", wingchair: "Sitial de orejas", chair: "Silla", headboard: "Respaldo de cama" };

/** Pestaña "Galería antes/después" (proyectos de tapicería ilustrados). */
export function GalleryEditor({ db }: { db: Db }) {
  const [editing, setEditing] = useState<{ item?: BeforeAfterProject } | null>(null);
  const items = db.content.gallery;
  return (
    <div className="space-y-3">
      <Notice tone="demo">Proyectos ilustrativos de la demostración: no corresponden a trabajos ni clientes reales. El primero activo se destaca en la página de inicio.</Notice>
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setEditing({})}>
          <Plus /> Nuevo proyecto
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-[13px] text-ink-soft">La galería está vacía.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((g) => {
            const fabric = db.fabrics.find((f) => f.id === g.fabricId);
            return (
              <li key={g.id} className="overflow-hidden rounded-md border border-line bg-surface">
                <div className="flex h-16" aria-hidden>
                  <span className="flex-1" style={{ background: g.beforeHex }} />
                  <span className="flex-1" style={{ background: g.afterHex }} />
                </div>
                <div className="space-y-1 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" className="cursor-pointer text-left text-[13.5px] font-medium text-ink hover:underline" onClick={() => setEditing({ item: g })}>
                      {g.title}
                    </button>
                    <ActiveBadge active={g.active} on="Activo" off="Inactivo" />
                  </div>
                  <p className="text-[12px] text-ink-soft">
                    {FURNITURE[g.furniture]} · {g.durationDays} días{fabric ? ` · ${fabric.name}` : ""}
                  </p>
                  <p className="line-clamp-2 text-[12.5px] text-ink-soft">{g.description}</p>
                  <div className="flex justify-end pt-1">
                    <IconButton size="sm" label={`Editar ${g.title}`} onClick={() => setEditing({ item: g })}>
                      <Pencil />
                    </IconButton>
                    <ConfirmDelete
                      itemName={`el proyecto «${g.title}»`}
                      onConfirm={() => {
                        deleteGalleryItem(g.id);
                        toast({ title: "Proyecto eliminado" });
                      }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <GalleryDialog db={db} item={editing.item} onClose={() => setEditing(null)} />}
    </div>
  );
}

function GalleryDialog({ db, item, onClose }: { db: Db; item?: BeforeAfterProject; onClose: () => void }) {
  const [v, setV] = useState<Omit<BeforeAfterProject, "id"> & { id?: string }>(() => (item ? structuredClone(item) : { title: "", furniture: "armchair", description: "", beforeHex: "#8C7A6B", afterHex: "#7B8266", durationDays: 10, active: true }));
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof BeforeAfterProject>(k: K, value: BeforeAfterProject[K]) => setV((s) => ({ ...s, [k]: value }));
  const upholstery = db.fabrics.filter((f) => f.applications.includes("tapiceria" as never));

  const submit = async () => {
    if (!isHex(v.beforeHex) || !isHex(v.afterHex)) return setError("Los colores deben tener formato #RRGGBB.");
    setSaving(true);
    const res = await saveGalleryItem({ ...v, title: v.title.trim(), description: v.description.trim() });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    toast({ title: item ? "Proyecto actualizado" : "Proyecto agregado" });
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={item ? `Editar «${item.title}»` : "Nuevo proyecto antes/después"}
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
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Título">
              {(a) => <Input {...a} className="h-9 text-sm" value={v.title} onChange={(e) => set("title", e.target.value)} />}
            </Field>
          </div>
          <Field label="Mueble">
            {(a) => (
              <Select {...a} className="h-9 text-sm" value={v.furniture} onChange={(e) => set("furniture", e.target.value as BeforeAfterProject["furniture"])}>
                {Object.entries(FURNITURE).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Duración (días)">
            {(a) => <Input {...a} type="number" min={1} className="h-9 text-sm" value={v.durationDays} onChange={(e) => set("durationDays", Number(e.target.value))} />}
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción">
              {(a) => <Textarea {...a} rows={2} className="text-sm" value={v.description} onChange={(e) => set("description", e.target.value)} />}
            </Field>
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink">Color antes</p>
            <ColorField label="Color antes" value={v.beforeHex} onChange={(x) => set("beforeHex", x)} />
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink">Color después</p>
            <ColorField label="Color después" value={v.afterHex} onChange={(x) => set("afterHex", x)} />
          </div>
          <Field label="Tela utilizada" optional>
            {(a) => (
              <Select {...a} className="h-9 text-sm" value={v.fabricId ?? ""} onChange={(e) => set("fabricId", e.target.value || undefined)}>
                <option value="">Sin tela asociada</option>
                {upholstery.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="flex items-end pb-1">
            <Switch checked={v.active} onCheckedChange={(on) => set("active", on)} label="Activo" />
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[12.5px] text-ink-soft">Vista previa</p>
          {isHex(v.beforeHex) && isHex(v.afterHex) && <ProjectBeforeAfter project={{ ...v, id: v.id ?? "preview", title: v.title || "Proyecto" }} className="aspect-square w-full" />}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[12.5px] text-danger">
          {error}
        </p>
      )}
    </Dialog>
  );
}
