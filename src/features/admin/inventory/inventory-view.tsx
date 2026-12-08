"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Boxes, History, Ruler, Scissors, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import type { Fabric, FabricVariant, Product, ProductVariant } from "@/domain";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/disclosure";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Swatch } from "@/components/ui/misc";
import { AVAILABILITY } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { formatDate, formatDateTime, formatMeters } from "@/lib/format";
import { fabricVariantAvailability, productVariantAvailability, stockAlerts, variantStock } from "@/services/inventory";
import { variantLabel } from "@/services/catalog";
import { inventoryMovements } from "@/services/admin/inventory";
import { AdminPage, DataTable, type DataColumn, type DataFilter, StatTile, StatusBadge } from "@/features/admin/ui";
import { FabricStockSheet, ProductStockDialog, ReleaseReservationDialog } from "./inventory-dialogs";

/** Disponibilidad de telas expresada en metros (no "unidades"). */
const FABRIC_AVAILABILITY = {
  ...AVAILABILITY,
  low_stock: { label: "Bajo reorden", tone: "warning" as const },
  out_of_stock: { label: "Sin metros disponibles", tone: "danger" as const },
};

const TABS = ["productos", "telas", "reservas", "alertas", "movimientos"] as const;
type Tab = (typeof TABS)[number];

/** Inventario: unidades de productos y metros de tela (rollos, retazos y reservas). */
export function InventoryView() {
  const db = useDb();
  const router = useRouter();
  const params = useSearchParams();
  const tab = (TABS.includes(params.get("tab") as Tab) ? params.get("tab") : "productos") as Tab;
  const alerts = stockAlerts(db);
  const [productTarget, setProductTarget] = useState<{ productId: string; variantId: string } | null>(null);
  const [fabricTarget, setFabricTarget] = useState<{ fabricId: string; variantId: string } | null>(null);

  const setTab = (t: string) => {
    const next = new URLSearchParams(params.toString());
    if (t === "productos") next.delete("tab");
    else next.set("tab", t);
    router.replace(`/admin/inventario${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const totalMeters = db.fabricRolls.reduce((s, r) => s + r.remainingM, 0);
  const reservedMeters = db.reservations.reduce((s, r) => s + r.meters, 0);
  const units = db.products.filter((p) => p.commerceMode === "direct").reduce((s, p) => s + p.variants.reduce((t, v) => t + (v.madeToOrder ? 0 : v.stock), 0), 0);

  return (
    <AdminPage
      title="Inventario"
      breadcrumbs={[{ label: "Inventario" }]}
      description="Los productos se controlan en unidades (un). Las telas, en metros (m) distribuidos en rollos y retazos; lo disponible es lo físico menos lo reservado para órdenes de trabajo."
    >
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Unidades en bodega" value={units.toLocaleString("es-CL")} hint="Productos de compra directa" icon={<Boxes />} />
        <StatTile label="Metros de tela" value={formatMeters(Math.round(totalMeters))} hint={`${db.fabricRolls.filter((r) => !r.isRemnant).length} rollos · ${db.fabricRolls.filter((r) => r.isRemnant).length} retazos`} icon={<Ruler />} />
        <StatTile label="Metros reservados" value={formatMeters(Math.round(reservedMeters * 10) / 10)} hint={`${db.reservations.length} reservas activas`} icon={<Scissors />} />
        <StatTile label="Alertas de stock" value={alerts.length} icon={<AlertTriangle />} status={alerts.some((a) => a.severity === "agotado") ? { tone: "danger", label: `${alerts.filter((a) => a.severity === "agotado").length} agotados` } : alerts.length ? { tone: "warning", label: "Bajo el punto de reorden" } : { tone: "success", label: "Sin alertas" }} />
      </div>

      <Tabs
        value={tab}
        onValueChange={setTab}
        tabs={[
          { id: "productos", label: "Productos (unidades)", content: <ProductsTab onAdjust={setProductTarget} /> },
          { id: "telas", label: "Telas (metros)", content: <FabricsTab onManage={setFabricTarget} /> },
          { id: "reservas", label: `Reservas (${db.reservations.length})`, content: <ReservationsTab /> },
          { id: "alertas", label: `Alertas (${alerts.length})`, content: <AlertsTab onProduct={setProductTarget} onFabric={setFabricTarget} /> },
          { id: "movimientos", label: "Movimientos", content: <MovementsTab /> },
        ]}
      />
      <ProductStockDialog target={productTarget} onClose={() => setProductTarget(null)} />
      <FabricStockSheet target={fabricTarget} onClose={() => setFabricTarget(null)} />
    </AdminPage>
  );
}

interface ProductRow {
  product: Product;
  variant: ProductVariant;
  label: string;
  availability: ReturnType<typeof productVariantAvailability>;
}

function ProductsTab({ onAdjust }: { onAdjust: (t: { productId: string; variantId: string }) => void }) {
  const db = useDb();
  const rows = useMemo<ProductRow[]>(
    () => db.products.filter((p) => p.commerceMode === "direct").flatMap((product) => product.variants.map((variant) => ({ product, variant, label: variantLabel(db, product, variant), availability: productVariantAvailability(product, variant) }))),
    [db],
  );
  const columns: DataColumn<ProductRow>[] = [
    { id: "producto", header: "Producto", primary: true, cell: (r) => r.product.name, sortValue: (r) => r.product.name },
    { id: "variante", header: "Variante", cell: (r) => r.label || "—", sortValue: (r) => r.label },
    { id: "sku", header: "SKU", className: "font-mono text-[12px] whitespace-nowrap", cell: (r) => r.variant.sku, sortValue: (r) => r.variant.sku, hideOnMobile: true },
    { id: "stock", header: "Stock (un)", align: "right", cell: (r) => (r.variant.madeToOrder ? <span className="text-ink-faint">bajo pedido</span> : r.variant.stock), sortValue: (r) => (r.variant.madeToOrder ? null : r.variant.stock) },
    { id: "reorden", header: "Reorden (un)", align: "right", cell: (r) => r.variant.reorderPoint, sortValue: (r) => r.variant.reorderPoint, hideOnMobile: true },
    { id: "estado", header: "Disponibilidad", cell: (r) => <StatusBadge map={AVAILABILITY} value={r.availability} />, sortValue: (r) => r.availability },
    {
      id: "acciones",
      header: "Acciones",
      hideHeader: true,
      align: "right",
      cell: (r) => (
        <Button size="sm" variant="ghost" onClick={() => onAdjust({ productId: r.product.id, variantId: r.variant.id })} aria-label={`Ajustar stock de ${r.product.name} ${r.label}`}>
          <SlidersHorizontal aria-hidden /> Ajustar
        </Button>
      ),
    },
  ];
  const filters: DataFilter<ProductRow>[] = [
    { id: "estado", label: "Disponibilidad", options: (["in_stock", "low_stock", "out_of_stock", "made_to_order"] as const).map((a) => ({ value: a, label: AVAILABILITY[a].label })), predicate: (r, v) => r.availability === v },
    { id: "categoria", label: "Categoría", options: [...new Set(rows.map((r) => r.product.categoryId))].map((id) => ({ value: id, label: db.categories.find((c) => c.id === id)?.name ?? id })), predicate: (r, v) => r.product.categoryId === v },
  ];
  return (
    <DataTable
      label="Stock de productos por variante"
      rows={rows}
      columns={columns}
      getRowId={(r) => r.variant.id}
      search={{ placeholder: "Producto o SKU", text: (r) => `${r.product.name} ${r.variant.sku} ${r.label}` }}
      filters={filters}
      initialSort={{ id: "stock", dir: "asc" }}
      empty={<EmptyState icon={<Boxes />} title="Sin productos de compra directa" />}
    />
  );
}

interface FabricRow {
  fabric: Fabric;
  variant: FabricVariant;
  stock: ReturnType<typeof variantStock>;
  availability: ReturnType<typeof fabricVariantAvailability>;
}

function FabricsTab({ onManage }: { onManage: (t: { fabricId: string; variantId: string }) => void }) {
  const db = useDb();
  const rows = useMemo<FabricRow[]>(() => db.fabrics.flatMap((fabric) => fabric.variants.map((variant) => ({ fabric, variant, stock: variantStock(db, variant.id), availability: fabricVariantAvailability(db, fabric, variant) }))), [db]);
  const columns: DataColumn<FabricRow>[] = [
    {
      id: "tela",
      header: "Tela · color",
      primary: true,
      cell: (r) => (
        <span className="inline-flex items-center gap-2">
          <Swatch hex={r.variant.hex} accentHex={r.variant.accentHex} label={r.variant.name} size="sm" />
          <span>
            {r.fabric.name} · {r.variant.name}
            <span className="block text-[11.5px] font-normal text-ink-soft">{r.fabric.code}</span>
          </span>
        </span>
      ),
      sortValue: (r) => `${r.fabric.name} ${r.variant.name}`,
    },
    { id: "rollos", header: "Rollos", align: "right", cell: (r) => r.stock.rolls, sortValue: (r) => r.stock.rolls },
    { id: "retazos", header: "Retazos", align: "right", cell: (r) => r.stock.remnants, sortValue: (r) => r.stock.remnants, hideOnMobile: true },
    { id: "fisico", header: "Físico (m)", align: "right", cell: (r) => formatMeters(r.stock.total), sortValue: (r) => r.stock.total },
    { id: "reservado", header: "Reservado (m)", align: "right", cell: (r) => (r.stock.reserved ? formatMeters(r.stock.reserved) : <span className="text-ink-faint">—</span>), sortValue: (r) => r.stock.reserved },
    { id: "disponible", header: "Disponible (m)", align: "right", cell: (r) => <span className="font-medium">{formatMeters(r.stock.available)}</span>, sortValue: (r) => r.stock.available },
    { id: "reorden", header: "Reorden (m)", align: "right", cell: (r) => formatMeters(r.fabric.reorderPointM), sortValue: (r) => r.fabric.reorderPointM, hideOnMobile: true },
    { id: "estado", header: "Estado", cell: (r) => <StatusBadge map={FABRIC_AVAILABILITY} value={r.availability} />, sortValue: (r) => r.availability },
    {
      id: "acciones",
      header: "Acciones",
      hideHeader: true,
      align: "right",
      cell: (r) => (
        <Button size="sm" variant="ghost" onClick={() => onManage({ fabricId: r.fabric.id, variantId: r.variant.id })} aria-label={`Gestionar rollos de ${r.fabric.name} ${r.variant.name}`}>
          Rollos
        </Button>
      ),
    },
  ];
  const filters: DataFilter<FabricRow>[] = [
    { id: "estado", label: "Estado", options: (["in_stock", "low_stock", "out_of_stock", "on_request"] as const).map((a) => ({ value: a, label: FABRIC_AVAILABILITY[a].label })), predicate: (r, v) => r.availability === v },
    { id: "reservas", label: "Reservas", options: [{ value: "si", label: "Con reservas" }, { value: "retazos", label: "Con retazos" }], predicate: (r, v) => (v === "si" ? r.stock.reserved > 0 : r.stock.remnants > 0) },
  ];
  return (
    <DataTable
      label="Stock de telas por color"
      rows={rows}
      columns={columns}
      getRowId={(r) => r.variant.id}
      search={{ placeholder: "Tela, código o color", text: (r) => `${r.fabric.name} ${r.fabric.code} ${r.variant.name}` }}
      filters={filters}
      initialSort={{ id: "disponible", dir: "asc" }}
      empty={<EmptyState icon={<Ruler />} title="Sin telas registradas" />}
    />
  );
}

function ReservationsTab() {
  const db = useDb();
  const [releasing, setReleasing] = useState<string | null>(null);
  const rows = [...db.reservations].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  type R = (typeof rows)[number];
  const fabricOf = (r: R) => db.fabrics.find((f) => f.id === r.fabricId);
  const columns: DataColumn<R>[] = [
    {
      id: "tela",
      header: "Tela · color",
      primary: true,
      cell: (r) => {
        const f = fabricOf(r);
        const v = f?.variants.find((x) => x.id === r.variantId);
        return `${f?.name ?? r.fabricId} · ${v?.name ?? r.variantId}`;
      },
      sortValue: (r) => fabricOf(r)?.name,
    },
    { id: "metros", header: "Metros", align: "right", cell: (r) => formatMeters(r.meters), sortValue: (r) => r.meters },
    {
      id: "ot",
      header: "Orden de trabajo",
      cell: (r) => {
        const wo = db.workOrders.find((w) => w.id === r.workOrderId);
        return wo ? (
          <Link href={`/admin/produccion/${wo.id}`} className="underline underline-offset-4">
            {wo.number}
          </Link>
        ) : (
          "—"
        );
      },
    },
    {
      id: "cotizacion",
      header: "Cotización",
      cell: (r) => {
        const q = db.quotes.find((x) => x.id === r.quoteId);
        return q ? (
          <Link href={`/admin/cotizaciones/${q.id}`} className="underline underline-offset-4">
            {q.number}
          </Link>
        ) : (
          "—"
        );
      },
      hideOnMobile: true,
    },
    { id: "fecha", header: "Fecha", cell: (r) => formatDate(r.createdAt), sortValue: (r) => r.createdAt },
    { id: "nota", header: "Nota", cell: (r) => <span className="text-ink-soft">{r.note}</span>, hideOnMobile: true },
    {
      id: "acciones",
      header: "Acciones",
      hideHeader: true,
      align: "right",
      cell: (r) => (
        <Button size="sm" variant="ghost" onClick={() => setReleasing(r.id)}>
          Liberar
        </Button>
      ),
    },
  ];
  return (
    <>
      <DataTable
        label="Reservas de tela"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.id}
        search={{ placeholder: "Tela, OT o nota", text: (r) => `${fabricOf(r)?.name ?? ""} ${db.workOrders.find((w) => w.id === r.workOrderId)?.number ?? ""} ${r.note}` }}
        empty={<EmptyState icon={<Scissors />} title="Sin reservas activas" description="Las reservas se crean al generar órdenes de trabajo con tela del catálogo y se consumen al cortar o tapizar." className="rounded-md border border-dashed border-line-strong py-10" />}
      />
      <p className="mt-3 text-[12.5px] text-ink-soft">Liberar una reserva devuelve los metros a «disponible» sin descontarlos de los rollos. Al pasar una orden a corte o tapicería, la reserva se consume automáticamente.</p>
      <ReleaseReservationDialog id={releasing} onClose={() => setReleasing(null)} />
    </>
  );
}

function AlertsTab({ onProduct, onFabric }: { onProduct: (t: { productId: string; variantId: string }) => void; onFabric: (t: { fabricId: string; variantId: string }) => void }) {
  const db = useDb();
  const alerts = stockAlerts(db);
  if (!alerts.length) return <EmptyState icon={<AlertTriangle />} title="Sin alertas" description="Todo el inventario está sobre su punto de reorden." />;
  return (
    <ul className="divide-y divide-line rounded-md border border-line bg-surface">
      {alerts.map((a) => (
        <li key={`${a.kind}-${a.variantId}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
              {a.name} · {a.variantName}
              <Badge tone={a.severity === "agotado" ? "danger" : "warning"}>{a.severity === "agotado" ? "Agotado" : "Stock bajo"}</Badge>
              <Badge>{a.kind === "fabric" ? "Tela · metros" : "Producto · unidades"}</Badge>
            </p>
            <p className="text-[13px] text-ink-soft">
              Disponible {a.unit === "m" ? formatMeters(a.available) : `${a.available} un`} · punto de reorden {a.unit === "m" ? formatMeters(a.threshold) : `${a.threshold} un`}
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => (a.kind === "fabric" ? onFabric({ fabricId: a.id, variantId: a.variantId }) : onProduct({ productId: a.id, variantId: a.variantId }))}>
            {a.kind === "fabric" ? "Agregar rollo / ajustar" : "Ajustar stock"}
          </Button>
        </li>
      ))}
    </ul>
  );
}

function MovementsTab() {
  const db = useDb();
  const moves = inventoryMovements(db);
  if (!moves.length) return <EmptyState icon={<History />} title="Sin movimientos registrados" description="Los ajustes de stock, ingresos de rollos, retazos y reservas hechos desde este panel quedarán registrados aquí." />;
  return (
    <ol className="divide-y divide-line rounded-md border border-line bg-surface">
      {moves.map((m) => (
        <li key={m.id} className="px-4 py-2.5">
          <p className="text-sm">
            <span className="font-medium">{m.kind}</span> · <span className="text-ink-soft">{formatDateTime(m.at)}</span>
          </p>
          <p className="text-[13px] text-ink-soft">{m.detail}</p>
        </li>
      ))}
    </ol>
  );
}
