"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Lock, ShoppingBag, Tag, Truck } from "lucide-react";
import { ItemThumb } from "@/components/art/item-thumb";
import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonClass } from "@/components/ui/button";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { Input } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useDb, useHydrated, useSession } from "@/hooks/use-store";
import { formatCLP, formatDays } from "@/lib/format";
import { applyCoupon, cartIssues, cartLeadTime, cartTotals, isSampleOnly, moveToCart, needsShipping, removeCoupon, removeSaved } from "@/services/cart";
import { CartLine } from "./cart-line";
import { OrderSummary } from "./order-summary";

/** Carro de compras: productos, confecciones, telas por metro, muestras y abonos. */
export function CartView() {
  const hydrated = useHydrated();
  const db = useDb();
  const router = useRouter();
  const { cart, saved, couponCode } = useSession((s) => ({ cart: s.cart, saved: s.savedForLater, couponCode: s.couponCode }));
  const [code, setCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  const issues = useMemo(() => cartIssues(db, cart), [db, cart]);
  const totals = useMemo(() => cartTotals(cart, db.settings, { couponCode }), [cart, db.settings, couponCode]);
  const merchandise = cart.filter((i) => i.kind !== "quote_deposit" && i.kind !== "sample").reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const threshold = db.settings.shipping.freeThreshold;
  const leadTime = cartLeadTime(cart);
  const issueOf = (id: string) => issues.find((i) => i.itemId === id)?.message;
  const samples = cart.filter((i) => i.kind === "sample");

  if (!hydrated) return <PageSkeleton />;

  const submitCoupon = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const r = applyCoupon(code);
    if (r.ok) {
      setCouponError(null);
      setCode("");
      toast({ title: "Cupón aplicado", description: r.message });
    } else setCouponError(r.message);
  };

  return (
    <div className="container-page pb-10">
      <PageHeader breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Carro" }]} title="Tu carro" description={cart.length ? `${cart.length} ${cart.length === 1 ? "ítem" : "ítems"}` : undefined} />

      {cart.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag />}
          title="Tu carro está vacío"
          description="Explora el catálogo, diseña una pieza a medida o pide muestras de tela."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/buscar" className={buttonClass("primary")}>
                Ver catálogo
              </Link>
              <Link href="/a-medida" className={buttonClass("secondary")}>
                Diseñar a medida
              </Link>
              <Link href="/telas/muestras" className={buttonClass("secondary")}>
                Pedir muestras
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid gap-10 lg:grid-cols-12">
          <section className="lg:col-span-7 xl:col-span-8" aria-label="Productos en el carro">
            {needsShipping(cart) && !isSampleOnly(cart) && (
              <div className="mb-2 rounded-sm bg-linen px-4 py-3 text-sm">
                <p className="flex items-center gap-2">
                  <Truck className="size-4 text-olive-deep" aria-hidden />
                  {merchandise >= threshold ? (
                    <span>Tu compra tiene despacho gratis en zonas con cobertura.</span>
                  ) : (
                    <span>
                      Te faltan <span className="font-medium">{formatCLP(threshold - merchandise)}</span> para el despacho gratis.
                    </span>
                  )}
                </p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-sand/50" role="progressbar" aria-label="Avance hacia el despacho gratis" aria-valuemin={0} aria-valuemax={threshold} aria-valuenow={Math.min(merchandise, threshold)}>
                  <div className="h-full rounded-full bg-olive" style={{ width: `${Math.min(100, (merchandise / threshold) * 100)}%` }} />
                </div>
              </div>
            )}
            {samples.length > 0 && (
              <p className="mt-3 text-[13px] text-ink-soft">
                Muestras: las primeras {db.settings.samples.freeCount} no tienen costo; las siguientes cuestan {formatCLP(db.settings.samples.unitPrice)} c/u (máximo {db.settings.samples.maxPerRequest} por solicitud).
              </p>
            )}
            <ul className="divide-y divide-line border-b border-line">
              {cart.map((item) => (
                <li key={item.id}>
                  <CartLine item={item} issue={issueOf(item.id)} />
                </li>
              ))}
            </ul>

            {saved.length > 0 && (
              <section className="mt-12" aria-labelledby="h-guardados">
                <h2 id="h-guardados" className="text-heading mb-2">
                  Guardados para después ({saved.length})
                </h2>
                <ul className="divide-y divide-line">
                  {saved.map((item) => (
                    <li key={item.id} className="flex items-center gap-4 py-4">
                      <span className="size-16 shrink-0 overflow-hidden rounded-sm bg-linen">
                        <ItemThumb visual={item.kind === "sample" || item.kind === "fabric_meter" ? { ...item.visual, render: "swatch" } : item.visual} className="h-full w-full" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px]">{item.title}</p>
                        <p className="text-sm text-ink-soft">{item.subtitle ?? formatCLP(item.unitPrice)}</p>
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => moveToCart(item.id)}>
                        Mover al carro
                      </Button>
                      <button type="button" onClick={() => removeSaved(item.id)} className="cursor-pointer text-[13px] text-ink-soft underline underline-offset-2">
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </section>

          <aside className="lg:col-span-5 xl:col-span-4" aria-label="Resumen de compra">
            <div className="rounded-md bg-surface p-5 shadow-soft lg:sticky lg:top-40 sm:p-6">
              <h2 className="text-heading mb-5">Resumen</h2>
              <OrderSummary totals={totals} shippingPending={needsShipping(cart)} couponCode={couponCode}>
                <div className="mt-5 border-t border-line pt-4">
                  {couponCode ? (
                    <p className="flex items-center justify-between text-sm">
                      <span className="inline-flex items-center gap-1.5">
                        <Tag className="size-4 text-olive-deep" aria-hidden /> Cupón <span className="font-medium">{couponCode}</span>
                      </span>
                      <button type="button" onClick={removeCoupon} className="cursor-pointer text-[13px] underline underline-offset-2">
                        Quitar
                      </button>
                    </p>
                  ) : (
                    <form onSubmit={submitCoupon} className="flex gap-2" noValidate>
                      <label htmlFor="cupon" className="sr-only">
                        Código de cupón
                      </label>
                      <Input id="cupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Código de cupón" aria-invalid={!!couponError} aria-describedby={couponError ? "cupon-error" : undefined} className="uppercase" />
                      <Button type="submit" variant="secondary">
                        Aplicar
                      </Button>
                    </form>
                  )}
                  {couponError && (
                    <p id="cupon-error" className="mt-2 text-[13px] text-danger" role="alert">
                      {couponError}
                    </p>
                  )}
                  {!couponCode && db.settings.coupons.some((c) => c.active) && <p className="mt-2 text-xs text-ink-soft">Cupones de demostración: {db.settings.coupons.filter((c) => c.active).map((c) => c.code).join(", ")}.</p>}
                </div>
                {issues.length > 0 && (
                  <Notice tone="warning" className="mt-4">
                    Revisa los ítems marcados antes de continuar.
                  </Notice>
                )}
                <Button size="lg" block className="mt-5" disabled={issues.length > 0} onClick={() => router.push("/checkout")}>
                  <Lock className="size-4" aria-hidden /> Continuar al pago
                </Button>
                <p className="mt-3 text-center text-xs text-ink-soft">Plazo estimado del pedido: {formatDays(leadTime)}. Pago simulado: no se cobra nada.</p>
                <Link href="/buscar" className="mt-4 flex items-center justify-center gap-1 text-sm hover:text-olive-deep">
                  Seguir comprando <ArrowRight className="size-4" aria-hidden />
                </Link>
              </OrderSummary>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
