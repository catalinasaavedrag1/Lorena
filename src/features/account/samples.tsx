"use client";

import Link from "next/link";
import { Palette } from "lucide-react";
import { ItemThumb } from "@/components/art/item-thumb";
import { buttonClass } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { ORDER_STATUS } from "@/data/vocabulary";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { formatCLP, formatDate } from "@/lib/format";
import { orderProgress, sampleOrdersOf } from "@/services/account";
import { estimatedDate } from "@/services/orders";
import { AddToBoardButton } from "@/features/boards/add-to-board-button";
import { ProgressBar } from "@/features/tracking/progress-bar";
import { AccountPageHeader } from "./ui";

export function SamplesPage() {
  const customer = useCurrentCustomer();
  const orders = useQuery((db) => sampleOrdersOf(db, customer?.id), [customer?.id]);
  if (!customer) return null;
  return (
    <div>
      <AccountPageHeader
        title="Muestras de tela"
        description="Pedidos que incluyen muestras y su estado de envío. Cuando las recibas, guárdalas en un tablero o compra la tela por metro."
        actions={
          <Link href="/telas/muestras" className={buttonClass("secondary", "sm")}>
            Pedir más muestras
          </Link>
        }
      />
      {orders.length === 0 ? (
        <EmptyState
          icon={<Palette />}
          title="Aún no pides muestras"
          description="Pide muestras de 15 × 15 cm para ver el color y la textura en tu espacio antes de decidir."
          action={
            <Link href="/telas/muestras" className={buttonClass("primary")}>
              Ver telas con muestra
            </Link>
          }
        />
      ) : (
        <ul className="space-y-8">
          {orders.map((o) => {
            const samples = o.items.filter((i) => i.kind === "sample");
            return (
              <li key={o.id}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line pb-2">
                  <Link href={`/mi-cuenta/pedidos/${o.id}`} className="font-medium text-ink hover:text-olive-deep">
                    Pedido {o.number}
                  </Link>
                  <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                  <span className="text-[13px] text-ink-soft">
                    {formatDate(o.createdAt)} · {samples.length} {samples.length === 1 ? "muestra" : "muestras"}
                    {o.status !== "entregado" && o.status !== "cancelado" && ` · llegada estimada ${formatDate(`${estimatedDate(o)}T12:00:00`)}`}
                  </span>
                </div>
                {o.status !== "cancelado" && <ProgressBar value={orderProgress(o)} label={`Envío de muestras ${o.number}`} className="mt-3 max-w-sm" />}
                <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {samples.map((s) => (
                    <li key={s.id} className="relative">
                      <ItemThumb visual={{ ...s.visual, render: "swatch" }} className="aspect-square w-full overflow-hidden rounded-sm bg-linen" title={`${s.title} ${s.subtitle ?? ""}`} />
                      {s.fabricId && <AddToBoardButton item={{ kind: "fabric", refId: s.fabricId, variantId: s.fabricVariantId, label: `${s.title.replace(/^Muestra /, "")} · ${s.subtitle ?? ""}` }} className="absolute top-2 right-2" />}
                      <p className="mt-2 text-sm text-ink">{s.title.replace(/^Muestra /, "")}</p>
                      <p className="text-[12.5px] text-ink-soft">
                        {s.subtitle} · {s.unitPrice ? formatCLP(s.unitPrice) : "Gratis"}
                      </p>
                      {s.href && (
                        <Link href={s.href} className="mt-1 inline-block text-[13px] text-olive-deep underline underline-offset-4">
                          Comprar por metro
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
