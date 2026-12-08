"use client";

import Link from "next/link";
import { RefreshCcw } from "lucide-react";
import { useState } from "react";
import type { Quote } from "@/domain";
import { Button, buttonClass } from "@/components/ui/button";
import { EmptyState, Notice } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { QuantityStepper } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-store";
import { formatDate, plural } from "@/lib/format";
import { reorderSources, submitReorderRequest } from "@/services/b2b";
import { AccountPageHeader } from "@/features/account/ui";
import { AccessNotice, useCompanyAccount } from "./portal-shell";

type Source = ReturnType<typeof reorderSources>[number];

/** Solicitud de recompra a partir de una cotización aprobada o un pedido anterior. */
export function PortalReorder() {
  const { company, customer } = useCompanyAccount();
  const sources = useQuery((db) => (company ? reorderSources(db, company.id) : []), [company?.id]);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [sent, setSent] = useState<Quote | null>(null);
  if (!company || !customer) return null;
  const source = sources.find((s) => s.id === sourceId) ?? sources[0];
  return (
    <div>
      <AccountPageHeader title="Recompra" description="Repite ítems de una cotización aprobada o de un pedido anterior. Enviamos una nueva solicitud para confirmar precios, stock y plazos." />
      {sent && (
        <Notice
          tone="success"
          className="mb-8"
          title={`Solicitud de recompra ${sent.number} enviada`}
          action={
            <Link href={`/mi-cuenta/cotizaciones/${sent.id}`} className={buttonClass("secondary", "sm")}>
              Ver solicitud
            </Link>
          }
        >
          Te enviaremos un presupuesto actualizado (simulado). También aparece en Cotizaciones.
        </Notice>
      )}
      {!source ? (
        <EmptyState
          icon={<RefreshCcw />}
          title="Aún no hay compras para repetir"
          description="Cuando tengan cotizaciones aprobadas o pedidos, podrás volver a pedir sus ítems desde aquí."
          action={
            <Link href="/empresas/cotizar" className={buttonClass("primary")}>
              Solicitar cotización
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="max-w-md">
            <label htmlFor="reorder-source" className="mb-1.5 block text-[13px] font-medium text-ink">
              Repetir desde
            </label>
            <Select id="reorder-source" value={source.id} onChange={(e) => setSourceId(e.target.value)}>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} · {formatDate(s.date)} · {plural(s.lines.length, "ítem", "ítems")}
                </option>
              ))}
            </Select>
          </div>
          <ReorderForm
            key={source.id}
            source={source}
            onSubmit={async (lines, deliveryBy, comments) => {
              try {
                const q = await submitReorderRequest({ companyId: company.id, customerId: customer.id, sourceRef: source.label, lines, deliveryBy, comments });
                setSent(q);
                toast({ title: "Recompra solicitada", description: q.number, action: { label: "Ver solicitud", href: `/mi-cuenta/cotizaciones/${q.id}` } });
                return true;
              } catch {
                toast.error("No pudimos enviar la solicitud", "Revisa que al menos un ítem tenga cantidad.");
                return false;
              }
            }}
          />
        </div>
      )}
      <AccessNotice className="mt-10" />
    </div>
  );
}

function ReorderForm({ source, onSubmit }: { source: Source; onSubmit: (lines: Source["lines"], deliveryBy: string, comments: string) => Promise<boolean> }) {
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(source.lines.map((l) => [l.key, l.quantity])));
  const [deliveryBy, setDeliveryBy] = useState("");
  const [comments, setComments] = useState("");
  const [busy, setBusy] = useState(false);
  const selected = source.lines.filter((l) => (qty[l.key] ?? 0) > 0);
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!selected.length) return;
        setBusy(true);
        const ok = await onSubmit(
          selected.map((l) => ({ ...l, quantity: qty[l.key]! })),
          deliveryBy,
          comments,
        );
        setBusy(false);
        if (ok) setQty(Object.fromEntries(source.lines.map((l) => [l.key, l.quantity])));
      }}
      className="space-y-6"
    >
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-ink">Ítems y cantidades</legend>
        <ul className="divide-y divide-line border-y border-line">
          {source.lines.map((l) => (
            <li key={l.key} className="flex flex-wrap items-center justify-between gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">{l.title}</p>
                {l.summary.length > 0 && <p className="mt-0.5 truncate text-[13px] text-ink-soft">{l.summary.map((s) => `${s.label}: ${s.value}`).join(" · ")}</p>}
                <p className="text-[12px] text-ink-faint">Cantidad original: {l.quantity}</p>
              </div>
              <QuantityStepper size="sm" min={0} max={999} value={qty[l.key] ?? 0} onChange={(v) => setQty((s) => ({ ...s, [l.key]: v }))} label={`Cantidad de ${l.title}`} />
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12.5px] text-ink-soft">Deja en 0 los ítems que no quieras repetir.</p>
      </fieldset>
      <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
        <Field label="Fecha deseada" optional>
          {(a) => <Input {...a} type="date" value={deliveryBy} onChange={(e) => setDeliveryBy(e.target.value)} />}
        </Field>
        <Field label="Comentarios" optional className="sm:col-span-2">
          {(a) => <Textarea {...a} rows={3} maxLength={500} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Ej.: mismas telas y terminaciones; entregar en dos etapas." />}
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={busy} disabled={!selected.length}>
          Solicitar recompra ({plural(selected.length, "ítem", "ítems")})
        </Button>
        <p className="text-[12.5px] text-ink-soft">No se cobra nada: recibirás un presupuesto para aprobar.</p>
      </div>
    </form>
  );
}
