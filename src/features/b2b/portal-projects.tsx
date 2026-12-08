"use client";

import Link from "next/link";
import { FileText, FolderKanban, Paperclip, Plus } from "lucide-react";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Field, Input, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-store";
import { formatDate, plural } from "@/lib/format";
import { PROJECT_STATUS, companyProjects, createProject, projectItemLabel } from "@/services/b2b";
import { AccountPageHeader } from "@/features/account/ui";
import { QuoteStatusBadge } from "@/features/quotes-client/quote-status-badge";
import { AccessNotice, useCompanyAccount } from "./portal-shell";

const ITEM_KIND: Record<string, string> = { product: "Producto", fabric: "Tela", service: "Servicio", configuration: "Configuración", measurement: "Medidas" };

const formatSize = (bytes: number) => (bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`);

export function PortalProjects() {
  const { company, customer } = useCompanyAccount();
  const data = useQuery(
    (db) =>
      company
        ? companyProjects(db, company.id).map((p) => ({
            p,
            rooms: p.rooms.map((r) => ({ ...r, items: r.items.map((i) => ({ ...i, label: projectItemLabel(db, i) })) })),
            quotes: p.quoteIds.map((id) => db.quotes.find((q) => q.id === id)).filter((q) => !!q),
            owner: db.customers.find((c) => c.id === p.customerId)?.name,
          }))
        : [],
    [company?.id],
  );
  const [creating, setCreating] = useState(false);
  if (!company || !customer) return null;
  return (
    <div>
      <AccountPageHeader
        title="Proyectos"
        description="Organiza cada proyecto por espacios y cantidades. Desde aquí puedes pedir una cotización vinculada al proyecto."
        actions={
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus aria-hidden /> Nuevo proyecto
          </Button>
        }
      />
      {data.length === 0 ? (
        <EmptyState icon={<FolderKanban />} title="Sin proyectos" description="Crea un proyecto para ordenar espacios, cantidades y cotizaciones." action={<Button onClick={() => setCreating(true)}>Crear proyecto</Button>} />
      ) : (
        <div className="space-y-12">
          {data.map(({ p, rooms, quotes, owner }) => (
            <article key={p.id} id={p.id} className="scroll-mt-40" aria-labelledby={`${p.id}-t`}>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                <div>
                  <h2 id={`${p.id}-t`} className="flex flex-wrap items-center gap-2 font-serif text-xl text-ink">
                    {p.name} <Badge tone={PROJECT_STATUS[p.status].tone}>{PROJECT_STATUS[p.status].label}</Badge>
                  </h2>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    Creado el {formatDate(p.createdAt)}
                    {owner && ` por ${owner}`} · actualizado el {formatDate(p.updatedAt)}
                  </p>
                  {p.notes && <p className="mt-2 max-w-2xl text-sm text-ink">{p.notes}</p>}
                </div>
                <Link href={`/empresas/cotizar?proyecto=${p.id}`} className={buttonClass("secondary", "sm")}>
                  Cotizar para este proyecto
                </Link>
              </div>

              <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
                <div className="space-y-6">
                  {rooms.length === 0 && <p className="text-sm text-ink-soft">Este proyecto aún no tiene ítems por espacio.</p>}
                  {rooms.map((r) => (
                    <section key={r.id} aria-label={r.name}>
                      <h3 className="text-sm font-medium text-ink">{r.name}</h3>
                      {r.items.length === 0 ? (
                        <p className="mt-1 text-[13px] text-ink-soft">Sin ítems todavía.</p>
                      ) : (
                        <table className="mt-2 w-full text-sm">
                          <caption className="sr-only">Ítems de {r.name}</caption>
                          <thead>
                            <tr className="border-b border-line text-left text-[12px] text-ink-soft">
                              <th scope="col" className="py-1.5 font-normal">
                                Ítem
                              </th>
                              <th scope="col" className="py-1.5 font-normal max-sm:hidden">
                                Tipo
                              </th>
                              <th scope="col" className="py-1.5 text-right font-normal">
                                Cantidad
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {r.items.map((i) => (
                              <tr key={i.id} className="border-b border-line/70 align-top">
                                <td className="py-2 pr-3 text-ink">
                                  {i.label}
                                  {i.notes && <span className="block text-[12.5px] text-ink-soft">{i.notes}</span>}
                                </td>
                                <td className="py-2 pr-3 text-ink-soft max-sm:hidden">{ITEM_KIND[i.kind]}</td>
                                <td className="py-2 text-right tabular-nums">{i.quantity}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </section>
                  ))}
                </div>
                <aside className="space-y-6 text-sm">
                  <div>
                    <h3 className="eyebrow mb-2">Cotizaciones</h3>
                    {quotes.length === 0 ? (
                      <p className="text-[13px] text-ink-soft">Sin cotizaciones vinculadas.</p>
                    ) : (
                      <ul className="space-y-2">
                        {quotes.map((q) => (
                          <li key={q.id} className="flex flex-wrap items-center gap-2">
                            <FileText className="size-3.5 text-ink-soft" aria-hidden />
                            <Link href={`/mi-cuenta/cotizaciones/${q.id}`} className="text-olive-deep underline underline-offset-4">
                              {q.number}
                            </Link>
                            <QuoteStatusBadge quote={q} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <h3 className="eyebrow mb-2">Archivos</h3>
                    {p.files.length === 0 ? (
                      <p className="text-[13px] text-ink-soft">Sin archivos.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {p.files.map((f) => (
                          <li key={f.id} className="flex items-start gap-2 text-[13px]">
                            <Paperclip className="mt-0.5 size-3.5 shrink-0 text-ink-soft" aria-hidden />
                            <span>
                              <span className="text-ink">{f.name}</span>
                              <span className="block text-ink-faint">
                                {formatSize(f.size)} · {formatDate(f.addedAt)}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-2 text-[12px] text-ink-faint">Archivos de referencia (demo): no se descargan.</p>
                  </div>
                </aside>
              </div>
            </article>
          ))}
        </div>
      )}
      <AccessNotice className="mt-10" />
      <ProjectDialog
        open={creating}
        onOpenChange={setCreating}
        onCreate={(v) => {
          const p = createProject({ ...v, companyId: company.id, customerId: customer.id });
          toast({ title: "Proyecto creado", description: `${p.name} · ${plural(p.rooms.length, "espacio")}` });
          setCreating(false);
        }}
      />
    </div>
  );
}

function ProjectDialog({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (o: boolean) => void; onCreate: (v: { name: string; notes: string; rooms: string[] }) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Nuevo proyecto" description="Podrás pedir una cotización vinculada al proyecto." size="sm">
      {open && <ProjectForm onCancel={() => onOpenChange(false)} onCreate={onCreate} />}
    </Dialog>
  );
}

function ProjectForm({ onCancel, onCreate }: { onCancel: () => void; onCreate: (v: { name: string; notes: string; rooms: string[] }) => void }) {
  const [name, setName] = useState("");
  const [rooms, setRooms] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length < 3) return setError("Ingresa un nombre de al menos 3 caracteres.");
        onCreate({ name, notes, rooms: rooms.split(/\n|,/) });
      }}
    >
      <Field label="Nombre del proyecto" error={error ?? undefined}>
        {(a) => <Input {...a} autoFocus maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Hotel · etapa 2" />}
      </Field>
      <Field label="Espacios" optional help="Uno por línea o separados por comas.">
        {(a) => <Textarea {...a} rows={3} value={rooms} onChange={(e) => setRooms(e.target.value)} placeholder={"Habitaciones\nLobby\nComedor"} />}
      </Field>
      <Field label="Notas" optional>
        {(a) => <Textarea {...a} rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />}
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">Crear proyecto</Button>
      </div>
    </form>
  );
}
