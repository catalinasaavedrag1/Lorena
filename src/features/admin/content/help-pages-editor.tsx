"use client";

import Link from "next/link";
import { ExternalLink, Plus, X } from "lucide-react";
import { useState } from "react";
import type { Db, HelpPage } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { MiniField, Panel, ReorderButtons, adminInputClass, moveItem } from "@/features/admin/ui";
import { cn } from "@/lib/cn";
import { saveHelpPage } from "@/services/admin/content";

/** Pestaña "Páginas de ayuda": textos de /ayuda/[slug] (despacho, cambios, cuidados…). */
export function HelpPagesEditor({ db }: { db: Db }) {
  const pages = db.content.helpPages;
  const [activeId, setActiveId] = useState(pages[0]?.id ?? "");
  const page = pages.find((p) => p.id === activeId) ?? pages[0];
  if (!page) return <p className="text-[13px] text-ink-soft">No hay páginas de ayuda.</p>;
  return (
    <div className="grid gap-4 md:grid-cols-[13rem_minmax(0,1fr)]">
      <nav aria-label="Páginas de ayuda">
        <ul className="space-y-px">
          {pages.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-current={p.id === page.id ? "true" : undefined}
                onClick={() => setActiveId(p.id)}
                className={cn("w-full cursor-pointer rounded-sm px-2.5 py-1.5 text-left text-[13px] text-ink-soft hover:bg-linen hover:text-ink", p.id === page.id && "bg-linen font-medium text-ink")}
              >
                {p.title}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <HelpPageForm key={page.id} page={page} />
    </div>
  );
}

function HelpPageForm({ page }: { page: HelpPage }) {
  const [v, setV] = useState<HelpPage>(() => structuredClone(page));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const dirty = JSON.stringify(v) !== JSON.stringify(page);
  const setSection = (i: number, p: Partial<HelpPage["sections"][number]>) => setV((s) => ({ ...s, sections: s.sections.map((x, k) => (k === i ? { ...x, ...p } : x)) }));
  const save = async () => {
    setSaving(true);
    const res = await saveHelpPage({ ...v, title: v.title.trim(), summary: v.summary.trim() });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setError(undefined);
    toast({ title: "Página de ayuda guardada", description: v.title });
  };
  return (
    <Panel
      title={page.title}
      description={
        <Link href={`/ayuda/${page.slug}`} className="inline-flex items-center gap-1 text-olive-deep underline-offset-4 hover:underline">
          /ayuda/{page.slug} <ExternalLink className="size-3" aria-hidden />
        </Link>
      }
      actions={
        <>
          <Button variant="ghost" size="sm" disabled={!dirty || saving} onClick={() => setV(structuredClone(page))}>
            Descartar
          </Button>
          <Button size="sm" disabled={!dirty} loading={saving} onClick={save}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <MiniField label="Título" htmlFor="help-title">
            <input id="help-title" className={adminInputClass} value={v.title} onChange={(e) => setV((s) => ({ ...s, title: e.target.value }))} />
          </MiniField>
          <MiniField label="Resumen" htmlFor="help-summary">
            <input id="help-summary" className={adminInputClass} value={v.summary} onChange={(e) => setV((s) => ({ ...s, summary: e.target.value }))} />
          </MiniField>
        </div>
        <ol className="space-y-2">
          {v.sections.map((sec, i) => (
            <li key={i} className="flex items-start gap-1.5 rounded-sm border border-line bg-white p-2.5">
              <div className="min-w-0 flex-1 space-y-1.5">
                <input aria-label={`Título de la sección ${i + 1}`} className={cn(adminInputClass, "font-medium")} value={sec.title} placeholder="Título de la sección" onChange={(e) => setSection(i, { title: e.target.value })} />
                <textarea aria-label={`Texto de la sección ${i + 1}`} rows={3} className={cn(adminInputClass, "h-auto py-1.5 leading-snug")} value={sec.body} onChange={(e) => setSection(i, { body: e.target.value })} />
              </div>
              <ReorderButtons index={i} count={v.sections.length} label={`sección ${i + 1}`} onMove={(from, to) => setV((s) => ({ ...s, sections: moveItem(s.sections, from, to) }))} />
              <IconButton size="sm" label={`Quitar sección ${i + 1}`} onClick={() => setV((s) => ({ ...s, sections: s.sections.filter((_, k) => k !== i) }))}>
                <X />
              </IconButton>
            </li>
          ))}
        </ol>
        <Button size="sm" variant="secondary" onClick={() => setV((s) => ({ ...s, sections: [...s.sections, { title: "", body: "" }] }))}>
          <Plus /> Agregar sección
        </Button>
        {error && (
          <p role="alert" className="text-[12.5px] text-danger">
            {error}
          </p>
        )}
      </div>
    </Panel>
  );
}
