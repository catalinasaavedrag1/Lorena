"use client";

import Link from "next/link";
import { Copy, Eye, EyeOff, ExternalLink, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { Product } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/feedback";
import { Menu } from "@/components/ui/overlay";
import { toast } from "@/components/ui/toast";
import { AVAILABILITY, COMMERCE_MODE_LABELS, PRICE_MODE } from "@/data/vocabulary";
import { ProductMedia } from "@/features/catalog/product-media";
import { ActiveBadge, AdminPage, DataTable, StatusBadge, type DataColumn, type DataFilter } from "@/features/admin/ui";
import { useDb } from "@/hooks/use-store";
import { formatCLP } from "@/lib/format";
import { deleteProduct, duplicateProduct, setProductActive, setProductsActive } from "@/services/admin/catalog";
import { categoryById, minPrice, productAvailability } from "@/services/catalog";

const stockOf = (p: Product) => p.variants.reduce((n, v) => n + v.stock, 0);
/** Disponibilidad para el panel: servicios y confecciones no dependen del stock. */
const adminAvailability = (p: Product) => (p.commerceMode === "service" ? "on_request" : p.commerceMode === "made_to_measure" ? "made_to_order" : productAvailability(p));

/** Listado de productos del catálogo con búsqueda, filtros y acciones. */
export function ProductList() {
  const db = useDb();
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const columns = useMemo<DataColumn<Product>[]>(
    () => [
      {
        id: "name",
        header: "Producto",
        primary: true,
        sortValue: (p) => p.name,
        cell: (p) => (
          <span className="flex items-center gap-2.5">
            <ProductMedia product={p} ratio="square" className="size-9 shrink-0 overflow-hidden rounded-xs bg-linen" />
            <span className="min-w-0">
              <span className="block truncate">{p.name}</span>
              <span className="block truncate text-[11.5px] font-normal text-ink-faint">{p.sku || "Sin SKU"}</span>
            </span>
          </span>
        ),
      },
      { id: "category", header: "Categoría", sortValue: (p) => categoryById(db, p.categoryId)?.name, cell: (p) => categoryById(db, p.categoryId)?.name ?? "—" },
      { id: "mode", header: "Modo comercial", hideOnMobile: true, sortValue: (p) => p.commerceMode, cell: (p) => COMMERCE_MODE_LABELS[p.commerceMode] },
      { id: "price", header: "Precio", align: "right", sortValue: (p) => (p.priceMode === "quote" ? null : minPrice(p)), cell: (p) => (p.priceMode === "quote" ? <span className="text-ink-soft">Cotización</span> : <span>{PRICE_MODE[p.priceMode].short && <span className="text-[11.5px] text-ink-faint">{p.priceMode === "fixed" ? "" : "desde "}</span>}{formatCLP(minPrice(p))}</span>) },
      { id: "stock", header: "Stock", align: "right", sortValue: (p) => (p.commerceMode === "direct" ? stockOf(p) : null), cell: (p) => (p.commerceMode === "direct" ? stockOf(p) : <span className="text-ink-faint">—</span>) },
      { id: "availability", header: "Disponibilidad", hideOnMobile: true, sortValue: (p) => adminAvailability(p), cell: (p) => <StatusBadge map={AVAILABILITY} value={adminAvailability(p)} dot={false} /> },
      { id: "active", header: "Estado", sortValue: (p) => p.active, cell: (p) => <ActiveBadge active={p.active} on="Publicado" off="Oculto" /> },
      {
        id: "actions",
        header: "Acciones",
        hideHeader: true,
        hideOnMobile: true,
        className: "w-10",
        cell: (p) => (
          <Menu
            label={`Acciones de ${p.name}`}
            trigger={
              <IconButton size="sm" label={`Acciones de ${p.name}`}>
                <MoreHorizontal />
              </IconButton>
            }
            items={[
              { label: "Editar", icon: <Pencil />, href: `/admin/productos/${p.id}` },
              { label: "Ver en la tienda", icon: <ExternalLink />, href: `/producto/${p.slug}` },
              {
                label: "Duplicar",
                icon: <Copy />,
                onSelect: () => {
                  const copy = duplicateProduct(p.id);
                  if (copy) toast({ title: "Producto duplicado", description: "La copia quedó oculta hasta que la publiques.", action: { label: "Editar copia", href: `/admin/productos/${copy.id}` } });
                },
              },
              {
                label: p.active ? "Ocultar de la tienda" : "Publicar en la tienda",
                icon: p.active ? <EyeOff /> : <Eye />,
                onSelect: () => {
                  setProductActive(p.id, !p.active);
                  toast({ title: p.active ? "Producto oculto" : "Producto publicado", description: p.name });
                },
              },
              "separator",
              { label: "Eliminar", icon: <Trash2 />, danger: true, onSelect: () => setToDelete(p) },
            ]}
          />
        ),
      },
    ],
    [db],
  );

  const filters = useMemo<DataFilter<Product>[]>(() => {
    const usedCats = [...new Set(db.products.map((p) => p.categoryId))].map((id) => categoryById(db, id)).filter(Boolean);
    return [
      { id: "category", label: "Categoría", kind: "select", options: usedCats.map((c) => ({ value: c!.id, label: c!.name })).sort((a, b) => a.label.localeCompare(b.label, "es")), predicate: (p, v) => p.categoryId === v || p.extraCategoryIds.includes(v) },
      { id: "mode", label: "Modo comercial", kind: "select", options: Object.entries(COMMERCE_MODE_LABELS).map(([value, label]) => ({ value, label })), predicate: (p, v) => p.commerceMode === v },
      { id: "price", label: "Precio", kind: "select", options: Object.entries(PRICE_MODE).map(([value, m]) => ({ value, label: m.label })), predicate: (p, v) => p.priceMode === v },
      { id: "status", label: "Estado", kind: "chips", options: [{ value: "on", label: "Publicados" }, { value: "off", label: "Ocultos" }], predicate: (p, v) => (v === "on" ? p.active : !p.active) },
      {
        id: "stock",
        label: "Stock",
        kind: "chips",
        options: [
          { value: "in_stock", label: "Disponible" },
          { value: "low_stock", label: "Bajo" },
          { value: "out_of_stock", label: "Sin stock" },
          { value: "made_to_order", label: "Bajo pedido" },
        ],
        predicate: (p, v) => (v === "made_to_order" ? p.commerceMode !== "direct" || p.variants.some((x) => x.madeToOrder) : p.commerceMode === "direct" && productAvailability(p) === v),
      },
    ];
  }, [db]);

  return (
    <AdminPage
      title="Productos"
      breadcrumbs={[{ label: "Catálogo" }, { label: "Productos" }]}
      description="Productos de compra directa, confecciones a medida y servicios. Los cambios se reflejan de inmediato en la tienda."
      actions={
        <Button asChild size="sm">
          <Link href="/admin/productos/nuevo">
            <Plus /> Nuevo producto
          </Link>
        </Button>
      }
    >
      <DataTable
        label="Productos"
        rows={db.products}
        columns={columns}
        getRowId={(p) => p.id}
        rowHref={(p) => `/admin/productos/${p.id}`}
        search={{ placeholder: "Buscar por nombre, SKU o descripción", text: (p) => `${p.name} ${p.sku} ${p.slug} ${p.shortDescription} ${p.variants.map((v) => v.sku).join(" ")}` }}
        filters={filters}
        initialSort={{ id: "name", dir: "asc" }}
        selectable
        bulkActions={(ids, clear) => (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 hover:bg-white/15"
              onClick={() => {
                setProductsActive(ids, true);
                toast({ title: `${ids.length} productos publicados` });
                clear();
              }}
            >
              <Eye /> Publicar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 hover:bg-white/15"
              onClick={() => {
                setProductsActive(ids, false);
                toast({ title: `${ids.length} productos ocultos` });
                clear();
              }}
            >
              <EyeOff /> Ocultar
            </Button>
          </>
        )}
        empty={
          <EmptyState
            title="Aún no hay productos"
            description="Crea el primero para que aparezca en la tienda."
            className="rounded-md border border-dashed border-line-strong"
            action={
              <Button asChild size="sm">
                <Link href="/admin/productos/nuevo">Nuevo producto</Link>
              </Button>
            }
          />
        }
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`¿Eliminar ${toDelete?.name ?? "producto"}?`}
        description="Se quitará del catálogo y de los productos relacionados, ambientes y contenidos. Los pedidos existentes conservan su copia. Si sólo quieres retirarlo de la tienda, ocúltalo."
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={() => {
          if (!toDelete) return;
          deleteProduct(toDelete.id);
          toast({ title: "Producto eliminado", description: toDelete.name });
        }}
      />
    </AdminPage>
  );
}
