"use client";

import { useSearchParams } from "next/navigation";
import { Building2, FileText, UserPlus, Users } from "lucide-react";
import { useMemo } from "react";
import type { Customer } from "@/domain";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { useDb } from "@/hooks/use-store";
import { formatCLP, formatDate } from "@/lib/format";
import { allCustomerTags, customerStats } from "@/services/admin/customers";
import { AdminPage, DataTable, type DataColumn, type DataFilter, StatTile } from "@/features/admin/ui";
import { dayDiff, useTodayIso } from "../agenda/dates";

interface Row {
  customer: Customer;
  company?: string;
  comuna?: string;
  stats: ReturnType<typeof customerStats>;
  ageDays: number | null;
}

export const KIND_LABEL: Record<Customer["kind"], string> = { persona: "Persona", empresa: "Empresa" };

/** Lista de clientes: búsqueda, tipo (persona/empresa) y etiquetas. */
export function CustomersList() {
  const db = useDb();
  const today = useTodayIso();
  const params = useSearchParams();
  const initialTag = params.get("etiqueta");

  const rows = useMemo<Row[]>(
    () =>
      db.customers.map((customer) => ({
        customer,
        company: db.companies.find((c) => c.id === customer.companyId)?.name,
        comuna: (customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0])?.comuna,
        stats: customerStats(db, customer.id),
        ageDays: today ? dayDiff(customer.createdAt.slice(0, 10), today) : null,
      })),
    [db, today],
  );
  const tags = allCustomerTags(db);

  const columns: DataColumn<Row>[] = [
    {
      id: "nombre",
      header: "Cliente",
      primary: true,
      className: "whitespace-nowrap",
      cell: (r) => r.customer.name,
      sortValue: (r) => r.customer.name,
    },
    { id: "tipo", header: "Tipo", cell: (r) => (r.customer.kind === "empresa" ? <Badge tone="info">Empresa</Badge> : <span className="text-ink-soft">Persona</span>), sortValue: (r) => r.customer.kind },
    { id: "empresa", header: "Empresa", cell: (r) => r.company ?? <span className="text-ink-faint">—</span>, sortValue: (r) => r.company, hideOnMobile: true },
    {
      id: "contacto",
      header: "Contacto",
      cell: (r) => (
        <span className="block leading-snug">
          {r.customer.email}
          <span className="block text-[12px] text-ink-soft">{r.customer.phone}</span>
        </span>
      ),
      hideOnMobile: true,
    },
    { id: "comuna", header: "Comuna", className: "whitespace-nowrap", cell: (r) => r.comuna ?? <span className="text-ink-faint">—</span>, sortValue: (r) => r.comuna, hideOnMobile: true },
    { id: "pedidos", header: "Pedidos", align: "right", cell: (r) => r.stats.orders, sortValue: (r) => r.stats.orders },
    { id: "cotizaciones", header: "Cotiz. abiertas", align: "right", cell: (r) => r.stats.openQuotes || <span className="text-ink-faint">0</span>, sortValue: (r) => r.stats.openQuotes },
    { id: "pagado", header: "Pagado", align: "right", cell: (r) => formatCLP(r.stats.spent), sortValue: (r) => r.stats.spent, hideOnMobile: true },
    {
      id: "etiquetas",
      header: "Etiquetas",
      cell: (r) =>
        r.customer.tags.length ? (
          <span className="flex flex-wrap gap-1">
            {r.customer.tags.map((t) => (
              <Badge key={t}>{t}</Badge>
            ))}
          </span>
        ) : (
          <span className="text-ink-faint">—</span>
        ),
      hideOnMobile: true,
    },
    { id: "actividad", header: "Última actividad", className: "whitespace-nowrap", cell: (r) => formatDate(r.stats.lastActivity), sortValue: (r) => r.stats.lastActivity, hideOnMobile: true },
  ];

  const filters: DataFilter<Row>[] = [
    { id: "tipo", label: "Tipo", options: Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label })), predicate: (r, v) => r.customer.kind === v },
    ...(tags.length ? [{ id: "etiqueta", label: "Etiqueta", options: tags.map((t) => ({ value: t.tag, label: t.tag })), predicate: (r: Row, v: string) => r.customer.tags.includes(v) }] : []),
    {
      id: "actividad",
      label: "Situación",
      kind: "select",
      options: [
        { value: "cotizando", label: "Con cotizaciones abiertas" },
        { value: "compradores", label: "Con pedidos" },
        { value: "nuevos", label: "Nuevos (30 días)" },
      ],
      predicate: (r, v) => (v === "cotizando" ? r.stats.openQuotes > 0 : v === "compradores" ? r.stats.orders > 0 : r.ageDays == null || r.ageDays <= 30),
    },
  ];

  const empresas = db.customers.filter((c) => c.kind === "empresa").length;
  const cotizando = rows.filter((r) => r.stats.openQuotes > 0).length;
  const nuevos = rows.filter((r) => r.ageDays != null && r.ageDays <= 30).length;

  return (
    <AdminPage title="Clientes" breadcrumbs={[{ label: "Clientes" }]} description="Personas y contactos de empresas registrados en la tienda demostrativa. Datos ficticios guardados en este navegador.">
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Clientes" value={db.customers.length} icon={<Users />} />
        <StatTile label="Contactos de empresa" value={empresas} icon={<Building2 />} hint={`${db.companies.length} cuentas B2B`} />
        <StatTile label="Cotizando" value={cotizando} icon={<FileText />} hint="Con cotizaciones abiertas" />
        <StatTile label="Nuevos" value={today ? nuevos : "—"} icon={<UserPlus />} hint="Últimos 30 días" />
      </div>
      <DataTable
        label="Clientes"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.customer.id}
        rowHref={(r) => `/admin/clientes/${r.customer.id}`}
        search={{ placeholder: "Nombre, correo, teléfono o RUT", text: (r) => `${r.customer.name} ${r.customer.email} ${r.customer.phone} ${r.customer.rut ?? ""} ${r.company ?? ""}` }}
        filters={filters}
        initialFilters={initialTag ? { etiqueta: [initialTag] } : undefined}
        initialSort={{ id: "actividad", dir: "desc" }}
        empty={<EmptyState icon={<Users />} title="Aún no hay clientes" description="Los clientes se crean al comprar, cotizar o registrarse en la tienda." />}
      />
    </AdminPage>
  );
}
