"use client";

import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { isoDay } from "@/lib/dates";
import { appointmentsOf } from "@/services/agenda";
import { AppointmentItem } from "@/features/tracking/appointment-item";
import { AccountPageHeader, Section } from "./ui";
import { useNow } from "@/hooks/use-now";

export function AppointmentsPage() {
  const customer = useCurrentCustomer();
  const now = useNow();
  const data = useQuery(
    (db) =>
      appointmentsOf(db, customer?.id).map((a) => {
        const wo = a.workOrderId ? db.workOrders.find((w) => w.id === a.workOrderId) : undefined;
        const quoteId = a.quoteId ?? wo?.quoteId;
        const orderId = a.orderId ?? wo?.orderId;
        return { a, quote: quoteId ? db.quotes.find((q) => q.id === quoteId) : undefined, order: orderId ? db.orders.find((o) => o.id === orderId) : undefined };
      }),
    [customer?.id],
  );
  if (!customer) return null;
  if (!now) return <Skeleton className="h-64 w-full" />;
  const today = isoDay(now);
  const upcoming = data.filter(({ a }) => a.date >= today && a.status !== "cancelada" && a.status !== "realizada");
  const past = data.filter((x) => !upcoming.includes(x)).reverse();
  const row = ({ a, quote, order }: (typeof data)[number]) => (
    <li key={a.id} className="py-4">
      <AppointmentItem appointment={a} />
      {(quote || order) && (
        <p className="mt-2 pl-16 text-[13px] text-ink-soft">
          Relacionada con{" "}
          {quote && (
            <Link href={`/mi-cuenta/cotizaciones/${quote.id}`} className="text-olive-deep underline underline-offset-4">
              cotización {quote.number}
            </Link>
          )}
          {quote && order && " y "}
          {order && (
            <Link href={`/mi-cuenta/pedidos/${order.id}`} className="text-olive-deep underline underline-offset-4">
              pedido {order.number}
            </Link>
          )}
        </p>
      )}
    </li>
  );
  return (
    <div>
      <AccountPageHeader title="Mis citas" description="Visitas técnicas, toma de medidas, retiros, entregas e instalaciones. Puedes reagendar las citas pendientes." />
      {data.length === 0 ? (
        <EmptyState icon={<CalendarDays />} title="No tienes citas" description="Cuando coordinemos una visita, retiro o instalación, aparecerá aquí." />
      ) : (
        <>
          <Section title="Próximas" id="proximas">
            {upcoming.length ? <ul className="divide-y divide-line">{upcoming.map(row)}</ul> : <p className="text-sm text-ink-soft">No tienes citas próximas.</p>}
          </Section>
          {past.length > 0 && (
            <Section title="Anteriores y canceladas" id="anteriores">
              <ul className="divide-y divide-line opacity-80">{past.map(row)}</ul>
            </Section>
          )}
        </>
      )}
    </div>
  );
}
