"use client";

import Link from "next/link";
import { BadgeCheck, Ban, FileSearch, Pencil, RotateCcw, UserMinus, UserPlus } from "lucide-react";
import { use, useState } from "react";
import type { Company } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Badge, EmptyState, Notice } from "@/components/ui/feedback";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { INDUSTRY_LABELS, ORDER_STATUS, QUOTE_KIND_LABELS, QUOTE_STATUS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate } from "@/lib/format";
import { MAX_COMPANY_DISCOUNT, type CompanyProfilePatch, companyStats, linkCompanyMember, setCompanyStatus, updateCompanyProfile, updateCompanyTerms } from "@/services/admin/companies";
import { COMPANY_STATUS, PROJECT_STATUS, addCompanyMember, companyMembers, companyOrders, companyProjects, companyQuotes, projectItemLabel, removeCompanyMember } from "@/services/b2b";
import { effectiveStatus } from "@/services/quotes";
import { AdminPage, KeyValueList, Panel, StatTile, StatusBadge } from "@/features/admin/ui";
import { useNowIso } from "../agenda/dates";

const link = "underline decoration-line-strong underline-offset-4 hover:decoration-ink";

export function CompanyDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <CompanyDetail id={id} />;
}

type StatusAction = { to: Company["status"]; label: string; description: string; tone: "primary" | "danger" };

const STATUS_ACTIONS: Record<Company["status"], StatusAction[]> = {
  pendiente: [
    { to: "activa", label: "Aprobar cuenta", description: "La empresa podrá ingresar al portal de empresas (simulado), ver sus cotizaciones y pedir recompras.", tone: "primary" },
    { to: "suspendida", label: "Rechazar / suspender", description: "La cuenta quedará suspendida. Las cotizaciones existentes no se borran.", tone: "danger" },
  ],
  activa: [{ to: "suspendida", label: "Suspender cuenta", description: "El portal de empresas mostrará la cuenta como suspendida. Las cotizaciones y pedidos se mantienen.", tone: "danger" }],
  suspendida: [{ to: "activa", label: "Reactivar cuenta", description: "La empresa vuelve a tener acceso al portal (simulado).", tone: "primary" }],
};

export function CompanyDetail({ id }: { id: string }) {
  const db = useDb();
  const nowIso = useNowIso();
  const company = db.companies.find((c) => c.id === id);
  const [pendingAction, setPendingAction] = useState<StatusAction | null>(null);

  if (!company) {
    return (
      <AdminPage title="Empresa no encontrada" breadcrumbs={[{ label: "Empresas", href: "/admin/empresas" }, { label: "No encontrada" }]}>
        <EmptyState
          icon={<FileSearch />}
          title="No encontramos esta empresa"
          description="Puede haber sido eliminada al restablecer los datos de demostración."
          action={
            <Button asChild variant="secondary">
              <Link href="/admin/empresas">Volver a empresas</Link>
            </Button>
          }
        />
      </AdminPage>
    );
  }

  const stats = companyStats(db, company);
  const quotes = companyQuotes(db, company.id);
  const orders = companyOrders(db, company.id);
  const projects = companyProjects(db, company.id);
  const now = nowIso ? new Date(nowIso) : null;

  return (
    <AdminPage
      title={company.name}
      breadcrumbs={[{ label: "Empresas", href: "/admin/empresas" }, { label: company.name }]}
      meta={
        <>
          <StatusBadge map={COMPANY_STATUS} value={company.status} />
          <Badge>{INDUSTRY_LABELS[company.industry]}</Badge>
          <span className="text-[12.5px] text-ink-soft">
            RUT {company.rut} · alta {formatDate(company.createdAt)}
          </span>
        </>
      }
      actions={STATUS_ACTIONS[company.status].map((a) => (
        <Button key={a.to} size="sm" variant={a.tone === "danger" ? "secondary" : "primary"} onClick={() => setPendingAction(a)}>
          {a.to === "activa" ? company.status === "pendiente" ? <BadgeCheck aria-hidden /> : <RotateCcw aria-hidden /> : <Ban aria-hidden />} {a.label}
        </Button>
      ))}
    >
      {company.status === "pendiente" && (
        <Notice tone="warning" title="Registro en revisión" className="mb-5">
          Revisa los datos y la solicitud asociada antes de aprobar. La verificación del RUT es manual y demostrativa: no se consulta ningún servicio externo.
        </Notice>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Equipo" value={stats.members} hint="Personas con acceso" />
        <StatTile label="Cotizaciones" value={stats.quotes} hint={`${stats.openQuotes} abiertas`} />
        <StatTile label="Aprobado" value={formatCLP(stats.approvedTotal)} hint="Suma de cotizaciones aprobadas" />
        <StatTile label="Pedidos" value={formatCLP(stats.ordersTotal)} hint={`${stats.orders} sin cancelar`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <ProfilePanel key={`${company.id}-${company.name}-${company.email}-${company.phone}-${company.contactName}-${company.comuna}-${company.address}`} company={company} />
          <TeamPanel company={company} />

          <Panel title={`Proyectos (${projects.length})`} flush>
            {projects.length ? (
              <ul className="divide-y divide-line">
                {projects.map((p) => (
                  <li key={p.id} className="px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{p.name}</span>
                      <StatusBadge map={PROJECT_STATUS} value={p.status} />
                    </div>
                    {p.notes && <p className="mt-0.5 text-[12.5px] text-ink-soft">{p.notes}</p>}
                    <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                      {p.rooms.map((r) => (
                        <li key={r.id} className="rounded-sm border border-line px-3 py-2 text-[12.5px]">
                          <span className="font-medium">{r.name}</span>
                          <span className="block text-ink-soft">{r.items.length ? r.items.map((i) => `${projectItemLabel(db, i)}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(" · ") : "Sin ítems"}</span>
                        </li>
                      ))}
                    </ul>
                    {p.quoteIds.length > 0 && (
                      <p className="mt-2 text-[12.5px] text-ink-soft">
                        Cotizaciones:{" "}
                        {p.quoteIds.map((qid, i) => {
                          const q = db.quotes.find((x) => x.id === qid);
                          return q ? (
                            <span key={qid}>
                              {i > 0 && ", "}
                              <Link className={link} href={`/admin/cotizaciones/${q.id}`}>
                                {q.number}
                              </Link>
                            </span>
                          ) : null;
                        })}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-ink-soft">Sin proyectos.</p>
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
                        · {QUOTE_KIND_LABELS[q.kind]} · {q.request.contact.name} · {formatDate(q.createdAt)}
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

          <Panel title={`Pedidos (${orders.length})`} flush>
            {orders.length ? (
              <ul className="divide-y divide-line">
                {orders.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                    <span>
                      <Link href={`/admin/pedidos/${o.id}`} className={cn("font-medium", link)}>
                        {o.number}
                      </Link>{" "}
                      <span className="text-ink-soft">
                        · {o.customer.name} · {formatDate(o.createdAt)}
                      </span>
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
        </div>

        <aside className="min-w-0 space-y-5">
          <TermsPanel key={`${company.id}-${company.discountPct}-${company.notes}`} company={company} />
        </aside>
      </div>

      <ConfirmDialog
        open={!!pendingAction}
        onOpenChange={(o) => !o && setPendingAction(null)}
        title={pendingAction ? `${pendingAction.label} · ${company.name}` : ""}
        description={pendingAction?.description}
        confirmLabel={pendingAction?.label}
        tone={pendingAction?.tone}
        onConfirm={() => {
          if (!pendingAction) return;
          const r = setCompanyStatus(company.id, pendingAction.to);
          if (r.ok) toast({ title: `Cuenta: ${COMPANY_STATUS[pendingAction.to].label.toLowerCase()}` });
          else toast({ title: "No se pudo cambiar el estado", description: r.error, tone: "error" });
          setPendingAction(null);
        }}
      />
    </AdminPage>
  );
}

function ProfilePanel({ company }: { company: Company }) {
  const [editing, setEditing] = useState(false);
  const initial: CompanyProfilePatch = { name: company.name, contactName: company.contactName, email: company.email, phone: company.phone, address: company.address, comuna: company.comuna };
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof CompanyProfilePatch, string>>>({});
  const fields = [
    ["name", "Razón social o nombre", "text"],
    ["contactName", "Contacto principal", "text"],
    ["email", "Correo", "email"],
    ["phone", "Teléfono", "tel"],
    ["address", "Dirección", "text"],
    ["comuna", "Comuna", "text"],
  ] as const;

  return (
    <Panel
      title="Datos de la empresa"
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
            const r = updateCompanyProfile(company.id, form);
            if (!r.ok) return setErrors(r.errors);
            setErrors({});
            setEditing(false);
            toast({ title: "Datos de la empresa actualizados" });
          }}
        >
          {fields.map(([key, label, type]) => (
            <div key={key}>
              <Label htmlFor={`co-${key}`}>{label}</Label>
              <Input id={`co-${key}`} type={type} value={form[key]} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `co-${key}-err` : undefined} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              {errors[key] && (
                <p id={`co-${key}-err`} className="mt-1 text-[12.5px] text-danger">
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
                setForm(initial);
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <KeyValueList
          items={[
            { label: "Contacto principal", value: company.contactName },
            { label: "Correo", value: <a className={link} href={`mailto:${company.email}`}>{company.email}</a> },
            { label: "Teléfono", value: company.phone },
            { label: "Dirección", value: `${company.address}, ${company.comuna}` },
            { label: "Rubro", value: INDUSTRY_LABELS[company.industry] },
            { label: "RUT", value: company.rut },
          ]}
        />
      )}
    </Panel>
  );
}

function TeamPanel({ company }: { company: Company }) {
  const db = useDb();
  const members = companyMembers(db, company);
  const [inviting, setInviting] = useState(false);
  const [existing, setExisting] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  const candidates = db.customers.filter((c) => !c.companyId && !company.customerIds.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Panel
      title={`Equipo (${members.length})`}
      description="Personas con acceso a la cuenta en el portal de empresas (ingreso simulado, sin contraseñas)."
      actions={
        <Button size="sm" variant="ghost" onClick={() => setInviting(true)}>
          <UserPlus aria-hidden /> Nueva persona
        </Button>
      }
      flush
    >
      {members.length ? (
        <ul className="divide-y divide-line">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span className="min-w-0">
                <Link href={`/admin/clientes/${m.id}`} className={cn("font-medium", link)}>
                  {m.name}
                </Link>
                {m.name === company.contactName && <Badge className="ml-2">Contacto principal</Badge>}
                <span className="block truncate text-[12.5px] text-ink-soft">
                  {m.email} · {m.phone}
                </span>
              </span>
              <IconButton size="sm" label={`Quitar a ${m.name} del equipo`} onClick={() => setRemoving(m.id)} className="text-ink-soft hover:text-danger">
                <UserMinus aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-3 text-sm text-ink-soft">Sin personas asociadas. Agrega al menos una antes de activar la cuenta.</p>
      )}
      <form
        className="flex flex-wrap items-end gap-2 border-t border-line px-4 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!existing) return;
          const r = linkCompanyMember(company.id, existing);
          if (!r.ok) return toast({ title: "No se pudo vincular", description: r.error, tone: "error" });
          setExisting("");
          toast({ title: "Cliente vinculado a la empresa" });
        }}
      >
        <div className="min-w-56 flex-1">
          <Label htmlFor={`link-${company.id}`}>Vincular cliente existente</Label>
          <Select id={`link-${company.id}`} value={existing} onChange={(e) => setExisting(e.target.value)}>
            <option value="">Elegir cliente…</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.email}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" size="sm" variant="secondary" disabled={!existing}>
          Vincular
        </Button>
      </form>

      <InviteDialog open={inviting} onOpenChange={setInviting} company={company} />
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="Quitar del equipo"
        description="La persona seguirá como cliente, pero sin acceso a la cuenta de la empresa."
        confirmLabel="Quitar"
        tone="danger"
        onConfirm={() => {
          if (!removing) return;
          const r = removeCompanyMember(company.id, removing);
          if (r.ok) toast({ title: "Persona quitada del equipo" });
          else toast({ title: "No se pudo quitar", description: r.error, tone: "error" });
          setRemoving(null);
        }}
      />
    </Panel>
  );
}

function InviteDialog({ open, onOpenChange, company }: { open: boolean; onOpenChange: (o: boolean) => void; company: Company }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [error, setError] = useState<string>();
  const close = () => {
    setForm({ name: "", email: "", phone: "" });
    setError(undefined);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())} title="Nueva persona en el equipo" description="Se crea un cliente asociado a la empresa. No se envían invitaciones reales.">
      <form
        className="space-y-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (form.name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.phone.replace(/\D/g, "").length < 8) return setError("Completa nombre, correo válido y teléfono.");
          const r = addCompanyMember(company.id, form);
          if (!r.ok) return setError(r.error);
          toast({ title: `${r.customer.name} agregada al equipo` });
          close();
        }}
      >
        {(
          [
            ["name", "Nombre", "text"],
            ["email", "Correo", "email"],
            ["phone", "Teléfono", "tel"],
          ] as const
        ).map(([key, label, type]) => (
          <div key={key}>
            <Label htmlFor={`inv-${key}`}>{label}</Label>
            <Input id={`inv-${key}`} type={type} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </div>
        ))}
        {error && <Notice tone="warning">{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit">Agregar</Button>
        </div>
      </form>
    </Dialog>
  );
}

function TermsPanel({ company }: { company: Company }) {
  const [discount, setDiscount] = useState(String(company.discountPct));
  const [notes, setNotes] = useState(company.notes);
  const [error, setError] = useState<string>();
  const dirty = Number(discount) !== company.discountPct || notes.trim() !== company.notes;
  return (
    <Panel title="Condiciones comerciales" description="Demostrativas: sirven de referencia al cotizar.">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const r = updateCompanyTerms(company.id, { discountPct: Number(discount), notes });
          if (!r.ok) return setError(r.error);
          setError(undefined);
          toast({ title: "Condiciones guardadas" });
        }}
      >
        <div>
          <Label htmlFor="terms-discount">Descuento de referencia</Label>
          <Input id="terms-discount" type="number" inputMode="decimal" min={0} max={MAX_COMPANY_DISCOUNT} step={0.5} value={discount} onChange={(e) => setDiscount(e.target.value)} suffix="%" aria-describedby="terms-discount-help" />
          <p id="terms-discount-help" className="mt-1 text-[12px] text-ink-soft">
            No se aplica automáticamente: el cotizador lo usa como descuento de la alternativa. Máximo {MAX_COMPANY_DISCOUNT} %.
          </p>
        </div>
        <div>
          <Label htmlFor="terms-notes">Notas comerciales</Label>
          <Textarea id="terms-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Plazos de entrega acordados, etapas, contacto de facturación…" />
        </div>
        {error && <Notice tone="warning">{error}</Notice>}
        <Button type="submit" size="sm" variant="secondary" disabled={!dirty}>
          Guardar condiciones
        </Button>
      </form>
      <p className="mt-4 border-t border-line pt-3 text-[12px] text-ink-soft">Sin crédito ni facturación real: los pagos del sitio son simulados.</p>
    </Panel>
  );
}
