"use client";

import Link from "next/link";
import { Check, Gift, Package, Scissors, Search, Trash2, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import type { FabricApplicationId } from "@/domain";
import { FabricSwatchArt } from "@/components/art/product-art";
import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonClass } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { EmptyState, Notice, Skeleton } from "@/components/ui/feedback";
import { Input } from "@/components/ui/field";
import { useHydrated, useQuery, useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDays, plural } from "@/lib/format";
import { normalize } from "@/lib/text";
import { removeFromCart } from "@/services/cart";
import { activeFabrics, applicationName } from "@/services/fabrics";
import { toggleSample } from "./actions";
import { useSampleVariantIds } from "./fabric-quick-actions";

const PAGE = 12;

const APP_FILTERS: Array<{ value: "todas" | FabricApplicationId; label: string }> = [
  { value: "todas", label: "Todas" },
  { value: "cortinas", label: "Cortinas" },
  { value: "tapiceria", label: "Tapicería" },
  { value: "manteles", label: "Mantelería" },
  { value: "sabanas", label: "Ropa de cama" },
  { value: "cojines", label: "Cojines" },
];

/** Solicitud de muestras: explicación, selector con búsqueda y bandeja de muestras elegidas. */
export function SamplesView() {
  const hydrated = useHydrated();
  const settings = useQuery((db) => db.settings.samples, []);
  const fabrics = useQuery((db) => activeFabrics(db).filter((f) => f.sampleAvailable), []);
  const appName = useQuery((db) => (id: FabricApplicationId) => applicationName(db, id), []);
  const [q, setQ] = useState("");
  const [app, setApp] = useState<(typeof APP_FILTERS)[number]["value"]>("todas");
  const [easyCare, setEasyCare] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const inCart = useSampleVariantIds();

  const list = useMemo(() => {
    const terms = normalize(q).split(" ").filter(Boolean);
    return fabrics.filter((f) => {
      if (app !== "todas" && !f.applications.includes(app)) return false;
      if (easyCare && !f.stainResistant) return false;
      if (!terms.length) return true;
      const hay = normalize(`${f.name} ${f.code} ${f.composition} ${f.variants.map((v) => v.name).join(" ")}`);
      return terms.every((t) => hay.includes(t));
    });
  }, [fabrics, q, app, easyCare]);

  return (
    <div className="container-page pb-24">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Telas", href: "/telas" }, { label: "Muestras" }]}
        eyebrow="Muestras de telas"
        title="Toca la tela antes de decidir"
        description="Elige los colores que quieres ver en persona. Te enviamos muestras de 15 × 15 cm para comparar textura, caída y color con la luz de tu casa."
      />

      <ul className="grid gap-x-8 gap-y-5 border-y border-line py-6 sm:grid-cols-2 lg:grid-cols-4">
        <li className="flex gap-3">
          <Gift className="mt-0.5 size-5 shrink-0 text-olive-deep" aria-hidden />
          <p className="text-sm">
            <span className="block font-medium">{settings.freeCount} muestras sin costo</span>
            <span className="text-ink-soft">Las primeras {settings.freeCount} de cada solicitud.</span>
          </p>
        </li>
        <li className="flex gap-3">
          <Scissors className="mt-0.5 size-5 shrink-0 text-olive-deep" aria-hidden />
          <p className="text-sm">
            <span className="block font-medium">Adicionales a {formatCLP(settings.unitPrice)}</span>
            <span className="text-ink-soft">Por cada muestra extra.</span>
          </p>
        </li>
        <li className="flex gap-3">
          <Package className="mt-0.5 size-5 shrink-0 text-olive-deep" aria-hidden />
          <p className="text-sm">
            <span className="block font-medium">Hasta {settings.maxPerRequest} por solicitud</span>
            <span className="text-ink-soft">Combina telas y colores.</span>
          </p>
        </li>
        <li className="flex gap-3">
          <Truck className="mt-0.5 size-5 shrink-0 text-olive-deep" aria-hidden />
          <p className="text-sm">
            <span className="block font-medium">Despacho {formatCLP(settings.shippingCost)}</span>
            <span className="text-ink-soft">Solo muestras: {formatDays({ min: 2, max: 4 })}. Si compras otros productos, viajan con tu pedido.</span>
          </p>
        </li>
      </ul>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
        <section aria-labelledby="sel-h" className="min-w-0">
          <h2 id="sel-h" className="text-heading">
            Elige telas y colores
          </h2>
          <div className="mt-4 flex flex-col gap-4">
            <div className="max-w-md">
              <label htmlFor="samples-q" className="sr-only">
                Buscar telas
              </label>
              <Input id="samples-q" type="search" placeholder="Buscar por tela, código o color" prefixNode={<Search className="size-4" aria-hidden />} value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} />
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="scrollbar-none -mx-4 max-w-[calc(100%+2rem)] overflow-x-auto px-4 sm:mx-0 sm:max-w-full sm:px-0">
                <ul className="flex gap-1.5" aria-label="Filtrar por uso">
                  {APP_FILTERS.map((o) => (
                    <li key={o.value}>
                      <button
                        type="button"
                        aria-pressed={app === o.value}
                        onClick={() => { setApp(o.value); setLimit(PAGE); }}
                        className={cn("h-8 cursor-pointer rounded-full border px-3.5 text-[13px] whitespace-nowrap transition-colors", app === o.value ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink")}
                      >
                        {o.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="w-56">
                <Switch checked={easyCare} onCheckedChange={(v) => { setEasyCare(v); setLimit(PAGE); }} label="Solo antimanchas" />
              </div>
            </div>
          </div>
          <p className="mt-5 text-[13px] text-ink-soft" aria-live="polite">
            {plural(list.length, "tela")} con muestras disponibles
          </p>

          {list.length === 0 ? (
            <EmptyState
              icon={<Search />}
              title="Sin resultados"
              description="Prueba con otra palabra o quita los filtros."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQ("");
                    setApp("todas");
                    setEasyCare(false);
                  }}
                >
                  Quitar filtros
                </Button>
              }
            />
          ) : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {list.slice(0, limit).map((f) => (
                <li key={f.id} className="grid gap-3 py-5 sm:grid-cols-[5rem_1fr] sm:gap-5">
                  <div className="hidden aspect-square overflow-hidden rounded-sm sm:block">
                    <FabricSwatchArt hex={f.variants[0]!.hex} accentHex={f.variants[0]!.accentHex} pattern={f.pattern} texture={f.texture} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h3 className="font-sans text-[15px] font-medium">
                        <Link href={`/telas/${f.slug}`} className="hover:text-olive-deep hover:underline hover:underline-offset-4">
                          {f.name}
                        </Link>
                      </h3>
                      <p className="text-[13px] text-ink-soft tabular-nums">{formatCLP(f.pricePerMeter)} / m</p>
                    </div>
                    <p className="text-[12.5px] text-ink-soft">
                      {f.code} · {f.composition} · {f.applications.slice(0, 3).map(appName).join(", ")}
                    </p>
                    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`Colores de ${f.name}`}>
                      {f.variants.map((v) => {
                        const on = hydrated && inCart.includes(v.id);
                        return (
                          <li key={v.id}>
                            <button
                              type="button"
                              aria-pressed={on}
                              aria-label={`${on ? "Quitar" : "Agregar"} muestra de ${f.name} color ${v.name}`}
                              onClick={() => toggleSample(f, v)}
                              className={cn(
                                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border pr-3 pl-1 text-[12.5px] transition-colors",
                                on ? "border-olive-deep bg-olive-soft/60 text-ink" : "border-line-strong bg-surface hover:border-ink",
                              )}
                            >
                              <span aria-hidden className="flex size-6 items-center justify-center rounded-full border border-ink/15" style={{ background: v.accentHex ? `linear-gradient(135deg, ${v.hex} 55%, ${v.accentHex} 55%)` : v.hex }}>
                                {on && <Check className="size-3.5 text-white mix-blend-difference" strokeWidth={3} />}
                              </span>
                              {v.name}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {list.length > limit && (
            <div className="mt-6 text-center">
              <p className="mb-3 text-[13px] text-ink-soft">
                Mostrando {limit} de {list.length}
              </p>
              <Button variant="secondary" onClick={() => setLimit((l) => l + PAGE)}>
                Mostrar más telas
              </Button>
            </div>
          )}
        </section>

        <aside aria-labelledby="tray-h" className="lg:sticky lg:top-24 lg:self-start">
          <SampleTray />
        </aside>
      </div>
    </div>
  );
}

/** Bandeja de muestras elegidas (ítems "sample" del carro). */
export function SampleTray() {
  const hydrated = useHydrated();
  const settings = useQuery((db) => db.settings.samples, []);
  const samples = useSession((s) => s.cart.filter((i) => i.kind === "sample"));
  const otherItems = useSession((s) => s.cart.filter((i) => i.kind !== "sample").length);
  const total = samples.reduce((s, i) => s + i.unitPrice, 0);
  const freeUsed = samples.filter((i) => i.unitPrice === 0).length;
  return (
    <div className="rounded-md border border-line bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="tray-h" className="text-heading">
          Tus muestras
        </h2>
        {hydrated && (
          <p className="text-[13px] text-ink-soft tabular-nums">
            {samples.length} de {settings.maxPerRequest}
          </p>
        )}
      </div>
      {!hydrated ? (
        <div className="mt-4 space-y-3" aria-busy="true">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : samples.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">Aún no eliges muestras. Toca los colores que quieras ver en persona: las primeras {settings.freeCount} son sin costo.</p>
      ) : (
        <>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-linen" aria-hidden>
            <div className="h-full rounded-full bg-olive-deep transition-all" style={{ width: `${(samples.length / settings.maxPerRequest) * 100}%` }} />
          </div>
          <ul className="mt-4 divide-y divide-line" aria-live="polite">
            {samples.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-2.5">
                <span aria-hidden className="size-10 shrink-0 overflow-hidden rounded-sm">
                  <FabricSwatchArt hex={i.visual.hex} accentHex={i.visual.accentHex} pattern={i.visual.pattern} texture={i.visual.texture} folded={false} />
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate">{i.title.replace(/^Muestra /, "")}</span>
                  <span className="block text-[12.5px] text-ink-soft">{i.subtitle}</span>
                </span>
                <span className={cn("text-[13px] tabular-nums", i.unitPrice === 0 ? "text-olive-deep" : "text-ink")}>{i.unitPrice === 0 ? "Sin costo" : formatCLP(i.unitPrice)}</span>
                <button type="button" onClick={() => removeFromCart(i.id)} className="-mr-1 cursor-pointer rounded-sm p-1.5 text-ink-faint hover:bg-linen hover:text-ink" aria-label={`Quitar ${i.title}`}>
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Sin costo</dt>
              <dd className="tabular-nums">
                {freeUsed} de {settings.freeCount}
              </dd>
            </div>
            <div className="flex justify-between font-medium">
              <dt>Total muestras</dt>
              <dd className="tabular-nums">{formatCLP(total)}</dd>
            </div>
          </dl>
          {samples.length >= settings.maxPerRequest && (
            <Notice tone="info" className="mt-3">
              Llegaste al máximo de {settings.maxPerRequest} muestras por solicitud.
            </Notice>
          )}
          <p className="mt-3 text-[12.5px] text-ink-soft">{otherItems > 0 ? "Las muestras viajan junto a los demás productos de tu carro." : `Despacho de solo muestras: ${formatCLP(settings.shippingCost)} (se calcula en el checkout).`}</p>
          <div className="mt-4 grid gap-2">
            <Link href="/checkout" className={buttonClass("primary", "md", "w-full")}>
              Solicitar muestras
            </Link>
            <Link href="/carrito" className={buttonClass("secondary", "md", "w-full")}>
              Ver carro
            </Link>
          </div>
        </>
      )}
      <p className="mt-4 text-[12px] text-ink-faint">Solicitud demostrativa: no se realizan cobros ni envíos reales.</p>
    </div>
  );
}
