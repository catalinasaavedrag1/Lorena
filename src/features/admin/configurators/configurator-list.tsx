"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useMemo } from "react";
import type { ConfiguratorSchema } from "@/domain";
import { Switch } from "@/components/ui/choice";
import { toast } from "@/components/ui/toast";
import { AdminPage, DataTable, type DataColumn } from "@/features/admin/ui";
import { useDb } from "@/hooks/use-store";
import { formatDate, formatDays } from "@/lib/format";
import { setConfiguratorActive } from "@/services/admin/catalog";
import { configuratorPath } from "@/services/catalog";

/** Listado de configuradores a medida. */
export function ConfiguratorList() {
  const db = useDb();
  const columns = useMemo<DataColumn<ConfiguratorSchema>[]>(
    () => [
      {
        id: "name",
        header: "Configurador",
        primary: true,
        sortValue: (c) => c.name,
        cell: (c) => (
          <span>
            <span className="block">{c.name}</span>
            <span className="block text-[11.5px] font-normal text-ink-faint">{c.tagline}</span>
          </span>
        ),
      },
      { id: "steps", header: "Pasos", align: "right", sortValue: (c) => c.steps.length, cell: (c) => c.steps.length },
      { id: "fields", header: "Campos", align: "right", hideOnMobile: true, sortValue: (c) => c.steps.reduce((n, s) => n + s.fields.length, 0), cell: (c) => c.steps.reduce((n, s) => n + s.fields.length, 0) },
      { id: "triggers", header: "Disparadores", align: "right", hideOnMobile: true, cell: (c) => c.quoteTriggers.length },
      { id: "lead", header: "Plazo", hideOnMobile: true, cell: (c) => formatDays(c.leadTime) },
      { id: "version", header: "Versión", align: "right", sortValue: (c) => c.version, cell: (c) => `v${c.version}` },
      { id: "updated", header: "Actualizado", hideOnMobile: true, sortValue: (c) => c.updatedAt, cell: (c) => formatDate(c.updatedAt) },
      {
        id: "active",
        header: "Activo",
        sortValue: (c) => c.active,
        cell: (c) => (
          <span data-row-ignore className="inline-flex">
            <Switch
              checked={c.active}
              onCheckedChange={(on) => {
                setConfiguratorActive(c.id, on);
                toast({ title: on ? "Configurador activado" : "Configurador desactivado", description: c.name });
              }}
              label={<span className="sr-only">{c.active ? `Desactivar ${c.name}` : `Activar ${c.name}`}</span>}
            />
          </span>
        ),
      },
      {
        id: "try",
        header: "Probar",
        hideHeader: true,
        cell: (c) => (
          <Link href={configuratorPath(db, c.id)} className="inline-flex items-center gap-1 text-[12.5px] text-olive-deep underline-offset-4 hover:underline">
            <ExternalLink className="size-3.5" aria-hidden /> Probar en la tienda
          </Link>
        ),
      },
    ],
    [db],
  );
  return (
    <AdminPage
      title="Configuradores"
      breadcrumbs={[{ label: "Catálogo" }, { label: "Configuradores" }]}
      description="Esquemas de los configuradores a medida y del cotizador de tapicería: pasos, campos, opciones y disparadores de cotización. Los cálculos de consumo y mano de obra se ajustan en Precios."
    >
      <DataTable label="Configuradores" rows={db.configurators} columns={columns} getRowId={(c) => c.id} rowHref={(c) => `/admin/configuradores/${c.id}`} pageSize={0} />
    </AdminPage>
  );
}
