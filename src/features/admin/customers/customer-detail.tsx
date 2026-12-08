"use client";

import Link from "next/link";
import { CalendarPlus, FileSearch, MessageSquarePlus, Pencil, X } from "lucide-react";
import { use, useState } from "react";
import type { Customer } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Badge, EmptyState, Notice } from "@/components/ui/feedback";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { APPOINTMENT_KIND, APPOINTMENT_STATUS, ORDER_STATUS, QUOTE_KIND_LABELS, QUOTE_STATUS, WORK_KIND_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, formatDateTime } from "@/lib/format";
import { MEASUREMENT_KIND_LABELS } from "@/services/account";
import { PROJECT_STATUS } from "@/services/b2b";
import { CHANNEL_LABELS, type CommunicationChannel, addCommunication, allCustomerTags, customerStats, setCustomerTags, updateCustomerContact, updateCustomerPreferences } from "@/services/admin/customers";
import { isFinished, stageLabel } from "@/services/production";
import { effectiveStatus } from "@/services/quotes";
import { measurementSummary } from "@/features/account/measurements";
import { AdminPage, KeyValueList, Panel, StatTile, StatusBadge } from "@/features/admin/ui";
import { AppointmentDialog } from "../agenda/appointment-form";
import { formatDay, useNowIso } from "../agenda/dates";
import { useActingStaff } from "../production/staff";
import { CONFIG_STATUS } from "./customer-utils";

export function CustomerDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <CustomerDetail id={id} />;
}

const link = "underline decoration-line-strong underline-offset-4 hover:decoration-ink";

export function CustomerDetail({ id }: { id: string }) {
  const db = useDb();
  const nowIso = useNowIso();
  const customer = db.customers.find((c) => c.id === id);
  const [scheduling, setScheduling] = useState(false);

  if (!customer) {
    return (
      <AdminPage title="Cliente no encontrado" breadcrumbs={[{ label: "Clientes", href: "/admin/clientes" }, { label: "No encontrado" }]}>
        <EmptyState
          icon={<FileSearch />}
          title="No encontramos este cliente"
          description="Puede haber sido eliminado al restablecer los datos de demostración."
          action={
            <Button asChild variant="secondary">
              <Link href="/admin/clientes">Volver a clientes</Link>
            </Button>
          }
        />
      </AdminPage>
    );
  }

  const company = db.companies.find((c) => c.id === customer.companyId);
  const stats = customerStats(db, customer.id);
  const orders = db.orders.filter((o) => o.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const quotes = db.quotes.filter((q) => q.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const appointments = db.appointments.filter((a) => a.customerId === customer.id).sort((a, b) => b.date.localeCompare(a.date));
  const measurements = db.measurements.filter((m) => m.customerId === customer.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const configurations = db.configurations.filter((c) => c.customerId === customer.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const projects = db.projects.filter((p) => p.customerId === customer.id);
  const workOrders = db.workOrders.filter((w) => w.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const activeWork = workOrders.filter((w) => !isFinished(db, w));
  const now = nowIso ? new Date(nowIso) : null;
  const today = nowIso?.slice(0, 10) ?? null;

  return (
    <AdminPage
      title={customer.name}
      breadcrumbs={[{ label: "Clientes", href: "/admin/clientes" }, { label: customer.name }]}
      meta={
        <>
          {customer.kind === "empresa" ? <Badge tone="info">Empresa</Badge> : <Badge>Persona</Badge>}
          {company && (
            <Link href={`/admin/empresas/${company.id}`} className={cn("text-[13px]", link)}>
              {company.name}
            </Link>
          )}
          <span className="text-[12.5px] text-ink-soft">Cliente desde {formatDate(customer.createdAt)}</span>
        </>
      }
      actions={
        <Button size="sm" variant="secondary" onClick={() => setScheduling(true)}>
          <CalendarPlus aria-hidden /> Agendar cita
        </Button>
      }
    >
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Pedidos" value={stats.orders} />
        <StatTile label="Pagado" value={formatCLP(stats.spent)} hint="Pagos simulados" />
        <StatTile label="Cotizaciones" value={stats.quotes} hint={`${stats.openQuotes} abiertas`} />
        <StatTile label="Trabajos en curso" value={activeWork.length} hint={`${workOrders.length} órdenes de trabajo`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <ContactPanel key={`${customer.id}-${customer.email}-${customer.phone}-${customer.name}`} customer={customer} />

          <Panel title={`Pedidos (${orders.length})`} flush>
            {orders.length ? (
              <ul className="divide-y divide-line">
                {orders.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                    <span>
                      <Link href={`/admin/pedidos/${o.id}`} className={cn("font-medium", link)}>
                        {o.number}
                      </Link>{" "}
                      <span className="text-ink-soft">· {formatDate(o.createdAt)} · {o.items.length} {o.items.length === 1 ? "ítem" : "ítems"}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <StatusBadge map={ORDER_STATUS} value={o.status} />
                      <span className="tabular-nums">{formatCLP(o.totals.total)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-ink-soft">Sin pedidos.</p>
            )}
          </Panel>

          <Panel title={`Cotizaciones (${quotes.length})`} flush>
            {quotes.length ? (
              <ul className="divide-y divide-line">
                {quotes.map((q) => (
                  <li key={q.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                    <span>
                      <Link href={`/admin/cotizaciones/${q.id}`} className={cn("font-medium", link)}>
                        {q.number}
                      </Link>{" "}
                      <span className="text-ink-soft">
                        · {QUOTE_KIND_LABELS[q.kind]} · {formatDate(q.createdAt)}
                      </span>
                    </span>
                    <StatusBadge map={QUOTE_STATUS} value={now ? effectiveStatus(q, now) : q.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-ink-soft">Sin cotizaciones.</p>
            )}
          </Panel>

          {workOrders.length > 0 && (
            <Panel title={`Órdenes de trabajo (${workOrders.length})`} flush>
              <ul className="divide-y divide-line">
                {workOrders.map((w) => (
                  <li key={w.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                    <span>
                      <Link href={`/admin/produccion/${w.id}`} className={cn("font-medium", link)}>
                        {w.number}
                      </Link>{" "}
                      <span className="text-ink-soft">
                        · {WORK_KIND_LABELS[w.kind]} · {w.title}
                      </span>
                    </span>
                    <span className="text-[12.5px] text-ink-soft">
                      {stageLabel(db, w)} · entrega {formatDay(w.dueDate)}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title={`Citas (${appointments.length})`} flush actions={<Button size="sm" variant="ghost" onClick={() => setScheduling(true)}>Agendar</Button>}>
            {appointments.length ? (
              <ul className="divide-y divide-line">
                {appointments.map((a) => {
                  const wo = a.workOrderId ? db.workOrders.find((w) => w.id === a.workOrderId) : undefined;
                  const q = a.quoteId ? db.quotes.find((x) => x.id === a.quoteId) : undefined;
                  return (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                      <span>
                        <span className="font-medium">{APPOINTMENT_KIND[a.kind].label}</span> <span className="text-ink-soft">· {formatDay(a.date)}, {a.slot}</span>
                        {(wo || q) && (
                          <span className="block text-[12.5px] text-ink-soft">
                            {wo && (
                              <Link className={link} href={`/admin/produccion/${wo.id}`}>
                                {wo.number}
                              </Link>
                            )}
                            {wo && q && " · "}
                            {q && (
                              <Link className={link} href={`/admin/cotizaciones/${q.id}`}>
                                {q.number}
                              </Link>
                            )}
                          </span>
                        )}
                      </span>
                      <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-ink-soft">Sin citas.</p>
            )}
          </Panel>

          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title={`Medidas guardadas (${measurements.length})`} flush>
              {measurements.length ? (
                <ul className="divide-y divide-line">
                  {measurements.map((m) => (
                    <li key={m.id} className="px-4 py-2.5 text-sm">
                      <span className="font-medium">{m.name}</span> <span className="text-ink-soft">· {m.room} · {MEASUREMENT_KIND_LABELS[m.kind]}</span>
                      <span className="block text-[12.5px] text-ink-soft">{measurementSummary(m.data)} · actualizada {formatDate(m.updatedAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-3 text-sm text-ink-soft">Sin medidas guardadas.</p>
              )}
            </Panel>
            <Panel title={`Configuraciones (${configurations.length})`} flush>
              {configurations.length ? (
                <ul className="divide-y divide-line">
                  {configurations.map((c) => (
                    <li key={c.id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
                      <span className="min-w-0">
                        <span className="font-medium">{c.name}</span>
                        <span className="block text-[12.5px] text-ink-soft">
                          {db.configurators.find((s) => s.id === c.configuratorId)?.name ?? c.configuratorId} · {c.items.length} {c.items.length === 1 ? "ítem" : "ítems"}
                          {c.price ? ` · ${formatCLP(c.price.total)}${c.price.isEstimate ? " (estimado)" : ""}` : ""}
                        </span>
                        {c.quoteId && (
                          <Link className={cn("text-[12.5px]", link)} href={`/admin/cotizaciones/${c.quoteId}`}>
                            {db.quotes.find((q) => q.id === c.quoteId)?.number ?? "Cotización"}
                          </Link>
                        )}
                      </span>
                      <StatusBadge map={CONFIG_STATUS} value={c.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-3 text-sm text-ink-soft">Sin configuraciones guardadas.</p>
              )}
            </Panel>
          </div>

          {projects.length > 0 && (
            <Panel title={`Proyectos (${projects.length})`} flush>
              <ul className="divide-y divide-line">
                {projects.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                    <span>
                      <span className="font-medium">{p.name}</span>
                      <span className="block text-[12.5px] text-ink-soft">
                        {p.rooms.map((r) => `${r.name} (${r.items.length})`).join(" · ")}
                        {p.quoteIds.length ? ` · ${p.quoteIds.length} ${p.quoteIds.length === 1 ? "cotización" : "cotizaciones"}` : ""}
                      </span>
                    </span>
                    <StatusBadge map={PROJECT_STATUS} value={p.status} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <aside className="min-w-0 space-y-5">
          <TagsPanel customer={customer} />
          <CommunicationsPanel customer={customer} />
          <PreferencesPanel key={`${customer.id}-${customer.preferences.notes}`} customer={customer} />
        </aside>
      </div>

      <AppointmentDialog
        open={scheduling}
        onOpenChange={setScheduling}
        lockCustomer
        today={today}
        initial={{ customerId: customer.id, kind: "visita_tecnica", title: `Visita · ${customer.name}`, quoteId: quotes.find((q) => !["aprobado", "rechazado", "cancelado"].includes(q.status))?.id }}
      />
    </AdminPage>
  );
}

function ContactPanel({ customer }: { customer: Customer }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: customer.name, email: customer.email, phone: customer.phone, rut: customer.rut ?? "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});

  return (
    <Panel
      title="Contacto y direcciones"
      actions={
        !editing && (
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
            <Pencil aria-hidden /> Editar
          </Button>
        )
      }
    >
      {editing ? (
        <form
          className="grid gap-3 sm:grid-cols-2"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const r = updateCustomerContact(customer.id, form);
            if (!r.ok) return setErrors(r.errors);
            setErrors({});
            setEditing(false);
            toast({ title: "Contacto actualizado" });
          }}
        >
          {(
            [
              ["name", "Nombre", "text"],
              ["email", "Correo", "email"],
              ["phone", "Teléfono", "tel"],
              ["rut", "RUT (opcional)", "text"],
            ] as const
          ).map(([key, label, type]) => (
            <div key={key}>
              <Label htmlFor={`ct-${key}`}>{label}</Label>
              <Input id={`ct-${key}`} type={type} value={form[key]} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `ct-${key}-err` : undefined} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              {errors[key] && (
                <p id={`ct-${key}-err`} className="mt-1 text-[12.5px] text-danger">
                  {errors[key]}
                </p>
              )}
            </div>
          ))}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" size="sm">
              Guardar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setErrors({});
                setForm({ name: customer.name, email: customer.email, phone: customer.phone, rut: customer.rut ?? "" });
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <KeyValueList
          items={[
            { label: "Correo", value: <a className={link} href={`mailto:${customer.email}`}>{customer.email}</a> },
            { label: "Teléfono", value: customer.phone },
            { label: "RUT", value: customer.rut },
            { label: "Newsletter", value: customer.preferences.newsletter ? "Suscrito" : "No suscrito" },
          ]}
        />
      )}
      <h3 className="mt-5 mb-2 font-sans text-[13.5px] font-semibold">Direcciones</h3>
      {customer.addresses.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {customer.addresses.map((a) => (
            <li key={a.id} className="rounded-sm border border-line px-3 py-2 text-[13px] leading-snug">
              <span className="font-medium">{a.label}</span> {a.isDefault && <Badge tone="olive">Principal</Badge>}
              <span className="block text-ink-soft">
                {a.street} {a.number}
                {a.apartment ? `, ${a.apartment}` : ""}, {a.comuna}, {a.region}
              </span>
              <span className="block text-ink-soft">
                Recibe: {a.recipient} · {a.phone}
              </span>
              {a.notes && <span className="block text-ink-faint">{a.notes}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">Sin direcciones registradas.</p>
      )}
    </Panel>
  );
}

function TagsPanel({ customer }: { customer: Customer }) {
  const db = useDb();
  const [draft, setDraft] = useState("");
  const suggestions = allCustomerTags(db)
    .map((t) => t.tag)
    .filter((t) => !customer.tags.includes(t));
  const add = (tag: string) => {
    if (!tag.trim()) return;
    setCustomerTags(customer.id, [...customer.tags, tag]);
    setDraft("");
  };
  return (
    <Panel title="Etiquetas" description="Uso interno; el cliente no las ve.">
      {customer.tags.length > 0 ? (
        <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Etiquetas del cliente">
          {customer.tags.map((t) => (
            <li key={t} className="inline-flex items-center gap-0.5 rounded-full border border-line bg-linen py-0.5 pr-0.5 pl-2.5 text-[12.5px]">
              <Link href={`/admin/clientes?etiqueta=${encodeURIComponent(t)}`} className="hover:underline">
                {t}
              </Link>
              <IconButton size="sm" label={`Quitar etiqueta ${t}`} className="size-6" onClick={() => setCustomerTags(customer.id, customer.tags.filter((x) => x !== t))}>
                <X aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-sm text-ink-soft">Sin etiquetas.</p>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add(draft);
        }}
      >
        <Input aria-label="Nueva etiqueta" list={`tags-${customer.id}`} value={draft} maxLength={30} onChange={(e) => setDraft(e.target.value)} placeholder="Ej.: cliente frecuente" />
        <datalist id={`tags-${customer.id}`}>
          {suggestions.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <Button type="submit" size="sm" variant="secondary" disabled={!draft.trim()}>
          Agregar
        </Button>
      </form>
    </Panel>
  );
}

function CommunicationsPanel({ customer }: { customer: Customer }) {
  const staff = useActingStaff();
  const [channel, setChannel] = useState<CommunicationChannel>("telefono");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string>();
  const log = [...customer.communications].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Panel title="Comunicaciones" description="Bitácora interna de contactos con el cliente.">
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const r = addCommunication(customer.id, { channel, summary, by: staff.name });
          if (!r.ok) return setError(r.error);
          setError(undefined);
          setSummary("");
          toast({ title: "Comunicación registrada" });
        }}
      >
        <Label htmlFor="com-channel">Canal</Label>
        <Select id="com-channel" value={channel} onChange={(e) => setChannel(e.target.value as CommunicationChannel)}>
          {Object.entries(CHANNEL_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <Textarea aria-label="Resumen de la comunicación" aria-invalid={!!error} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Ej.: Llamó para confirmar la visita del jueves." rows={3} maxLength={600} />
        {error && <Notice tone="warning">{error}</Notice>}
        <Button type="submit" size="sm" variant="secondary">
          <MessageSquarePlus aria-hidden /> Registrar
        </Button>
      </form>
      <ol className="mt-4 space-y-3 border-t border-line pt-3">
        {log.map((m) => (
          <li key={m.id} className="text-[13px] leading-snug">
            <span className="text-[12px] text-ink-soft">
              {formatDateTime(m.at)} · {CHANNEL_LABELS[m.channel]}
              {m.by ? ` · ${m.by}` : ""}
            </span>
            <span className="block">{m.summary}</span>
          </li>
        ))}
        {!log.length && <li className="text-sm text-ink-soft">Sin comunicaciones registradas.</li>}
      </ol>
    </Panel>
  );
}

function PreferencesPanel({ customer }: { customer: Customer }) {
  const [notes, setNotes] = useState(customer.preferences.notes);
  const p = customer.preferences;
  return (
    <Panel title="Preferencias">
      <KeyValueList
        columns={1}
        items={[
          { label: "Estilos", value: p.styles.length ? p.styles.join(", ") : undefined },
          { label: "Colores", value: p.colors.length ? p.colors.join(", ") : undefined },
        ]}
      />
      <form
        className="mt-3 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          updateCustomerPreferences(customer.id, { notes: notes.trim() });
          toast({ title: "Notas guardadas" });
        }}
      >
        <Label htmlFor="pref-notes">Notas del cliente</Label>
        <Textarea id="pref-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Mascotas, alergias, horarios preferidos…" />
        <Button type="submit" size="sm" variant="secondary" disabled={notes.trim() === p.notes}>
          Guardar notas
        </Button>
      </form>
    </Panel>
  );
}
