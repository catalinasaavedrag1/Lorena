"use client";

import { useSearchParams } from "next/navigation";
import { Building2, BadgeCheck, FileText, Hourglass } from "lucide-react";
import { useMemo } from "react";
import type { Company } from "@/domain";
import { EmptyState } from "@/components/ui/feedback";
import { INDUSTRY_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { formatCLP, formatDate } from "@/lib/format";
import { companyStats } from "@/services/admin/companies";
import { COMPANY_STATUS } from "@/services/b2b";
import { AdminPage, DataTable, type DataColumn, type DataFilter, StatTile, StatusBadge } from "@/features/admin/ui";

interface Row {
  company: Company;
  stats: ReturnType<typeof companyStats>;
}

/** Cuentas de empresa (B2B): estado, condiciones y actividad. */
export function CompaniesList() {
  const db = useDb();
  const params = useSearchParams();
  const initialStatus = params.get("estado");
  const rows = useMemo<Row[]>(() => db.companies.map((company) => ({ company, stats: companyStats(db, company) })), [db]);

  const columns: DataColumn<Row>[] = [
    { id: "nombre", header: "Empresa", primary: true, cell: (r) => r.company.name, sortValue: (r) => r.company.name },
    { id: "rubro", header: "Rubro", className: "whitespace-nowrap", cell: (r) => INDUSTRY_LABELS[r.company.industry], sortValue: (r) => INDUSTRY_LABELS[r.company.industry], hideOnMobile: true },
    { id: "estado", header: "Estado", cell: (r) => <StatusBadge map={COMPANY_STATUS} value={r.company.status} />, sortValue: (r) => r.company.status },
    {
      id: "contacto",
      header: "Contacto",
      cell: (r) => (
        <span className="block leading-snug">
          {r.company.contactName}
          <span className="block text-[12px] text-ink-soft">{r.company.comuna}</span>
        </span>
      ),
      hideOnMobile: true,
    },
    { id: "equipo", header: "Equipo", align: "right", cell: (r) => r.stats.members, sortValue: (r) => r.stats.members, hideOnMobile: true },
    { id: "descuento", header: "Descuento", align: "right", cell: (r) => (r.company.discountPct ? `${r.company.discountPct} %` : <span className="text-ink-faint">—</span>), sortValue: (r) => r.company.discountPct },
    { id: "cotizaciones", header: "Cotiz. abiertas", align: "right", cell: (r) => r.stats.openQuotes, sortValue: (r) => r.stats.openQuotes, hideOnMobile: true },
    { id: "pedidos", header: "Pedidos", align: "right", cell: (r) => (r.stats.orders ? formatCLP(r.stats.ordersTotal) : <span className="text-ink-faint">—</span>), sortValue: (r) => r.stats.ordersTotal, hideOnMobile: true },
    { id: "alta", header: "Alta", className: "whitespace-nowrap", cell: (r) => formatDate(r.company.createdAt), sortValue: (r) => r.company.createdAt, hideOnMobile: true },
  ];

  const filters: DataFilter<Row>[] = [
    { id: "estado", label: "Estado", options: Object.entries(COMPANY_STATUS).map(([value, s]) => ({ value, label: s.label })), predicate: (r, v) => r.company.status === v },
    { id: "rubro", label: "Rubro", kind: "select", options: Object.entries(INDUSTRY_LABELS).map(([value, label]) => ({ value, label })), predicate: (r, v) => r.company.industry === v },
  ];

  const pending = db.companies.filter((c) => c.status === "pendiente").length;
  const open = rows.reduce((s, r) => s + r.stats.openQuotes, 0);
  const sold = rows.reduce((s, r) => s + r.stats.ordersTotal, 0);

  return (
    <AdminPage title="Empresas" breadcrumbs={[{ label: "Empresas" }]} description="Cuentas B2B: hoteles, restaurantes, viñas, oficinas de arquitectura y otras. Condiciones comerciales demostrativas.">
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Cuentas activas" value={db.companies.filter((c) => c.status === "activa").length} icon={<BadgeCheck />} hint={`${db.companies.length} en total`} />
        <StatTile label="En revisión" value={pending} icon={<Hourglass />} status={pending ? { tone: "warning", label: "Revisar registro" } : undefined} />
        <StatTile label="Cotizaciones abiertas" value={open} icon={<FileText />} />
        <StatTile label="Pedidos B2B" value={formatCLP(sold)} icon={<Building2 />} hint="Sin cancelados" />
      </div>
      <DataTable
        label="Empresas"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.company.id}
        rowHref={(r) => `/admin/empresas/${r.company.id}`}
        search={{ placeholder: "Empresa, RUT, contacto o correo", text: (r) => `${r.company.name} ${r.company.rut} ${r.company.contactName} ${r.company.email} ${r.company.comuna}` }}
        filters={filters}
        initialFilters={initialStatus && initialStatus in COMPANY_STATUS ? { estado: [initialStatus] } : undefined}
        initialSort={{ id: "alta", dir: "desc" }}
        empty={<EmptyState icon={<Building2 />} title="Aún no hay empresas" description="Las cuentas se crean desde el formulario de empresas de la tienda." />}
      />
    </AdminPage>
  );
}
