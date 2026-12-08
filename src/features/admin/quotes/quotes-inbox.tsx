"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FileText } from "lucide-react";
import { useMemo } from "react";
import type { Quote, QuoteStatus } from "@/domain";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { QUOTE_KIND_LABELS, QUOTE_STATUS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate } from "@/lib/format";
import { effectiveStatus } from "@/services/quotes";
import { AdminPage, DataTable, type DataColumn, type DataFilter, StatusBadge } from "@/features/admin/ui";
import { dayDiff, useNowIso } from "../agenda/dates";
import { staffName } from "../production/staff";
import { quoteAmount } from "./quote-utils";

interface Row {
  quote: Quote;
  status: QuoteStatus;
  expired: boolean;
  customer: string;
  company?: string;
  assignee: string;
  amount: number;
  amountSource: ReturnType<typeof quoteAmount>["source"];
  ageDays: number | null;
}

const STATUS_ORDER = Object.keys(QUOTE_STATUS) as QuoteStatus[];
const OPEN: QuoteStatus[] = ["recibida", "en_revision", "info_pendiente", "modificacion", "borrador"];

/** Bandeja de cotizaciones con contadores por estado, filtros, búsqueda y orden. */
export function QuotesInbox() {
  const db = useDb();
  const nowIso = useNowIso();
  const router = useRouter();
  const params = useSearchParams();
  const statusParam = params.get("estado") ?? "todas";

  const rows = useMemo<Row[]>(() => {
    const now = nowIso ? new Date(nowIso) : null;
    return db.quotes.map((quote) => {
      const status = now ? effectiveStatus(quote, now) : quote.status;
      const amount = quoteAmount(db, quote);
      const customer = db.customers.find((c) => c.id === quote.customerId);
      return {
        quote,
        status,
        expired: status === "vencido" && quote.status === "enviado",
        customer: customer?.name ?? quote.request.contact.name,
        company: db.companies.find((c) => c.id === quote.companyId)?.name,
        assignee: staffName(db, quote.assigneeId),
        amount: amount.amount,
        amountSource: amount.source,
        ageDays: nowIso ? dayDiff(quote.createdAt.slice(0, 10), nowIso.slice(0, 10)) : null,
      };
    });
  }, [db, nowIso]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(r.status, (map.get(r.status) ?? 0) + 1);
    map.set("todas", rows.length);
    map.set("abiertas", rows.filter((r) => OPEN.includes(r.status)).length);
    return map;
  }, [rows]);

  const visibleRows = useMemo(
    () => (statusParam === "todas" ? rows : statusParam === "abiertas" ? rows.filter((r) => OPEN.includes(r.status)) : rows.filter((r) => r.status === statusParam)),
    [rows, statusParam],
  );

  const setStatus = (value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value === "todas") next.delete("estado");
    else next.set("estado", value);
    router.replace(`/admin/cotizaciones${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const columns: DataColumn<Row>[] = [
    {
      id: "numero",
      header: "Número",
      primary: true,
      className: "whitespace-nowrap",
      cell: (r) => r.quote.number,
      sortValue: (r) => r.quote.number,
    },
    {
      id: "cliente",
      header: "Cliente",
      cell: (r) => (
        <span className="block min-w-0">
          <span className="block truncate">{r.customer}</span>
          {r.company && <span className="block truncate text-[12px] text-ink-soft">{r.company}</span>}
        </span>
      ),
      sortValue: (r) => r.customer,
    },
    { id: "tipo", header: "Tipo", className: "whitespace-nowrap", cell: (r) => QUOTE_KIND_LABELS[r.quote.kind], sortValue: (r) => r.quote.kind },
    {
      id: "estado",
      header: "Estado",
      cell: (r) => (
        <span className="inline-flex flex-wrap items-center gap-1">
          <StatusBadge map={QUOTE_STATUS} value={r.status} />
          {r.expired && <span className="text-[11.5px] text-danger">vigencia terminada</span>}
        </span>
      ),
      sortValue: (r) => STATUS_ORDER.indexOf(r.status),
    },
    {
      id: "prioridad",
      header: "Prioridad",
      cell: (r) => (r.quote.priority === "alta" ? <Badge tone="danger">Alta</Badge> : <span className="text-ink-soft">Normal</span>),
      sortValue: (r) => (r.quote.priority === "alta" ? 0 : 1),
    },
    { id: "responsable", header: "Responsable", className: "whitespace-nowrap", cell: (r) => <span className={cn(!r.quote.assigneeId && "text-ink-faint")}>{r.assignee}</span>, sortValue: (r) => (r.quote.assigneeId ? r.assignee : null), hideOnMobile: true },
    { id: "items", header: "Ítems", align: "right", cell: (r) => r.quote.request.items.length, sortValue: (r) => r.quote.request.items.length, hideOnMobile: true },
    {
      id: "monto",
      header: "Monto",
      align: "right",
      cell: (r) =>
        r.amount ? (
          <span title={r.amountSource === "estimacion" ? "Estimación del configurador" : r.amountSource === "aprobado" ? "Total aprobado" : "Alternativa recomendada"}>
            {formatCLP(r.amount)}
            {r.amountSource === "estimacion" && <span className="text-ink-faint"> *</span>}
          </span>
        ) : (
          <span className="text-ink-faint">—</span>
        ),
      sortValue: (r) => r.amount || null,
    },
    {
      id: "recibida",
      header: "Recibida",
      cell: (r) => (
        <span className="whitespace-nowrap">
          {formatDate(r.quote.createdAt)}
          {r.ageDays != null && OPEN.includes(r.status) && r.ageDays >= 3 && <span className="ml-1 text-[11.5px] text-warning">· {r.ageDays} d</span>}
        </span>
      ),
      sortValue: (r) => r.quote.createdAt,
    },
    { id: "actualizada", header: "Actualizada", cell: (r) => <span className="whitespace-nowrap">{formatDate(r.quote.updatedAt)}</span>, sortValue: (r) => r.quote.updatedAt, hideOnMobile: true },
  ];

  const filters: DataFilter<Row>[] = [
    { id: "tipo", label: "Tipo", options: Object.entries(QUOTE_KIND_LABELS).map(([value, label]) => ({ value, label })), predicate: (r, v) => r.quote.kind === v },
    { id: "prioridad", label: "Prioridad", options: [{ value: "alta", label: "Alta" }, { value: "normal", label: "Normal" }], predicate: (r, v) => r.quote.priority === v },
    {
      id: "responsable",
      label: "Responsable",
      options: [{ value: "_none", label: "Sin asignar" }, ...db.staff.map((s) => ({ value: s.id, label: s.name }))],
      predicate: (r, v) => (v === "_none" ? !r.quote.assigneeId : r.quote.assigneeId === v),
    },
    {
      id: "fecha",
      label: "Recibida",
      options: [
        { value: "7", label: "Últimos 7 días" },
        { value: "30", label: "Últimos 30 días" },
        { value: "90", label: "Últimos 90 días" },
        { value: "older", label: "Hace más de 90 días" },
      ],
      predicate: (r, v) => (r.ageDays == null ? true : v === "older" ? r.ageDays > 90 : r.ageDays <= Number(v)),
    },
  ];

  const tabs: Array<{ value: string; label: string }> = [
    { value: "todas", label: "Todas" },
    { value: "abiertas", label: "Por atender" },
    ...STATUS_ORDER.map((s) => ({ value: s, label: QUOTE_STATUS[s].label })),
  ];

  return (
    <AdminPage
      title="Cotizaciones"
      breadcrumbs={[{ label: "Cotizaciones" }]}
      description="Solicitudes de tapicería, confección, instalación y empresas. Revisa la solicitud, prepara versiones con alternativas y envíalas al cliente."
    >
      <div role="group" aria-label="Filtrar por estado" className="-mx-1 mb-4 flex gap-1 overflow-x-auto px-1 pb-1">
        {tabs.map((t) => {
          const n = counts.get(t.value) ?? 0;
          const active = statusParam === t.value;
          return (
            <button
              key={t.value}
              type="button"
              aria-pressed={active}
              onClick={() => setStatus(t.value)}
              className={cn(
                "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12.5px] transition-colors",
                active ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink-soft hover:border-ink hover:text-ink",
                !n && !active && "opacity-60",
              )}
            >
              {t.label}
              <span className={cn("tabular-nums", active ? "text-white/70" : "text-ink-faint")}>{n}</span>
            </button>
          );
        })}
      </div>
      <DataTable
        key={statusParam}
        label="Cotizaciones"
        rows={visibleRows}
        columns={columns}
        getRowId={(r) => r.quote.id}
        rowHref={(r) => `/admin/cotizaciones/${r.quote.id}`}
        search={{ placeholder: "Número, cliente, correo o empresa", text: (r) => `${r.quote.number} ${r.customer} ${r.quote.request.contact.email} ${r.company ?? ""}` }}
        filters={filters}
        initialSort={{ id: "actualizada", dir: "desc" }}
        rowClassName={(r) => (r.expired ? "bg-linen/40" : undefined)}
        empty={
          <EmptyState
            icon={<FileText />}
            title={statusParam === "todas" ? "Aún no hay cotizaciones" : "No hay cotizaciones en este estado"}
            description="Las solicitudes llegan desde los formularios de tapicería, confección a medida, el asesor y el portal de empresas."
            className="rounded-md border border-dashed border-line-strong py-10"
          />
        }
      />
      <p className="mt-3 text-[12px] text-ink-soft">* Monto estimado por el configurador (referencial). Las cotizaciones enviadas cuya validez terminó se muestran como vencidas.</p>
    </AdminPage>
  );
}
