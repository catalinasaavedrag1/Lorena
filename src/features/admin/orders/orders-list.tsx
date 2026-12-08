"use client";

import { useSearchParams } from "next/navigation";
import { ClipboardList, PackageCheck, Scissors, Truck, Wallet } from "lucide-react";
import { useMemo } from "react";
import type { Order, OrderStatus } from "@/domain";
import { EmptyState } from "@/components/ui/feedback";
import { DELIVERY_LABELS, ORDER_STATUS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { formatCLP, formatDate } from "@/lib/format";
import { AdminPage, DataTable, type DataColumn, type DataFilter, StatTile, StatusBadge } from "@/features/admin/ui";
import { dayDiff, useTodayIso } from "../agenda/dates";
import { PAYMENT_STATUS, orderKinds } from "./order-utils";

interface Row {
  order: Order;
  customer: string;
  kinds: ReturnType<typeof orderKinds>;
  ageDays: number | null;
}

const KIND_LABELS: Record<Row["kinds"][number], string> = { productos: "Productos", confeccion: "Confección a medida", cotizacion: "Abono de cotización", telas: "Telas por metro", muestras: "Muestras" };
const STATUS_ORDER = Object.keys(ORDER_STATUS) as OrderStatus[];

/** Lista de pedidos con filtros de estado, pago, entrega, tipo y fecha. */
export function OrdersList() {
  const db = useDb();
  const today = useTodayIso();
  const params = useSearchParams();
  const initialStatus = params.get("estado");

  const rows = useMemo<Row[]>(
    () =>
      db.orders.map((order) => ({
        order,
        customer: order.customer.name,
        kinds: orderKinds(order),
        ageDays: today ? dayDiff(order.createdAt.slice(0, 10), today) : null,
      })),
    [db.orders, today],
  );

  const open = db.orders.filter((o) => o.status !== "entregado" && o.status !== "cancelado");
  const balance = db.orders.filter((o) => o.status !== "cancelado").reduce((s, o) => s + o.payment.balanceDue, 0);

  const columns: DataColumn<Row>[] = [
    { id: "numero", header: "Pedido", primary: true, className: "whitespace-nowrap", cell: (r) => r.order.number, sortValue: (r) => r.order.number },
    { id: "fecha", header: "Fecha", className: "whitespace-nowrap", cell: (r) => formatDate(r.order.createdAt), sortValue: (r) => r.order.createdAt },
    { id: "cliente", header: "Cliente", cell: (r) => r.customer, sortValue: (r) => r.customer },
    { id: "contenido", header: "Contenido", cell: (r) => <span className="text-ink-soft">{r.kinds.map((k) => KIND_LABELS[k]).join(", ")}</span>, hideOnMobile: true },
    { id: "entrega", header: "Entrega", className: "whitespace-nowrap", cell: (r) => (r.order.delivery.method === "retiro" ? "Retiro" : `Despacho · ${r.order.delivery.comuna ?? ""}`), sortValue: (r) => r.order.delivery.method, hideOnMobile: true },
    { id: "pago", header: "Pago", cell: (r) => <StatusBadge map={PAYMENT_STATUS} value={r.order.payment.status} />, sortValue: (r) => r.order.payment.status },
    { id: "estado", header: "Estado", cell: (r) => <StatusBadge map={ORDER_STATUS} value={r.order.status} />, sortValue: (r) => STATUS_ORDER.indexOf(r.order.status) },
    { id: "total", header: "Total", align: "right", cell: (r) => formatCLP(r.order.totals.total), sortValue: (r) => r.order.totals.total },
    { id: "saldo", header: "Saldo", align: "right", cell: (r) => (r.order.payment.balanceDue ? <span className="text-warning">{formatCLP(r.order.payment.balanceDue)}</span> : <span className="text-ink-faint">—</span>), sortValue: (r) => r.order.payment.balanceDue, hideOnMobile: true },
  ];

  const filters: DataFilter<Row>[] = [
    { id: "estado", label: "Estado", options: STATUS_ORDER.map((s) => ({ value: s, label: ORDER_STATUS[s].label })), predicate: (r, v) => r.order.status === v },
    { id: "pago", label: "Pago", options: Object.entries(PAYMENT_STATUS).map(([value, s]) => ({ value, label: s.label })), predicate: (r, v) => r.order.payment.status === v },
    { id: "entrega", label: "Entrega", options: Object.entries(DELIVERY_LABELS).map(([value, label]) => ({ value, label })), predicate: (r, v) => r.order.delivery.method === v },
    { id: "tipo", label: "Contenido", options: Object.entries(KIND_LABELS).map(([value, label]) => ({ value, label })), predicate: (r, v) => r.kinds.includes(v as Row["kinds"][number]) },
    {
      id: "fecha",
      label: "Fecha",
      options: [
        { value: "1", label: "Hoy y ayer" },
        { value: "7", label: "Últimos 7 días" },
        { value: "30", label: "Últimos 30 días" },
        { value: "90", label: "Últimos 90 días" },
      ],
      predicate: (r, v) => r.ageDays == null || r.ageDays <= Number(v),
    },
  ];

  return (
    <AdminPage title="Pedidos" breadcrumbs={[{ label: "Pedidos" }]} description="Compras de la tienda, abonos de cotizaciones, confecciones a medida y solicitudes de muestras. Pagos simulados.">
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Por preparar" value={db.orders.filter((o) => o.status === "pagado" || o.status === "en_preparacion").length} icon={<ClipboardList />} hint="Pagados o en preparación" />
        <StatTile label="En confección" value={db.orders.filter((o) => o.status === "en_confeccion").length} icon={<Scissors />} />
        <StatTile label="Despachados / para retiro" value={db.orders.filter((o) => o.status === "despachado" || o.status === "listo_retiro").length} icon={<Truck />} hint={`${open.length} pedidos abiertos`} />
        <StatTile label="Saldos por cobrar" value={formatCLP(balance)} icon={<Wallet />} hint="Contra entrega" />
      </div>
      <DataTable
        label="Pedidos"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.order.id}
        rowHref={(r) => `/admin/pedidos/${r.order.id}`}
        search={{ placeholder: "N.º de pedido, cliente, correo o RUT", text: (r) => `${r.order.number} ${r.customer} ${r.order.customer.email} ${r.order.customer.rut ?? ""} ${r.order.document.rut ?? ""}` }}
        filters={filters}
        initialFilters={initialStatus && initialStatus in ORDER_STATUS ? { estado: [initialStatus] } : undefined}
        initialSort={{ id: "fecha", dir: "desc" }}
        empty={<EmptyState icon={<PackageCheck />} title="Aún no hay pedidos" description="Los pedidos se crean al finalizar el checkout simulado de la tienda." />}
      />
    </AdminPage>
  );
}
