"use client";

import Link from "next/link";
import { ExternalLink, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { Article, ArticleBlock, ArticleKind, ConfiguratorId, Db } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { ColorField, ConfirmDelete, DataTable, ListEditor, MultiPicker, ReorderButtons, adminInputClass, isHex, moveItem, type DataColumn } from "@/features/admin/ui";
import { articleHref } from "@/features/content/lib";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { uid } from "@/lib/ids";
import { slugify } from "@/lib/text";
import { deleteArticle, saveArticle, setArticleActive } from "@/services/admin/content";

const KIND_LABEL: Record<ArticleKind, string> = { articulo: "Artículo", guia: "Guía", paleta: "Paleta" };

/** Pestaña "Artículos y guías". */
export function ArticlesEditor({ db }: { db: Db }) {
  const [editing, setEditing] = useState<Article | null>(null);
  const columns = useMemo<DataColumn<Article>[]>(
    () => [
      {
        id: "title",
        header: "Título",
        primary: true,
        sortValue: (a) => a.title,
        cell: (a) => (
          <span>
            <span className="block">{a.title}</span>
            <span className="block truncate text-[11.5px] font-normal text-ink-faint">{a.excerpt}</span>
          </span>
        ),
      },
      { id: "kind", header: "Tipo", sortValue: (a) => a.kind, cell: (a) => <Badge tone={a.kind === "guia" ? "olive" : "neutral"}>{KIND_LABEL[a.kind]}</Badge> },
      { id: "date", header: "Publicado", hideOnMobile: true, sortValue: (a) => a.publishedAt, cell: (a) => formatDate(a.publishedAt) },
      { id: "min", header: "Lectura", align: "right", hideOnMobile: true, sortValue: (a) => a.readingMinutes, cell: (a) => `${a.readingMinutes} min` },
      {
        id: "active",
        header: "Publicado",
        sortValue: (a) => a.active,
        cell: (a) => (
          <span data-row-ignore className="inline-flex">
            <Switch checked={a.active} onCheckedChange={(on) => setArticleActive(a.id, on)} label={<span className="sr-only">{a.active ? `Ocultar ${a.title}` : `Publicar ${a.title}`}</span>} />
          </span>
        ),
      },
      {
        id: "view",
        header: "Ver",
        hideHeader: true,
        cell: (a) =>
          a.active ? (
            <Link href={articleHref(a)} className="inline-flex size-8 items-center justify-center rounded-sm hover:bg-linen" aria-label={`Ver ${a.title} en la tienda`}>
              <ExternalLink className="size-4" aria-hidden />
            </Link>
          ) : null,
      },
    ],
    [],
  );
  return (
    <>
      <DataTable
        label="Artículos y guías"
        rows={db.content.articles}
        columns={columns}
        getRowId={(a) => a.id}
        search={{ placeholder: "Buscar por título o etiqueta", text: (a) => `${a.title} ${a.tags.join(" ")} ${a.excerpt}` }}
        filters={[
          { id: "kind", label: "Tipo", kind: "chips", options: (Object.keys(KIND_LABEL) as ArticleKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] })), predicate: (a, v) => a.kind === v },
          { id: "estado", label: "Estado", kind: "chips", options: [{ value: "on", label: "Publicados" }, { value: "off", label: "Ocultos" }], predicate: (a, v) => (v === "on" ? a.active : !a.active) },
        ]}
        initialSort={{ id: "date", dir: "desc" }}
        pageSize={15}
        toolbar={
          <Button
            size="sm"
            onClick={() =>
              setEditing({
                id: uid("art"),
                slug: "",
                title: "",
                kind: "articulo",
                excerpt: "",
                body: [{ type: "p", text: "" }],
                readingMinutes: 1,
                publishedAt: new Date().toISOString(),
                cover: { render: "folded-stack", hex: "#D4C1A9" },
                tags: [],
                relatedProductIds: [],
                relatedFabricIds: [],
                active: false,
              })
            }
          >
            <Plus /> Nuevo artículo
          </Button>
        }
        onRowOpen={(a) => setEditing(a)}
      />
      {editing && <ArticleDialog db={db} article={editing} isNew={!db.content.articles.some((a) => a.id === editing.id)} onClose={() => setEditing(null)} />}
    </>
  );
}

const EDITABLE_BLOCKS = { p: "Párrafo", h: "Subtítulo", list: "Lista", tip: "Consejo" } as const;

function ArticleDialog({ db, article, isNew, onClose }: { db: Db; article: Article; isNew: boolean; onClose: () => void }) {
  const [v, setV] = useState<Article>(() => structuredClone(article));
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Article>(k: K, value: Article[K]) => setV((s) => ({ ...s, [k]: value }));
  const setBlock = (i: number, b: ArticleBlock) => set("body", v.body.map((x, k) => (k === i ? b : x)));
  const productOptions = useMemo(() => db.products.map((p) => ({ value: p.id, label: p.name, hint: p.active ? undefined : "oculto" })), [db.products]);
  const fabricOptions = useMemo(() => db.fabrics.map((f) => ({ value: f.id, label: f.name, hint: f.code })), [db.fabrics]);

  const submit = async () => {
    if (!isHex(v.cover.hex)) return setError("El color de portada debe tener formato #RRGGBB.");
    setSaving(true);
    const body = v.body.filter((b) => (b.type === "list" ? b.items.some((x) => x.trim()) : "text" in b ? b.text.trim() : true));
    const res = await saveArticle({ ...v, title: v.title.trim(), excerpt: v.excerpt.trim(), body });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    toast({ title: isNew ? "Artículo creado" : "Artículo guardado", description: res.value.active ? "Publicado en la tienda." : "Queda oculto hasta que lo publiques." });
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={isNew ? "Nuevo artículo o guía" : `Editar «${article.title}»`}
      size="xl"
      footer={
        <>
          {!isNew && (
            <span className="mr-auto">
              <ConfirmDelete
                variant="link"
                label="Eliminar"
                itemName={`«${article.title}»`}
                onConfirm={() => {
                  deleteArticle(article.id);
                  toast({ title: "Artículo eliminado" });
                  onClose();
                }}
              />
            </span>
          )}
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="sm" loading={saving} onClick={submit}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-6">
        <div className="sm:col-span-4">
          <Field label="Título">
            {(a) => (
              <Input
                {...a}
                className="h-9 text-sm"
                value={v.title}
                onChange={(e) => {
                  set("title", e.target.value);
                  if (isNew) set("slug", slugify(e.target.value));
                }}
              />
            )}
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Tipo">
            {(a) => (
              <Select {...a} className="h-9 text-sm" value={v.kind} onChange={(e) => set("kind", e.target.value as ArticleKind)}>
                {(Object.keys(KIND_LABEL) as ArticleKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="sm:col-span-3">
          <Field label="Slug" help={articleHref(v)}>
            {(a) => <Input {...a} className="h-9 font-mono text-[13px]" value={v.slug} onChange={(e) => set("slug", e.target.value)} />}
          </Field>
        </div>
        <div className="sm:col-span-3">
          <Field label="Configurador relacionado" optional>
            {(a) => (
              <Select {...a} className="h-9 text-sm" value={v.configuratorId ?? ""} onChange={(e) => set("configuratorId", (e.target.value || undefined) as ConfiguratorId | undefined)}>
                <option value="">Ninguno</option>
                {db.configurators.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="sm:col-span-6">
          <Field label="Extracto">
            {(a) => <Textarea {...a} rows={2} className="text-sm" value={v.excerpt} onChange={(e) => set("excerpt", e.target.value)} />}
          </Field>
        </div>

        <fieldset className="sm:col-span-6">
          <legend className="mb-1.5 text-[13px] font-medium text-ink">Cuerpo</legend>
          <ol className="space-y-2">
            {v.body.map((b, i) => (
              <li key={i} className="flex items-start gap-1.5 rounded-sm border border-line bg-white p-2">
                <div className="min-w-0 flex-1">
                  {b.type === "p" || b.type === "h" || b.type === "tip" || b.type === "list" ? (
                    <>
                      <select
                        aria-label={`Tipo del bloque ${i + 1}`}
                        className={cn(adminInputClass, "mb-1.5 h-8 w-36 text-[12.5px]")}
                        value={b.type}
                        onChange={(e) => {
                          const t = e.target.value as keyof typeof EDITABLE_BLOCKS;
                          const text = b.type === "list" ? b.items.join("\n") : b.text;
                          setBlock(i, t === "list" ? { type: "list", items: text.split("\n").filter(Boolean) } : { type: t, text });
                        }}
                      >
                        {Object.entries(EDITABLE_BLOCKS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {b.type === "list" ? (
                        <ListEditor label={`Elementos del bloque ${i + 1}`} value={b.items} onChange={(items) => setBlock(i, { type: "list", items })} />
                      ) : (
                        <textarea aria-label={`Texto del bloque ${i + 1}`} rows={b.type === "h" ? 1 : 3} className={cn(adminInputClass, "h-auto py-1.5 leading-snug", b.type === "h" && "font-semibold")} value={b.text} onChange={(e) => setBlock(i, { ...b, text: e.target.value })} />
                      )}
                    </>
                  ) : (
                    <p className="py-1 text-[12.5px] text-ink-soft">
                      {b.type === "palette" ? `Paleta de ${b.colors.length} colores` : `Diagrama: ${b.caption}`} <span className="text-ink-faint">(bloque ilustrado, se conserva tal cual)</span>
                    </p>
                  )}
                </div>
                <ReorderButtons index={i} count={v.body.length} label={`bloque ${i + 1}`} onMove={(from, to) => set("body", moveItem(v.body, from, to))} />
                <IconButton size="sm" label={`Quitar bloque ${i + 1}`} onClick={() => set("body", v.body.filter((_, k) => k !== i))}>
                  <X />
                </IconButton>
              </li>
            ))}
          </ol>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Object.entries(EDITABLE_BLOCKS).map(([k, label]) => (
              <Button key={k} size="sm" variant="secondary" onClick={() => set("body", [...v.body, k === "list" ? { type: "list", items: [] } : { type: k as "p" | "h" | "tip", text: "" }])}>
                <Plus /> {label}
              </Button>
            ))}
          </div>
        </fieldset>

        <div className="sm:col-span-3">
          <p className="mb-1.5 text-[13px] font-medium text-ink">Etiquetas</p>
          <ListEditor label="Etiqueta" value={v.tags} onChange={(tags) => set("tags", tags)} placeholder="Ej.: lino" />
        </div>
        <div className="space-y-3 sm:col-span-3">
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink">Color de portada</p>
            <ColorField label="Color de portada" value={v.cover.hex} onChange={(hex) => set("cover", { ...v.cover, hex })} />
          </div>
          <Switch checked={v.active} onCheckedChange={(on) => set("active", on)} label="Publicado en la tienda" />
        </div>
        <div className="sm:col-span-3">
          <p className="mb-1.5 text-[13px] font-medium text-ink">Productos relacionados</p>
          <MultiPicker label="Productos relacionados" options={productOptions} value={v.relatedProductIds} onChange={(ids) => set("relatedProductIds", ids)} max={8} />
        </div>
        <div className="sm:col-span-3">
          <p className="mb-1.5 text-[13px] font-medium text-ink">Telas relacionadas</p>
          <MultiPicker label="Telas relacionadas" options={fabricOptions} value={v.relatedFabricIds} onChange={(ids) => set("relatedFabricIds", ids)} max={8} />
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
