"use client";

import Link from "next/link";
import { Copy, ExternalLink, Pencil } from "lucide-react";
import { useState } from "react";
import type { ContentBlock, Db } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { ConfirmDelete, Panel, ReorderButtons, moveItem } from "@/features/admin/ui";
import { deleteBlock, saveBlock, setBlocks } from "@/services/admin/content";

/** Ubicaciones que la página de inicio sabe mostrar (se usa la primera versión activa de cada una). */
export const HOME_SLOTS: Array<{ key: string; label: string; description: string }> = [
  { key: "home.hero", label: "Portada principal", description: "Primer bloque de la página de inicio, con ambiente ilustrado." },
  { key: "home.custom", label: "Sección a medida", description: "Presenta los configuradores de confección a medida." },
  { key: "home.upholstery", label: "Sección tapicería", description: "Invitación a cotizar tapicería con un proyecto de la galería." },
  { key: "home.banner", label: "Banner de muestras", description: "Franja destacada a mitad de página." },
  { key: "home.b2b", label: "Banner empresas", description: "Franja para clientes corporativos." },
];

/** Pestaña "Inicio": versiones de cada bloque de la página de inicio. */
export function HomeBlocksEditor({ db }: { db: Db }) {
  const blocks = [...db.content.blocks].sort((a, b) => a.order - b.order);
  const [editing, setEditing] = useState<{ block?: ContentBlock; key: string } | null>(null);

  const reorderWithin = (key: string, from: number, to: number) => {
    const inSlot = blocks.filter((b) => b.key === key);
    const moved = moveItem(inSlot, from, to);
    let k = 0;
    setBlocks(blocks.map((b) => (b.key === key ? moved[k++]! : b)));
  };

  return (
    <div className="space-y-3">
      <p className="text-[12.5px] text-ink-soft">
        Cada ubicación puede tener varias versiones (por ejemplo, una portada de temporada). La tienda muestra la <strong>primera versión activa</strong>; usa las flechas para cambiar la prioridad.{" "}
        <Link href="/" className="inline-flex items-center gap-1 text-olive-deep underline-offset-4 hover:underline">
          Ver inicio <ExternalLink className="size-3" aria-hidden />
        </Link>
      </p>
      {HOME_SLOTS.map((slot) => {
        const list = blocks.filter((b) => b.key === slot.key);
        const live = list.find((b) => b.active);
        return (
          <Panel
            key={slot.key}
            title={slot.label}
            description={slot.description}
            flush
            actions={
              <Button size="sm" variant="ghost" onClick={() => setEditing({ key: slot.key })}>
                + Versión
              </Button>
            }
          >
            {list.length === 0 ? (
              <p className="px-4 py-3 text-[12.5px] text-ink-soft">Sin contenido: la tienda oculta esta sección.</p>
            ) : (
              <ul className="divide-y divide-line">
                {list.map((b, i) => (
                  <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2">
                    <span className="min-w-0 flex-1">
                      {b.eyebrow && <span className="block text-[11px] tracking-[0.08em] text-ink-faint uppercase">{b.eyebrow}</span>}
                      <button type="button" className="cursor-pointer text-left text-[13.5px] font-medium text-ink hover:underline" onClick={() => setEditing({ block: b, key: b.key })}>
                        {b.title}
                      </button>
                      {b.ctaLabel && (
                        <span className="block truncate text-[12px] text-ink-soft">
                          Botón: {b.ctaLabel} → <code className="text-[11.5px]">{b.ctaHref}</code>
                        </span>
                      )}
                    </span>
                    {live?.id === b.id ? <Badge tone="success" dot>Visible en la tienda</Badge> : b.active ? <Badge>En espera</Badge> : <Badge>Inactivo</Badge>}
                    <span data-row-ignore className="inline-flex">
                      <Switch checked={b.active} onCheckedChange={(active) => void saveBlock({ ...b, active })} label={<span className="sr-only">{b.active ? `Desactivar ${b.title}` : `Activar ${b.title}`}</span>} />
                    </span>
                    <span className="flex items-center">
                      <ReorderButtons index={i} count={list.length} label={b.title} onMove={(from, to) => reorderWithin(slot.key, from, to)} />
                      <IconButton size="sm" label={`Editar ${b.title}`} onClick={() => setEditing({ block: b, key: b.key })}>
                        <Pencil />
                      </IconButton>
                      <IconButton
                        size="sm"
                        label={`Duplicar ${b.title}`}
                        onClick={async () => {
                          const { id: _id, ...rest } = b;
                          void _id;
                          const res = await saveBlock({ ...rest, title: `${b.title} (copia)`, active: false });
                          if (res.ok) toast({ title: "Versión duplicada", description: "Quedó inactiva para que la revises." });
                        }}
                      >
                        <Copy />
                      </IconButton>
                      <ConfirmDelete
                        itemName={`el bloque «${b.title}»`}
                        onConfirm={() => {
                          deleteBlock(b.id);
                          toast({ title: "Bloque eliminado" });
                        }}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        );
      })}
      {editing && <BlockDialog db={db} block={editing.block} slotKey={editing.key} onClose={() => setEditing(null)} />}
    </div>
  );
}

function BlockDialog({ db, block, slotKey, onClose }: { db: Db; block?: ContentBlock; slotKey: string; onClose: () => void }) {
  const slot = HOME_SLOTS.find((s) => s.key === slotKey);
  const [v, setV] = useState<Omit<ContentBlock, "id"> & { id?: string }>(() =>
    block ? structuredClone(block) : { key: slotKey, type: slotKey === "home.hero" ? "hero" : slotKey.includes("banner") || slotKey === "home.b2b" ? "banner" : "section", title: "", active: false, order: db.content.blocks.length },
  );
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof ContentBlock>(k: K, value: ContentBlock[K]) => setV((s) => ({ ...s, [k]: value }));
  const opt = (s: string) => s.trim() || undefined;

  const submit = async () => {
    setSaving(true);
    const res = await saveBlock({ ...v, eyebrow: opt(v.eyebrow ?? ""), body: opt(v.body ?? ""), ctaLabel: opt(v.ctaLabel ?? ""), ctaHref: opt(v.ctaHref ?? ""), cta2Label: opt(v.cta2Label ?? ""), cta2Href: opt(v.cta2Href ?? "") });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    toast({ title: block ? "Bloque actualizado" : "Versión creada", description: res.value.active ? "Ya se refleja en la tienda." : "Está inactiva." });
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={block ? `Editar: ${slot?.label ?? block.key}` : `Nueva versión: ${slot?.label ?? slotKey}`}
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
        <Field label="Antetítulo" optional>
          {(a) => <Input {...a} className="h-9 text-sm" value={v.eyebrow ?? ""} onChange={(e) => set("eyebrow", e.target.value)} />}
        </Field>
        <Field label="Título">
          {(a) => <Input {...a} className="h-9 text-sm" value={v.title} onChange={(e) => set("title", e.target.value)} />}
        </Field>
        <div className="sm:col-span-2">
          <Field label="Texto" optional>
            {(a) => <Textarea {...a} rows={3} className="text-sm" value={v.body ?? ""} onChange={(e) => set("body", e.target.value)} />}
          </Field>
        </div>
        <Field label="Botón principal: texto" optional>
          {(a) => <Input {...a} className="h-9 text-sm" value={v.ctaLabel ?? ""} onChange={(e) => set("ctaLabel", e.target.value)} />}
        </Field>
        <Field label="Botón principal: enlace" optional help="Ruta interna, p. ej. /a-medida">
          {(a) => <Input {...a} className="h-9 font-mono text-[13px]" value={v.ctaHref ?? ""} placeholder="/" onChange={(e) => set("ctaHref", e.target.value)} />}
        </Field>
        <Field label="Botón secundario: texto" optional>
          {(a) => <Input {...a} className="h-9 text-sm" value={v.cta2Label ?? ""} onChange={(e) => set("cta2Label", e.target.value)} />}
        </Field>
        <Field label="Botón secundario: enlace" optional>
          {(a) => <Input {...a} className="h-9 font-mono text-[13px]" value={v.cta2Href ?? ""} placeholder="/" onChange={(e) => set("cta2Href", e.target.value)} />}
        </Field>
        {slotKey === "home.hero" && (
          <Field label="Ambiente ilustrado" optional>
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
        )}
        <div className="flex items-end pb-1">
          <Switch checked={v.active} onCheckedChange={(active) => set("active", active)} label="Activo" />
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
