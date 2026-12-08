"use client";

import Link from "next/link";
import { FileText, Package } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { useQuery } from "@/hooks/use-store";
import { quoteDisplayTotal } from "@/services/account";
import { companyOrders, companyQuotes } from "@/services/b2b";
import { AccountPageHeader } from "@/features/account/ui";
import { QuoteFilterList } from "@/features/quotes-client/quotes-list";
import { OrderFilterList } from "@/features/tracking/orders-list";
import { AccessNotice, useCompanyAccount } from "./portal-shell";

/** Cotizaciones de la empresa (de todas las personas del equipo). */
export function PortalQuotes() {
  const { company } = useCompanyAccount();
  const data = useQuery(
    (db) =>
      company
        ? companyQuotes(db, company.id).map((q) => ({ q, total: quoteDisplayTotal(db, q), by: db.customers.find((c) => c.id === q.customerId)?.name, project: db.projects.find((p) => p.quoteIds.includes(q.id))?.name }))
        : [],
    [company?.id],
  );
  if (!company) return null;
  const meta = new Map(data.map((d) => [d.q.id, [d.by && `Solicitada por ${d.by}`, d.project && `Proyecto: ${d.project}`].filter(Boolean).join(" · ")]));
  return (
    <div>
      <AccountPageHeader
        title="Cotizaciones de la empresa"
        description="Revisa los presupuestos, aprueba una alternativa y paga el abono. Cada cotización se abre con el mismo detalle que en tu cuenta."
        actions={
          <Link href="/empresas/cotizar" className={buttonClass("secondary", "sm")}>
            Nueva solicitud
          </Link>
        }
      />
      {data.length === 0 ? (
        <EmptyState
          icon={<FileText />}
          title="Sin cotizaciones"
          description="Envía una solicitud con los espacios y cantidades de tu proyecto."
          action={
            <Link href="/empresas/cotizar" className={buttonClass("primary")}>
              Solicitar cotización
            </Link>
          }
        />
      ) : (
        <QuoteFilterList data={data} meta={(q) => meta.get(q.id) || null} />
      )}
      <AccessNotice className="mt-8" />
    </div>
  );
}

/** Pedidos de la empresa (compras, abonos y recompras). */
export function PortalOrders() {
  const { company } = useCompanyAccount();
  const data = useQuery((db) => (company ? companyOrders(db, company.id).map((o) => ({ o, by: o.customer.name })) : []), [company?.id]);
  if (!company) return null;
  const by = new Map(data.map((d) => [d.o.id, d.by]));
  return (
    <div>
      <AccountPageHeader title="Pedidos de la empresa" description="Abonos de cotizaciones, compras y su avance de producción y entrega." />
      {data.length === 0 ? (
        <EmptyState icon={<Package />} title="Sin pedidos" description="Cuando paguen el abono de una cotización aprobada, verán aquí el seguimiento." />
      ) : (
        <OrderFilterList orders={data.map((d) => d.o)} meta={(o) => `Comprado por ${by.get(o.id)}`} />
      )}
      <AccessNotice className="mt-8" />
    </div>
  );
}
