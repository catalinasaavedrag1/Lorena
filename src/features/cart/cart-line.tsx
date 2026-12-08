"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ChevronDown, Pencil } from "lucide-react";
import type { CartItem } from "@/domain";
import { ItemThumb } from "@/components/art/item-thumb";
import { Badge } from "@/components/ui/feedback";
import { QuantityStepper } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { formatCLP, formatDays, formatNumber } from "@/lib/format";
import { removeFromCart, saveForLater, updateCartQuantity } from "@/services/cart";

const KIND_BADGE: Partial<Record<CartItem["kind"], { label: string; tone: "olive" | "accent" | "neutral" | "info" }>> = {
  configured: { label: "Hecho a medida", tone: "olive" },
  fabric_meter: { label: "Tela por metro", tone: "neutral" },
  sample: { label: "Muestra", tone: "neutral" },
  quote_deposit: { label: "Abono de cotización", tone: "accent" },
};

/** Línea del carro: miniatura, especificaciones, cantidad y acciones según el tipo de ítem. */
export function CartLine({ item, issue, compact }: { item: CartItem; issue?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const badge = KIND_BADGE[item.kind];
  const line = Math.round(item.unitPrice * item.quantity);
  const editable = item.kind === "product" || item.kind === "configured" || item.kind === "fabric_meter";
  const editHref = item.kind === "configured" && item.href ? `${item.href}${item.href.includes("?") ? "&" : "?"}editar=${item.id}` : undefined;
  const visual = item.kind === "sample" || item.kind === "fabric_meter" ? { ...item.visual, render: "swatch" } : item.visual;

  const setQty = (q: number) => {
    const r = updateCartQuantity(item.id, q);
    if (!r.ok) toast({ title: "No se pudo actualizar", description: r.error, tone: "error" });
  };

  return (
    <article className={cn("flex gap-4", compact ? "py-3" : "py-6")}>
      <Link href={item.href ?? "#"} className={cn("shrink-0 overflow-hidden rounded-sm bg-linen", compact ? "size-16" : "size-24 sm:size-28")} tabIndex={-1} aria-hidden>
        <ItemThumb visual={visual} className="h-full w-full" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {badge && !compact && (
              <Badge tone={badge.tone} className="mb-1.5">
                {badge.label}
              </Badge>
            )}
            <h3 className={cn("leading-snug", compact ? "text-sm" : "text-[15px]")}>
              {item.href ? (
                <Link href={item.href} className="hover:text-olive-deep">
                  {item.title}
                </Link>
              ) : (
                item.title
              )}
            </h3>
            {item.subtitle && <p className="mt-0.5 text-sm text-ink-soft">{item.subtitle}</p>}
          </div>
          <div className="text-right">
            <p className="font-medium tabular-nums">{item.unitPrice === 0 ? "Sin costo" : formatCLP(line)}</p>
            {item.quantity !== 1 && item.unitPrice > 0 && (
              <p className="text-xs text-ink-soft tabular-nums">
                {formatCLP(item.unitPrice)} {item.kind === "fabric_meter" ? "/ m" : "c/u"}
              </p>
            )}
          </div>
        </div>

        {item.specs.length > 0 && !compact && (
          <div className="mt-2">
            {item.kind === "configured" ? (
              <>
                <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex cursor-pointer items-center gap-1 text-[13px] text-ink-soft hover:text-ink">
                  {open ? "Ocultar especificaciones" : `Ver especificaciones (${item.specs.length})`}
                  <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
                </button>
                {open && (
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
                    {item.specs.map((s) => (
                      <div key={s.label} className="contents">
                        <dt className="text-ink-soft">{s.label}</dt>
                        <dd>{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </>
            ) : (
              <p className="text-[13px] text-ink-soft">{item.specs.map((s) => `${s.label}: ${s.value}`).join(" · ")}</p>
            )}
          </div>
        )}

        {!compact && (
          <p className="mt-1.5 text-[13px] text-ink-soft">
            {item.payNowPct < 1 ? `Pagas hoy el ${Math.round(item.payNowPct * 100)} % (${formatCLP(Math.round(line * item.payNowPct))}); el saldo, al entregar. ` : ""}
            Plazo estimado {formatDays(item.leadTime)}.
          </p>
        )}

        {issue && (
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-danger" role="alert">
            <AlertTriangle className="size-4" aria-hidden /> {issue}
          </p>
        )}

        {!compact && (
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-3">
            {editable && (
              <QuantityStepper
                size="sm"
                value={item.quantity}
                onChange={setQty}
                min={item.kind === "fabric_meter" ? 0.5 : 1}
                step={item.kind === "fabric_meter" ? 0.1 : 1}
                max={item.kind === "fabric_meter" ? 100 : 50}
                label={item.kind === "fabric_meter" ? "Metros" : "Cantidad"}
                format={item.kind === "fabric_meter" ? (v) => `${formatNumber(v)} m` : undefined}
              />
            )}
            {editHref && (
              <Link href={editHref} className="inline-flex items-center gap-1 text-[13px] underline underline-offset-2 hover:text-olive-deep">
                <Pencil className="size-3.5" aria-hidden /> Editar configuración
              </Link>
            )}
            {item.kind !== "quote_deposit" && (
              <button type="button" onClick={() => saveForLater(item.id)} className="cursor-pointer text-[13px] underline underline-offset-2 hover:text-olive-deep">
                Guardar para después
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                removeFromCart(item.id);
                toast({ title: "Eliminado del carro", description: item.title, tone: "info" });
              }}
              className="cursor-pointer text-[13px] text-ink-soft underline underline-offset-2 hover:text-danger"
            >
              Eliminar
            </button>
          </div>
        )}
        {compact && (
          <p className="mt-0.5 text-xs text-ink-soft">
            {item.kind === "fabric_meter" ? `${formatNumber(item.quantity)} m` : `Cantidad: ${item.quantity}`}
            {item.payNowPct < 1 && ` · abono ${Math.round(item.payNowPct * 100)} %`}
          </p>
        )}
      </div>
    </article>
  );
}
