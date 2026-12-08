"use client";

import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import type { Attribute, AttributeKind, AttributeValue } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { AdminPage, ColorField, ConfirmDelete, Panel, ReorderButtons, isHex } from "@/features/admin/ui";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { slugify } from "@/lib/text";
import { attributeUsage, deleteAttribute, deleteAttributeValue, moveAttributeValue, saveAttribute, saveAttributeValue, valueUsage } from "@/services/admin/catalog";

const KIND_LABELS: Record<AttributeKind, string> = { color: "Color (con muestra)", select: "Selección única", multiselect: "Selección múltiple", boolean: "Sí / no" };

/** Atributos de filtro (color, medida, estilo…) y sus valores. */
export function AttributeManager() {
  const db = useDb();
  const attributes = [...db.attributes].sort((a, b) => a.order - b.order);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = attributes.find((a) => a.id === selectedId) ?? attributes[0];
  const [editAttr, setEditAttr] = useState<{ attr?: Attribute } | null>(null);
  const [editValue, setEditValue] = useState<{ value?: AttributeValue } | null>(null);

  return (
    <AdminPage
      title="Atributos"
      breadcrumbs={[{ label: "Catálogo" }, { label: "Atributos" }]}
      description="Definen las variantes y los filtros dinámicos de la tienda. Los colores se comparten entre productos y telas; los sinónimos mejoran la búsqueda."
      actions={
        <Button size="sm" onClick={() => setEditAttr({})}>
          <Plus /> Nuevo atributo
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label="Atributos" className="rounded-md border border-line bg-surface p-1.5 lg:self-start">
          <ul className="space-y-px">
            {attributes.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  aria-current={selected?.id === a.id ? "true" : undefined}
                  className={cn("flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left text-[13.5px]", selected?.id === a.id ? "bg-ink text-white" : "text-ink hover:bg-linen")}
                >
                  <span className="truncate">{a.name}</span>
                  <span className={cn("text-[11.5px] tabular-nums", selected?.id === a.id ? "text-white/70" : "text-ink-faint")}>{a.values.length}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {selected ? (
          <Panel
            title={selected.name}
            description={`${KIND_LABELS[selected.kind]} · ${selected.filterable ? "Se usa como filtro" : "No filtrable"} · usado en ${attributeUsage(db, selected.id)} producto(s)`}
            actions={
              <>
                <Button size="sm" variant="secondary" onClick={() => setEditAttr({ attr: selected })}>
                  <Pencil /> Editar atributo
                </Button>
                <ConfirmDelete
                  itemName={`el atributo ${selected.name}`}
                  disabled={attributeUsage(db, selected.id) > 0}
                  disabledReason="El atributo está en uso en productos"
                  onConfirm={() => {
                    const res = deleteAttribute(selected.id);
                    if (!res.ok) toast.error("No se pudo eliminar", res.error);
                    else {
                      toast({ title: "Atributo eliminado" });
                      setSelectedId(null);
                    }
                  }}
                />
              </>
            }
            flush
          >
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2">
              <p className="text-[12.5px] text-ink-soft">{selected.description || "Valores ordenados como se muestran en los filtros."}</p>
              <Button size="sm" onClick={() => setEditValue({})}>
                <Plus /> Agregar valor
              </Button>
            </div>
            {selected.values.length === 0 ? (
              <EmptyState title="Sin valores" description="Agrega el primer valor de este atributo." className="py-8" />
            ) : (
              <ul className="divide-y divide-line">
                {[...selected.values]
                  .sort((a, b) => a.order - b.order)
                  .map((v, i, list) => {
                    const used = valueUsage(db, v.id);
                    return (
                      <li key={v.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-1.5">
                        {selected.kind === "color" && <span className="size-5 shrink-0 rounded-full border border-ink/10" style={{ background: v.hex ?? "#fff" }} aria-hidden />}
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] text-ink">{v.label}</span>
                          <span className="block truncate text-[11.5px] text-ink-faint">
                            {v.slug}
                            {v.hex && ` · ${v.hex}`}
                            {v.synonyms?.length ? ` · sinónimos: ${v.synonyms.join(", ")}` : ""}
                          </span>
                        </span>
                        {used > 0 && <Badge>{used} en uso</Badge>}
                        <span className="flex items-center">
                          <ReorderButtons index={i} count={list.length} label={v.label} onMove={(from, to) => moveAttributeValue(selected.id, from, to)} />
                          <IconButton size="sm" label={`Editar ${v.label}`} onClick={() => setEditValue({ value: v })}>
                            <Pencil />
                          </IconButton>
                          <ConfirmDelete
                            itemName={v.label}
                            disabled={used > 0}
                            disabledReason={`${v.label} está en uso`}
                            onConfirm={() => {
                              const res = deleteAttributeValue(selected.id, v.id);
                              if (!res.ok) toast.error("No se pudo eliminar", res.error);
                              else toast({ title: "Valor eliminado", description: v.label });
                            }}
                          />
                        </span>
                      </li>
                    );
                  })}
              </ul>
            )}
          </Panel>
        ) : (
          <EmptyState title="No hay atributos" description="Crea el primero." />
        )}
      </div>

      {editAttr && (
        <AttributeDialog
          attr={editAttr.attr}
          onClose={(id) => {
            setEditAttr(null);
            if (id) setSelectedId(id);
          }}
        />
      )}
      {editValue && selected && <ValueDialog attr={selected} value={editValue.value} onClose={() => setEditValue(null)} />}
    </AdminPage>
  );
}

function AttributeDialog({ attr, onClose }: { attr?: Attribute; onClose: (id?: string) => void }) {
  const [name, setName] = useState(attr?.name ?? "");
  const [slug, setSlug] = useState(attr?.slug ?? "");
  const [kind, setKind] = useState<AttributeKind>(attr?.kind ?? "select");
  const [filterable, setFilterable] = useState(attr?.filterable ?? true);
  const [description, setDescription] = useState(attr?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (name.trim().length < 2) return setError("Ingresa un nombre (mínimo 2 caracteres).");
    setSaving(true);
    const res = await saveAttribute({ name: name.trim(), slug: slug.trim() || slugify(name), kind, filterable, description: description.trim() || undefined }, attr?.id);
    setSaving(false);
    if (!res.ok) return setError(res.error);
    toast({ title: attr ? "Atributo actualizado" : "Atributo creado" });
    onClose(res.value.id);
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={attr ? `Editar ${attr.name}` : "Nuevo atributo"}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => onClose()}>
            Cancelar
          </Button>
          <Button size="sm" loading={saving} onClick={submit}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre" error={error && !name.trim() ? error : undefined}>
          {(a) => <Input {...a} className="h-9 text-sm" value={name} onChange={(e) => (setName(e.target.value), !attr && setSlug(slugify(e.target.value)))} />}
        </Field>
        <Field label="Slug" help={attr ? "El identificador interno no cambia (para no romper referencias)." : "Será también el identificador interno."}>
          {(a) => <Input {...a} className="h-9 font-mono text-[13px]" value={slug} onChange={(e) => setSlug(e.target.value)} />}
        </Field>
        <Field label="Tipo">
          {(a) => (
            <Select {...a} className="h-9 text-sm" value={kind} onChange={(e) => setKind(e.target.value as AttributeKind)}>
              {Object.entries(KIND_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="pt-6">
          <Switch checked={filterable} onCheckedChange={setFilterable} label="Usar como filtro" />
        </div>
        <div className="sm:col-span-2">
          <Field label="Descripción" optional>
            {(a) => <Textarea {...a} rows={2} className="text-sm" value={description} onChange={(e) => setDescription(e.target.value)} />}
          </Field>
        </div>
        {error && (
          <p role="alert" className="text-[13px] text-danger sm:col-span-2">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}

function ValueDialog({ attr, value, onClose }: { attr: Attribute; value?: AttributeValue; onClose: () => void }) {
  const [label, setLabel] = useState(value?.label ?? "");
  const [slug, setSlug] = useState(value?.slug ?? "");
  const [hex, setHex] = useState(value?.hex ?? (attr.kind === "color" ? "#D4C1A9" : ""));
  const [synonyms, setSynonyms] = useState((value?.synonyms ?? []).join(", "));
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    if (!label.trim()) return setError("La etiqueta es obligatoria.");
    if (attr.kind === "color" && !isHex(hex)) return setError("El color debe tener formato #RRGGBB.");
    if (hex && !isHex(hex)) return setError("El color debe tener formato #RRGGBB o quedar vacío.");
    const res = saveAttributeValue(
      attr.id,
      {
        label: label.trim(),
        slug: slug.trim() || slugify(label),
        hex: hex ? hex.toUpperCase() : undefined,
        synonyms: synonyms
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
      value?.id,
    );
    if (!res.ok) return setError(res.error);
    toast({ title: value ? "Valor actualizado" : "Valor agregado", description: res.value.label });
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={value ? `Editar ${value.label}` : `Nuevo valor de ${attr.name}`}
      size="sm"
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
      <div className="grid gap-3">
        <Field label="Etiqueta">
          {(a) => <Input {...a} className="h-9 text-sm" value={label} onChange={(e) => (setLabel(e.target.value), !value && setSlug(slugify(e.target.value)))} />}
        </Field>
        <Field label="Slug" help={value ? "El identificador interno se conserva aunque cambies el slug." : undefined}>
          {(a) => <Input {...a} className="h-9 font-mono text-[13px]" value={slug} onChange={(e) => setSlug(e.target.value)} />}
        </Field>
        <Field label={attr.kind === "color" ? "Color (hex)" : "Color (hex, opcional)"}>{(a) => <ColorField id={a.id} label="Color" value={hex} onChange={setHex} />}</Field>
        <Field label="Sinónimos" optional help="Separados por comas. Ej.: beige, natural, crudo">
          {(a) => <Input {...a} className="h-9 text-sm" value={synonyms} onChange={(e) => setSynonyms(e.target.value)} />}
        </Field>
        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
