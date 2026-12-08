"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Notice } from "@/components/ui/feedback";
import { useQuery } from "@/hooks/use-store";
import { formatCLP, formatDate, formatPercent } from "@/lib/format";
import { COMPANY_STATUS, companyQuotes } from "@/services/b2b";
import { latestSentVersion } from "@/services/quotes";
import { AccountPageHeader, Section } from "@/features/account/ui";
import { AccessNotice, useCompanyAccount } from "./portal-shell";

const DAY = 86_400_000;

/** Condiciones comerciales DEMOSTRATIVAS de la cuenta empresa (derivadas de los datos locales). */
export function PortalConditions() {
  const { company } = useCompanyAccount();
  const data = useQuery(
    (db) => {
      if (!company) return null;
      const quotes = companyQuotes(db, company.id);
      const versions = quotes.map(latestSentVersion).filter((v) => !!v);
      const deposits = [...new Set(versions.map((v) => v.depositPct))].sort((a, b) => a - b);
      const validity = versions.map((v) => Math.round((Date.parse(v.validUntil) - Date.parse(v.sentAt ?? v.createdAt)) / DAY)).filter((d) => d > 0);
      const assigneeId = quotes.find((q) => q.assigneeId)?.assigneeId;
      return {
        deposits: deposits.length ? deposits : [db.settings.payments.depositPct],
        validityDays: validity.length ? Math.max(...validity) : undefined,
        executive: db.staff.find((s) => s.id === assigneeId),
        taxRate: db.settings.taxRate,
        samples: db.settings.samples,
        business: db.settings.business,
      };
    },
    [company?.id],
  );
  if (!company || !data) return null;
  const status = COMPANY_STATUS[company.status];
  const rows: Array<[string, ReactNode]> = [
    ["Estado de la cuenta", `${status.label} · cliente desde ${formatDate(company.createdAt)}`],
    ["Descuento de cuenta", company.discountPct > 0 ? `${company.discountPct}% sobre el neto de las cotizaciones de proyecto. Los precios de la tienda en línea no cambian.` : "Se asigna al activar la cuenta, según volumen y tipo de proyecto."],
    ["Abono para iniciar", `${data.deposits.map((d) => formatPercent(d)).join(" o ")} del total aprobado; el saldo se paga contra entrega o instalación, según indique cada cotización.`],
    ["Vigencia de presupuestos", data.validityDays ? `Hasta ${data.validityDays} días desde el envío. Vencido, puedes pedir una actualización.` : "Indicada en cada presupuesto."],
    ["Precios", `En pesos chilenos, con IVA (${formatPercent(data.taxRate)}) desglosado en cada cotización.`],
    ["Muestras de tela", `${data.samples.freeCount} sin costo por solicitud; desde la cuarta, ${formatCLP(data.samples.unitPrice)} c/u (máximo ${data.samples.maxPerRequest}).`],
    ["Despacho e instalación", "Se cotizan por proyecto. Los traslados fuera de la Región Metropolitana se informan como ítem aparte."],
    ["Ejecutivo asignado", data.executive ? `${data.executive.name} · ${data.executive.email}` : `Equipo comercial · ${data.business.email}`],
  ];
  return (
    <div>
      <AccountPageHeader title="Condiciones comerciales" description="Resumen de las condiciones de tu cuenta empresa." />
      <Notice tone="demo" className="mb-8" title="Condiciones de demostración">
        Estas condiciones son ficticias y se derivan de los datos de ejemplo de este navegador. No constituyen una oferta ni un contrato.
      </Notice>
      <Section title={company.name}>
        <dl className="divide-y divide-line">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6">
              <dt className="text-[13px] font-medium text-ink">{k}</dt>
              <dd className="text-sm text-ink-soft">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <p className="mt-8 text-sm text-ink-soft">
        ¿Necesitas condiciones distintas para un proyecto? Indícalo en tu{" "}
        <Link href="/empresas/cotizar" className="text-olive-deep underline underline-offset-4">
          próxima solicitud
        </Link>
        .
      </p>
      <AccessNotice className="mt-8" />
    </div>
  );
}
