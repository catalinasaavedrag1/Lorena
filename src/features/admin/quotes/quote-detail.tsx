"use client";

import Link from "next/link";
import { FileSearch, Printer } from "lucide-react";
import { use, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/disclosure";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { QUOTE_KIND_LABELS, QUOTE_STATUS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { formatCLP, formatDate, formatDateTime } from "@/lib/format";
import { effectiveStatus, latestSentVersion, latestVersion, quoteById } from "@/services/quotes";
import { AdminPage, KeyValueList, Panel, StatusBadge } from "@/features/admin/ui";
import { useNowIso } from "../agenda/dates";
import { staffName } from "../production/staff";
import { QuoteActivity, QuoteApprovalPanel, QuoteManagePanel } from "./quote-manage";
import { QuotePrint } from "./quote-print";
import { QuoteRequestPanel } from "./quote-request";
import { quoteAmount } from "./quote-utils";
import { VersionEditor } from "./version-editor";
import { VersionHistory } from "./version-history";

export function QuoteDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <QuoteDetail id={id} />;
}

export function QuoteDetail({ id }: { id: string }) {
  const db = useDb();
  const nowIso = useNowIso();
  const quote = quoteById(db, id);
  const [tab, setTab] = useState<string | null>(null);

  if (!quote) {
    return (
      <AdminPage title="Cotización no encontrada" breadcrumbs={[{ label: "Cotizaciones", href: "/admin/cotizaciones" }, { label: "No encontrada" }]}>
        <EmptyState
          icon={<FileSearch />}
          title="No encontramos esta cotización"
          description="Puede haber sido eliminada al restablecer los datos de demostración."
          action={
            <Button asChild variant="secondary">
              <Link href="/admin/cotizaciones">Volver a la bandeja</Link>
            </Button>
          }
        />
      </AdminPage>
    );
  }

  const status = nowIso ? effectiveStatus(quote, new Date(nowIso)) : quote.status;
  const expired = status === "vencido" && quote.status === "enviado";
  const draft = quote.versions.some((v) => !v.sentAt);
  const current = latestSentVersion(quote) ?? latestVersion(quote);
  const amount = quoteAmount(db, quote);
  const customer = db.customers.find((c) => c.id === quote.customerId);
  const activeTab = tab ?? (quote.status === "recibida" ? "solicitud" : "presupuesto");

  return (
    <>
      <AdminPage
        className="print:hidden"
        title={
          <>
            {quote.number} <span className="text-ink-soft">· {quote.request.contact.name}</span>
          </>
        }
        breadcrumbs={[{ label: "Cotizaciones", href: "/admin/cotizaciones" }, { label: quote.number }]}
        meta={
          <>
            <StatusBadge map={QUOTE_STATUS} value={status} />
            {expired && <span className="text-[12px] text-ink-soft">(enviada, vigencia terminada)</span>}
            <Badge tone="olive">{QUOTE_KIND_LABELS[quote.kind]}</Badge>
            {quote.priority === "alta" && <Badge tone="danger">Prioridad alta</Badge>}
            {draft && <Badge tone="warning">Borrador en preparación</Badge>}
          </>
        }
        actions={
          <>
            {customer && (
              <Button asChild variant="ghost" size="sm">
                <Link href={`/admin/clientes/${customer.id}`}>Ficha del cliente</Link>
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer aria-hidden /> Imprimir presupuesto
            </Button>
          </>
        }
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0 space-y-6">
            {quote.approval && (
              <Panel>
                <QuoteApprovalPanel quote={quote} />
              </Panel>
            )}
            <Tabs
              value={activeTab}
              onValueChange={setTab}
              tabs={[
                { id: "solicitud", label: "Solicitud del cliente", content: <QuoteRequestPanel quote={quote} /> },
                { id: "presupuesto", label: draft ? "Presupuesto · borrador" : "Presupuesto", content: <VersionEditor quote={quote} /> },
                { id: "versiones", label: `Versiones (${quote.versions.length})`, content: <VersionHistory quote={quote} /> },
                { id: "actividad", label: `Actividad (${quote.events.length})`, content: <QuoteActivity quote={quote} /> },
              ]}
            />
          </div>
          <aside className="space-y-4" aria-label="Gestión de la cotización">
            <Panel title="Resumen">
              <KeyValueList
                columns={1}
                items={[
                  { label: "Cliente", value: customer ? <Link href={`/admin/clientes/${customer.id}`} className="underline decoration-line-strong underline-offset-4">{customer.name}</Link> : quote.request.contact.name },
                  { label: "Recibida", value: formatDateTime(quote.createdAt) },
                  { label: "Última actualización", value: formatDateTime(quote.updatedAt) },
                  { label: "Responsable", value: staffName(db, quote.assigneeId) },
                  { label: "Versión vigente", value: current ? `v${current.number}${current.sentAt ? ` · enviada ${formatDate(current.sentAt)}` : " · borrador"}` : "Sin presupuesto" },
                  current?.sentAt ? { label: "Válida hasta", value: <span className={expired ? "text-danger" : undefined}>{formatDate(current.validUntil)}</span> } : { label: "Válida hasta", value: "—" },
                  {
                    label: amount.source === "aprobado" ? "Total aprobado" : amount.source === "presupuesto" ? "Total (alternativa recomendada)" : "Estimación referencial",
                    value: amount.amount ? <span className="tabular-nums">{formatCLP(amount.amount)}</span> : "—",
                  },
                ]}
              />
            </Panel>
            <Panel title="Gestión" description="Cambios registrados en la línea de tiempo.">
              <QuoteManagePanel quote={quote} />
            </Panel>
          </aside>
        </div>
      </AdminPage>
      <QuotePrint quote={quote} />
    </>
  );
}
