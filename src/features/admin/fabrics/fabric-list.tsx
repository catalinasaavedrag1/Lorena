"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useMemo } from "react";
import type { Fabric } from "@/domain";
import { FabricSwatchArt } from "@/components/art/product-art";
import { MediaImage } from "@/components/art/media-image";
import { Button } from "@/components/ui/button";
import { AVAILABILITY, TEXTURE_LABELS } from "@/data/vocabulary";
import { ActiveBadge, AdminPage, DataTable, StatusBadge, type DataColumn, type DataFilter } from "@/features/admin/ui";
import { useDb } from "@/hooks/use-store";
import { formatCLP, formatMeters } from "@/lib/format";
import { applicationName, materialOf } from "@/services/fabrics";
import { fabricAvailability, fabricStock } from "@/services/inventory";

/** Miniatura de tela (foto o muestra ilustrada). */
export function FabricThumb({ fabric, className = "size-9" }: { fabric: Fabric; className?: string }) {
  const v = fabric.variants[0];
  return (
    <span className={`block shrink-0 overflow-hidden rounded-xs bg-linen ${className}`}>
      {fabric.photos[0] ? <MediaImage mediaRef={fabric.photos[0]} alt="" className="h-full w-full" /> : v ? <FabricSwatchArt hex={v.hex} accentHex={v.accentHex} pattern={fabric.pattern} texture={fabric.texture} folded={false} /> : null}
    </span>
  );
}

/** Catálogo maestro de telas. */
export function FabricList() {
  const db = useDb();
  const columns = useMemo<DataColumn<Fabric>[]>(
    () => [
      {
        id: "name",
        header: "Tela",
        primary: true,
        sortValue: (f) => f.name,
        cell: (f) => (
          <span className="flex items-center gap-2.5">
            <FabricThumb fabric={f} />
            <span className="min-w-0">
              <span className="block truncate">{f.name}</span>
              <span className="block font-mono text-[11.5px] font-normal text-ink-faint">{f.code}</span>
            </span>
          </span>
        ),
      },
      { id: "material", header: "Material", sortValue: (f) => materialOf(db, f)?.name, cell: (f) => materialOf(db, f)?.name ?? "—" },
      { id: "texture", header: "Textura", hideOnMobile: true, sortValue: (f) => TEXTURE_LABELS[f.texture], cell: (f) => TEXTURE_LABELS[f.texture] },
      {
        id: "colors",
        header: "Colores",
        hideOnMobile: true,
        sortValue: (f) => f.variants.length,
        cell: (f) => (
          <span className="flex items-center gap-0.5" role="img" aria-label={`${f.variants.length} colores: ${f.variants.map((v) => v.name).join(", ")}`}>
            {f.variants.slice(0, 7).map((v) => (
              <span key={v.id} className="size-3.5 rounded-full border border-ink/10" style={{ background: v.hex }} title={v.name} aria-hidden />
            ))}
            {f.variants.length > 7 && <span className="ml-1 text-[11.5px] text-ink-faint">+{f.variants.length - 7}</span>}
          </span>
        ),
      },
      { id: "price", header: "Precio / m", align: "right", sortValue: (f) => f.pricePerMeter, cell: (f) => formatCLP(f.pricePerMeter) },
      { id: "stock", header: "Disponible", align: "right", sortValue: (f) => fabricStock(db, f).available, cell: (f) => formatMeters(fabricStock(db, f).available) },
      { id: "availability", header: "Stock", hideOnMobile: true, sortValue: (f) => fabricAvailability(db, f), cell: (f) => <StatusBadge map={AVAILABILITY} value={fabricAvailability(db, f)} dot={false} /> },
      { id: "active", header: "Estado", sortValue: (f) => f.active, cell: (f) => <ActiveBadge active={f.active} on="Publicada" off="Oculta" /> },
    ],
    [db],
  );
  const filters = useMemo<DataFilter<Fabric>[]>(
    () => [
      { id: "material", label: "Material", kind: "select", options: db.materials.map((m) => ({ value: m.id, label: m.name })), predicate: (f, v) => f.materialId === v },
      { id: "texture", label: "Textura", kind: "select", options: Object.entries(TEXTURE_LABELS).map(([value, label]) => ({ value, label })), predicate: (f, v) => f.texture === v },
      { id: "app", label: "Uso", kind: "select", options: db.fabricApplications.map((a) => ({ value: a.id, label: applicationName(db, a.id) })), predicate: (f, v) => f.applications.includes(v as Fabric["applications"][number]) },
      { id: "status", label: "Estado", kind: "chips", options: [{ value: "on", label: "Publicadas" }, { value: "off", label: "Ocultas" }], predicate: (f, v) => (v === "on" ? f.active : !f.active) },
      { id: "stock", label: "Stock", kind: "chips", options: [{ value: "low_stock", label: "Bajo" }, { value: "out_of_stock", label: "Sin stock" }], predicate: (f, v) => fabricAvailability(db, f) === v },
    ],
    [db],
  );
  return (
    <AdminPage
      title="Telas"
      breadcrumbs={[{ label: "Catálogo" }, { label: "Telas" }]}
      description="Catálogo maestro de telas: alimenta la tienda, los configuradores a medida, las muestras y la tapicería. Precios por metro con IVA."
      actions={
        <Button asChild size="sm">
          <Link href="/admin/telas/nueva">
            <Plus /> Nueva tela
          </Link>
        </Button>
      }
    >
      <DataTable
        label="Telas"
        rows={db.fabrics}
        columns={columns}
        getRowId={(f) => f.id}
        rowHref={(f) => `/admin/telas/${f.id}`}
        search={{ placeholder: "Buscar por nombre, código, color o composición", text: (f) => `${f.name} ${f.code} ${f.composition} ${f.variants.map((v) => v.name).join(" ")}` }}
        filters={filters}
        initialSort={{ id: "name", dir: "asc" }}
      />
    </AdminPage>
  );
}
