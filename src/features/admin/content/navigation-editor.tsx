"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import type { Db, NavItem, NavItemKind } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/choice";
import { toast } from "@/components/ui/toast";
import { ListEditor, Panel, ReorderButtons, adminInputClass, moveItem } from "@/features/admin/ui";
import { uid } from "@/lib/ids";
import { cn } from "@/lib/cn";
import { isInternalHref, setAnnouncements, setNavigation } from "@/services/admin/content";

const KIND_LABEL: Record<NavItemKind, string> = { category: "Categoría (con submenú)", configurators: "Configuradores a medida", inspiration: "Inspiración", link: "Enlace simple" };

/** Pestaña "Anuncios": textos rotativos de la barra superior de la tienda. */
export function AnnouncementsEditor({ db }: { db: Db }) {
  const saved = db.settings.announcements;
  const [list, setList] = useState<string[]>(saved);
  const dirty = JSON.stringify(list) !== JSON.stringify(saved);
  return (
    <Panel
      title="Barra de anuncios"
      description="Mensajes breves que rotan en la franja superior de la tienda. Evita prometer condiciones que no estén configuradas (envíos, plazos, descuentos)."
      actions={
        <>
          <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => setList(saved)}>
            Descartar
          </Button>
          <Button
            size="sm"
            disabled={!dirty}
            onClick={() => {
              setAnnouncements(list);
              toast({ title: "Anuncios guardados", description: list.length ? `${list.filter((x) => x.trim()).length} mensajes.` : "La barra de anuncios queda oculta." });
            }}
          >
            Guardar
          </Button>
        </>
      }
      className="max-w-3xl"
    >
      <ListEditor label="Anuncio" value={list} onChange={setList} placeholder="Ej.: Despacho a todo Chile" addLabel="Agregar anuncio" />
    </Panel>
  );
}

/** Pestaña "Navegación": menú principal de la tienda (orden, visibilidad, etiquetas). */
export function NavigationEditor({ db }: { db: Db }) {
  const saved = [...db.content.navigation].sort((a, b) => a.order - b.order);
  const [items, setItems] = useState<NavItem[]>(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(items) !== JSON.stringify(saved);
  const patch = (id: string, p: Partial<NavItem>) => setItems((list) => list.map((i) => (i.id === id ? { ...i, ...p } : i)));
  const categories = db.categories.filter((c) => !c.parentId);

  const save = () => {
    const e: Record<string, string> = {};
    for (const i of items) {
      if (!i.label.trim()) e[i.id] = "Escribe una etiqueta.";
      else if (i.kind === "category" && !i.categoryId) e[i.id] = "Elige una categoría.";
      else if ((i.kind === "link" || i.kind === "configurators" || i.kind === "inspiration") && i.href && !isInternalHref(i.href)) e[i.id] = "El enlace debe ser una ruta interna que empiece con «/».";
      else if (i.kind === "link" && !i.href) e[i.id] = "Escribe el enlace.";
    }
    setErrors(e);
    if (Object.keys(e).length) return toast.error("Revisa el menú", "Hay elementos incompletos.");
    const res = setNavigation(items);
    if (!res.ok) return toast.error("No se pudo guardar", res.error);
    toast({ title: "Menú guardado", description: "Ya se refleja en la cabecera y el pie de la tienda." });
  };

  return (
    <Panel
      title="Menú principal"
      description="Orden y visibilidad de los elementos del menú. Las categorías muestran sus subcategorías activas automáticamente."
      flush
      actions={
        <>
          <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => {
              setItems(saved);
              setErrors({});
            }}>
            Descartar
          </Button>
          <Button size="sm" disabled={!dirty} onClick={save}>
            Guardar menú
          </Button>
        </>
      }
    >
      <ol className="divide-y divide-line">
        {items.map((item, i) => (
          <li key={item.id} className={cn("grid gap-2 px-4 py-2.5 sm:grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] sm:items-start", !item.visible && "bg-linen/40")}>
            <span className="hidden pt-2 text-right text-[12px] text-ink-faint tabular-nums sm:block">{i + 1}</span>
            <div>
              <label className="sr-only" htmlFor={`nav-label-${item.id}`}>
                Etiqueta
              </label>
              <input id={`nav-label-${item.id}`} className={adminInputClass} value={item.label} placeholder="Etiqueta" aria-invalid={!!errors[item.id] || undefined} onChange={(e) => patch(item.id, { label: e.target.value })} />
              {errors[item.id] && (
                <p role="alert" className="mt-1 text-[12px] text-danger">
                  {errors[item.id]}
                </p>
              )}
            </div>
            <div>
              <label className="sr-only" htmlFor={`nav-kind-${item.id}`}>
                Tipo
              </label>
              <select id={`nav-kind-${item.id}`} className={adminInputClass} value={item.kind} onChange={(e) => patch(item.id, { kind: e.target.value as NavItemKind })}>
                {(Object.keys(KIND_LABEL) as NavItemKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              {item.kind === "category" ? (
                <>
                  <label className="sr-only" htmlFor={`nav-cat-${item.id}`}>
                    Categoría
                  </label>
                  <select id={`nav-cat-${item.id}`} className={adminInputClass} value={item.categoryId ?? ""} onChange={(e) => patch(item.id, { categoryId: e.target.value || undefined })}>
                    <option value="">Elegir categoría…</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.active ? "" : " (inactiva)"}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <>
                  <label className="sr-only" htmlFor={`nav-href-${item.id}`}>
                    Enlace
                  </label>
                  <input id={`nav-href-${item.id}`} className={cn(adminInputClass, "font-mono text-[12.5px]")} value={item.href ?? ""} placeholder="/ruta" onChange={(e) => patch(item.id, { href: e.target.value || undefined })} />
                </>
              )}
            </div>
            <span className="flex items-center gap-1">
              <Checkbox label="Visible" checked={item.visible} onCheckedChange={(visible) => patch(item.id, { visible })} className="mr-2" />
              <ReorderButtons index={i} count={items.length} label={item.label || "elemento"} onMove={(from, to) => setItems((l) => moveItem(l, from, to))} />
              <IconButton size="sm" label={`Quitar ${item.label || "elemento"}`} onClick={() => setItems((l) => l.filter((x) => x.id !== item.id))} className="text-ink-soft hover:text-danger">
                <X />
              </IconButton>
            </span>
          </li>
        ))}
      </ol>
      <div className="border-t border-line px-4 py-2.5">
        <Button size="sm" variant="secondary" onClick={() => setItems((l) => [...l, { id: uid("nav"), label: "", kind: "link", href: "/", order: l.length, visible: true }])}>
          <Plus /> Agregar elemento
        </Button>
      </div>
    </Panel>
  );
}
