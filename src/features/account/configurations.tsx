"use client";

import Link from "next/link";
import { SlidersHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ConfigurationStatus, ConfiguratorId, FabricChoice, ProductConfiguration } from "@/domain";
import { ProductArt } from "@/components/art/product-art";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import type { Tone } from "@/data/vocabulary";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { formatCLP, formatDate } from "@/lib/format";
import { configuratorPath } from "@/services/catalog";
import { configurationsOf, deleteConfiguration } from "@/services/configurations";
import { fabricVariant } from "@/services/fabrics";
import { AccountPageHeader } from "./ui";

export const CONFIG_RENDER: Record<ConfiguratorId, string> = { cortinas: "curtain", manteles: "tablecloth", sabanas: "bed-set", fundas: "sofa-cover", cojines: "cushion", tapiceria: "armchair" };

const STATUS: Record<ConfigurationStatus, { label: string; tone: Tone }> = {
  draft: { label: "Borrador", tone: "neutral" },
  saved: { label: "Guardada", tone: "info" },
  in_cart: { label: "En el carro", tone: "accent" },
  quoted: { label: "Cotizada", tone: "olive" },
  ordered: { label: "Pedida", tone: "success" },
};

export function ConfigurationsPage() {
  const customer = useCurrentCustomer();
  const rows = useQuery(
    (db) =>
      configurationsOf(db, customer?.id).map((c) => {
        const choice = (c.items[0]?.fabric ?? c.shared.fabric) as FabricChoice | undefined;
        const fv = choice ? fabricVariant(db, choice.fabricId, choice.variantId) : undefined;
        return { c, schema: db.configurators.find((s) => s.id === c.configuratorId), fv, href: `${configuratorPath(db, c.configuratorId)}?config=${c.id}`, quote: c.quoteId ? db.quotes.find((q) => q.id === c.quoteId) : undefined };
      }),
    [customer?.id],
  );
  const [removing, setRemoving] = useState<ProductConfiguration | null>(null);
  if (!customer) return null;
  return (
    <div>
      <AccountPageHeader title="Configuraciones guardadas" description="Retoma tus diseños a medida donde los dejaste. El precio es una estimación con los valores vigentes al guardar." />
      {rows.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal />}
          title="No tienes configuraciones guardadas"
          description="En cualquier configurador puedes guardar tu avance para retomarlo después."
          action={
            <Link href="/a-medida" className={buttonClass("primary")}>
              Diseñar a medida
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map(({ c, schema, fv, href, quote }) => (
            <li key={c.id} className="flex flex-wrap items-center gap-4 py-4">
              <div className="size-20 shrink-0 overflow-hidden rounded-sm bg-linen">
                <ProductArt render={CONFIG_RENDER[c.configuratorId]} hex={fv?.variant.hex ?? "#D9CFC1"} accentHex={fv?.variant.accentHex} pattern={fv?.fabric.pattern} texture={fv?.fabric.texture} ratio="square" title={c.name} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-ink">{c.name}</p>
                  <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>
                </div>
                <p className="mt-0.5 text-[13px] text-ink-soft">
                  {schema?.name ?? c.configuratorId}
                  {c.items.length > 1 && ` · ${c.items.length} piezas`}
                  {fv && ` · ${fv.fabric.name} ${fv.variant.name}`}
                </p>
                <p className="mt-0.5 text-[13px] text-ink-soft">
                  {c.price ? (c.price.requiresReview ? "Requiere cotización" : <>Precio estimado <span className="font-medium text-ink tabular-nums">{formatCLP(c.price.total)}</span></>) : "Sin precio calculado"} · Actualizada el {formatDate(c.updatedAt)}
                </p>
                {quote && (
                  <Link href={`/mi-cuenta/cotizaciones/${quote.id}`} className="mt-0.5 inline-block text-[13px] text-olive-deep underline underline-offset-4">
                    Ver cotización {quote.number}
                  </Link>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Link href={href} className={buttonClass("secondary", "sm")}>
                  Retomar
                </Link>
                <Button variant="ghost" size="sm" className="text-danger" onClick={() => setRemoving(c)} aria-label={`Eliminar ${c.name}`}>
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="¿Eliminar la configuración?"
        description={removing ? `«${removing.name}» se eliminará de este navegador. Los pedidos o cotizaciones ya enviados no cambian.` : undefined}
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={() => {
          if (removing) {
            deleteConfiguration(removing.id);
            toast.info("Configuración eliminada", removing.name);
          }
        }}
      />
    </div>
  );
}
