"use client";

import Link from "next/link";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { useId, useMemo, useState } from "react";
import type { Db, FaqEntry } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { ConfirmDelete, Panel, ReorderButtons, SearchField, moveItem } from "@/features/admin/ui";
import { normalize } from "@/lib/text";
import { deleteFaq, saveFaq, setFaqs } from "@/services/admin/content";

/** Pestaña "Preguntas frecuentes": CRUD agrupado por tema, con orden. */
export function FaqEditor({ db }: { db: Db }) {
  const faqs = [...db.content.faqs].sort((a, b) => a.order - b.order);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ faq?: FaqEntry; topic?: string } | null>(null);
  const topics = useMemo(() => [...new Set(faqs.map((f) => f.topic))], [faqs]);
  const shown = q ? faqs.filter((f) => normalize(`${f.question} ${f.answer} ${f.topic}`).includes(normalize(q))) : faqs;

  const move = (topic: string, from: number, to: number) => {
    const inTopic = faqs.filter((f) => f.topic === topic);
    const moved = moveItem(inTopic, from, to);
    let k = 0;
    setFaqs(faqs.map((f) => (f.topic === topic ? moved[k++]! : f)));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField value={q} onChange={setQ} placeholder="Buscar en preguntas y respuestas" label="Buscar preguntas" className="w-full max-w-sm" />
        <Link href="/ayuda" className="inline-flex items-center gap-1 text-[12.5px] text-olive-deep underline-offset-4 hover:underline">
          Ver centro de ayuda <ExternalLink className="size-3" aria-hidden />
        </Link>
        <Button size="sm" className="ml-auto" onClick={() => setEditing({})}>
          <Plus /> Nueva pregunta
        </Button>
      </div>
      {topics.map((topic) => {
        const all = faqs.filter((f) => f.topic === topic);
        const list = shown.filter((f) => f.topic === topic);
        if (list.length === 0) return null;
        return (
          <Panel
            key={topic}
            title={`${topic} (${all.length})`}
            flush
            actions={
              <Button size="sm" variant="ghost" onClick={() => setEditing({ topic })}>
                + Pregunta
              </Button>
            }
          >
            <ul className="divide-y divide-line">
              {list.map((f) => {
                const i = all.indexOf(f);
                return (
                  <li key={f.id} className="flex items-start gap-3 px-4 py-2">
                    <div className="min-w-0 flex-1">
                      <button type="button" className="cursor-pointer text-left text-[13.5px] font-medium text-ink hover:underline" onClick={() => setEditing({ faq: f })}>
                        {f.question}
                      </button>
                      <p className="line-clamp-2 text-[12.5px] text-ink-soft">{f.answer}</p>
                    </div>
                    <span className="flex shrink-0 items-center">
                      {!q && <ReorderButtons index={i} count={all.length} label={f.question} onMove={(from, to) => move(topic, from, to)} />}
                      <IconButton size="sm" label={`Editar: ${f.question}`} onClick={() => setEditing({ faq: f })}>
                        <Pencil />
                      </IconButton>
                      <ConfirmDelete
                        itemName="esta pregunta"
                        onConfirm={() => {
                          deleteFaq(f.id);
                          toast({ title: "Pregunta eliminada" });
                        }}
                      />
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        );
      })}
      {shown.length === 0 && <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-[13px] text-ink-soft">{q ? "Ninguna pregunta coincide con la búsqueda." : "Aún no hay preguntas frecuentes."}</p>}
      {editing && <FaqDialog faq={editing.faq} topic={editing.topic} topics={topics} onClose={() => setEditing(null)} />}
    </div>
  );
}

function FaqDialog({ faq, topic, topics, onClose }: { faq?: FaqEntry; topic?: string; topics: string[]; onClose: () => void }) {
  const [v, setV] = useState({ topic: faq?.topic ?? topic ?? "", question: faq?.question ?? "", answer: faq?.answer ?? "" });
  const [error, setError] = useState<string>();
  const listId = useId();
  const submit = () => {
    const res = saveFaq({ id: faq?.id, topic: v.topic.trim(), question: v.question.trim(), answer: v.answer.trim() });
    if (!res.ok) return setError(res.error);
    toast({ title: faq ? "Pregunta actualizada" : "Pregunta agregada" });
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={faq ? "Editar pregunta" : "Nueva pregunta frecuente"}
      size="lg"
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
      <div className="space-y-3">
        <Field label="Tema" help="Elige uno existente o escribe uno nuevo.">
          {(a) => (
            <>
              <Input {...a} list={listId} className="h-9 text-sm" value={v.topic} onChange={(e) => setV((s) => ({ ...s, topic: e.target.value }))} />
              <datalist id={listId}>
                {topics.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label="Pregunta">
          {(a) => <Input {...a} className="h-9 text-sm" value={v.question} onChange={(e) => setV((s) => ({ ...s, question: e.target.value }))} />}
        </Field>
        <Field label="Respuesta">
          {(a) => <Textarea {...a} rows={5} className="text-sm" value={v.answer} onChange={(e) => setV((s) => ({ ...s, answer: e.target.value }))} />}
        </Field>
        {error && (
          <p role="alert" className="text-[12.5px] text-danger">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
