"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { CalendarClock, FileText, Ruler, Scissors, ShoppingBag, Store, Truck } from "lucide-react";
import type { Product, ProductVariant } from "@/domain";
import { Button, buttonClass } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Price, QuantityStepper, Swatch } from "@/components/ui/misc";
import { AVAILABILITY, PRICE_MODE } from "@/data/vocabulary";
import { notifyCart } from "@/features/cart/cart-feedback";
import { FavoriteButton } from "@/features/catalog/favorite-button";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDays } from "@/lib/format";
import { addProductToCart, addSampleToCart } from "@/services/cart";
import { attributeValue, configuratorPath, displayPrice, findVariant, productFabric, productVariantAvailability, productVisual } from "@/services/catalog";

export interface PurchaseState {
  /** Los servicios y las confecciones a medida no tienen variantes. */
  variant: ProductVariant | undefined;
  setVariant: (v: ProductVariant) => void;
}

/** Selección de variante compartida entre la galería y el panel. */
export function useVariantSelection(product: Product, initialVariantId?: string | null): PurchaseState {
  const initial = product.variants.find((v) => v.id === initialVariantId) ?? product.variants[0];
  const [variantId, setVariantId] = useState(initial?.id);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  return { variant, setVariant: (v) => setVariantId(v.id) };
}

/**
 * Panel de compra: variantes, cantidad y acciones según el tipo de producto
 * (compra directa, confección a medida o cotización).
 */
export function PurchasePanel({ product, state, compact, onDone, boardSlot }: { product: Product; state: PurchaseState; compact?: boolean; onDone?: () => void; boardSlot?: ReactNode }) {
  const db = useDb();
  const { variant, setVariant } = state;
  const [qty, setQty] = useState(1);
  const fabric = productFabric(db, product);

  const colors = useMemo(
    () =>
      [...new Map(product.variants.filter((v) => v.colorId).map((v) => [v.colorId!, v])).values()].map((v) => ({
        colorId: v.colorId!,
        label: fabric?.variants.find((f) => f.colorId === v.colorId)?.name ?? attributeValue(db, v.colorId)?.label ?? "Color",
        visual: productVisual(db, product, v),
      })),
    [db, product, fabric],
  );
  const sizes = useMemo(() => [...new Set(product.variants.map((v) => v.sizeId).filter(Boolean))].map((id) => ({ sizeId: id!, label: attributeValue(db, id)?.label ?? id! })), [db, product]);
  const colorLabel = colors.find((c) => c.colorId === variant?.colorId)?.label;
  const availability = variant ? productVariantAvailability(product, variant) : product.commerceMode === "service" ? "on_request" : "made_to_order";
  const base = displayPrice(product);
  const isDirect = product.commerceMode === "direct" && !!variant;
  const isQuote = product.commerceMode === "service" || product.priceMode === "quote";
  const configHref = product.configuratorId ? `${configuratorPath(db, product.configuratorId)}${product.configuratorId === "tapiceria" ? "" : `?producto=${product.id}`}` : "/a-medida";
  const fabricVariant = fabric?.variants.find((v) => v.colorId === variant?.colorId) ?? fabric?.variants[0];
  const stockNote =
    availability === "low_stock" ? `Quedan ${variant?.stock} unidades` : availability === "out_of_stock" ? "Sin stock en esta variante" : availability === "made_to_order" ? `Se fabrica bajo pedido · ${formatDays(product.leadTime)}` : null;

  const add = () => {
    if (!variant) return;
    const ok = notifyCart(addProductToCart(product.id, variant.id, qty));
    if (ok) onDone?.();
  };

  return (
    <div className={cn("flex flex-col", compact ? "gap-5" : "gap-6")}>
      <div>
        {isDirect && variant ? (
          <Price size="lg" amount={variant.price} compareAt={variant.compareAtPrice} />
        ) : (
          <div>
            <Price size="lg" amount={base.amount} prefix={base.prefix} note={base.amount ? undefined : base.note} />
            <p className="mt-1 text-sm text-ink-soft">{PRICE_MODE[product.priceMode].description}</p>
          </div>
        )}
        {isDirect && <p className="mt-1 text-xs text-ink-soft">IVA incluido</p>}
      </div>

      {colors.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm">
            Color: <span className="font-medium">{colorLabel}</span>
          </legend>
          <div className="flex flex-wrap gap-1">
            {colors.map((c) => {
              const v = findVariant(product, c.colorId, variant?.sizeId);
              const out = !!v && productVariantAvailability(product, v) === "out_of_stock";
              return <Swatch key={c.colorId} size="lg" hex={c.visual.hex} accentHex={c.visual.accentHex} label={`${c.label}${out ? " (sin stock)" : ""}`} selected={c.colorId === variant?.colorId} unavailable={out} onClick={() => v && setVariant(v)} />;
            })}
          </div>
        </fieldset>
      )}

      {sizes.length > 0 && variant && (
        <fieldset>
          <legend className="mb-2 flex w-full items-center justify-between text-sm">
            <span>
              Medida: <span className="font-medium">{attributeValue(db, variant.sizeId)?.label}</span>
              {variant.dimensions && <span className="text-ink-soft"> · {variant.dimensions}</span>}
            </span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => {
              const exact = product.variants.find((v) => v.sizeId === s.sizeId && v.colorId === variant.colorId);
              const v = exact ?? findVariant(product, variant.colorId, s.sizeId);
              const out = !exact || productVariantAvailability(product, exact) === "out_of_stock";
              const selected = s.sizeId === variant.sizeId;
              return (
                <button
                  key={s.sizeId}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => v && setVariant(v)}
                  className={cn(
                    "min-w-14 cursor-pointer rounded-sm border px-3 py-2 text-sm transition-colors",
                    selected ? "border-ink bg-ink text-white" : "border-line-strong bg-surface hover:border-ink",
                    out && !selected && "text-ink-faint line-through decoration-ink/40",
                  )}
                >
                  {s.label}
                  {out && <span className="sr-only"> (sin stock en este color)</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {isDirect && variant && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm" aria-live="polite">
            <Badge tone={AVAILABILITY[availability].tone} dot>
              {AVAILABILITY[availability].label}
            </Badge>
            {stockNote && <span className="text-ink-soft">{stockNote}</span>}
          </div>
          <div className="flex flex-wrap items-stretch gap-2">
            <QuantityStepper value={qty} onChange={setQty} max={variant.madeToOrder ? 50 : Math.max(1, variant.stock)} />
            <Button size="lg" className="min-w-48 flex-1" onClick={add} disabled={availability === "out_of_stock"}>
              <ShoppingBag className="size-[18px]" aria-hidden /> Agregar al carro
            </Button>
            <FavoriteButton kind="products" id={product.id} name={product.name} variant="inline" />
          </div>
          {availability === "out_of_stock" && <p className="text-sm text-ink-soft">Elige otra combinación o revisa telas similares para confección a medida.</p>}
        </div>
      )}

      {!isDirect && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {isQuote ? (
              <Link href={product.configuratorId ? configHref : "/tapiceria/cotizar"} className={buttonClass("primary", "lg", "flex-1")}>
                <FileText className="size-[18px]" aria-hidden /> Solicitar cotización
              </Link>
            ) : (
              <Link href={configHref} className={buttonClass("primary", "lg", "flex-1")}>
                <Scissors className="size-[18px]" aria-hidden /> Configurar a medida
              </Link>
            )}
            <FavoriteButton kind="products" id={product.id} name={product.name} variant="inline" />
          </div>
          <p className="flex items-start gap-2 text-sm text-ink-soft">
            <Ruler className="mt-0.5 size-4 shrink-0" aria-hidden />
            {isQuote ? "Envía fotos y medidas; te respondemos con un presupuesto con alternativas." : "Ingresa tus medidas y elige tela y terminaciones; verás el precio estimado al instante."}{" "}
            <Link href="/guias" className="underline underline-offset-2">
              Guías para medir
            </Link>
          </p>
        </div>
      )}

      {boardSlot}

      {fabric?.sampleAvailable && fabricVariant && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
          <span className="text-ink-soft">
            Tela <Link href={`/telas/${fabric.slug}`} className="text-ink underline underline-offset-2">{fabric.name}</Link> · {fabricVariant.name}
          </span>
          <Button variant="link" size="sm" onClick={() => notifyCart(addSampleToCart(fabric.id, fabricVariant.id), "Muestra agregada")}>
            Pedir muestra
          </Button>
        </div>
      )}

      {!compact && (
        <ul className="space-y-2 border-t border-line pt-4 text-sm text-ink-soft">
          {product.commerceMode === "service" ? (
            <li className="flex gap-2.5">
              <Truck className="size-4 shrink-0 text-olive" aria-hidden />
              El retiro y la entrega del mueble se coordinan y detallan en el presupuesto.
            </li>
          ) : (
            <>
              <li className="flex gap-2.5">
                <Truck className="size-4 shrink-0 text-olive" aria-hidden />
                Despacho sin costo sobre {formatCLP(db.settings.shipping.freeThreshold)} en zonas seleccionadas. Calcula el costo en el checkout.
              </li>
              <li className="flex gap-2.5">
                <Store className="size-4 shrink-0 text-olive" aria-hidden />
                Retiro sin costo en {db.settings.shipping.pickupAddress}.
              </li>
            </>
          )}
          <li className="flex gap-2.5">
            <CalendarClock className="size-4 shrink-0 text-olive" aria-hidden />
            Plazo estimado: {formatDays(product.leadTime)}{isDirect ? " para productos en stock" : product.commerceMode === "service" ? " de taller desde la aprobación" : " de confección más despacho"}.
          </li>
        </ul>
      )}
    </div>
  );
}
