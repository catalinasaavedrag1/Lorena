"use client";

import Link from "next/link";
import { ExternalLink, Search, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import type { Fabric, FabricApplicationId, FabricChoice, Transparency } from "@/domain";
import { FabricSwatchArt } from "@/components/art/product-art";
import { Input } from "@/components/ui/field";
import { Badge } from "@/components/ui/feedback";
import { Swatch } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { AVAILABILITY, TEXTURE_LABELS, TRANSPARENCY_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { addSampleToCart } from "@/services/cart";
import { attributeValue } from "@/services/catalog";
import { fabricIncompatibility } from "@/services/configurator/validation";
import { applicationName } from "@/services/fabrics";
import { fabricAvailability, fabricVariantAvailability } from "@/services/inventory";

type QuickFilter = "antimanchas" | "mascotas" | "stock" | "muestra";
const QUICK: Array<{ id: QuickFilter; label: string; test: (f: Fabric) => boolean }> = [
  { id: "antimanchas", label: "Antimanchas", test: (f) => f.stainResistant },
  { id: "mascotas", label: "Apta mascotas", test: (f) => f.petFriendly },
  { id: "muestra", label: "Con muestra", test: (f) => f.sampleAvailable },
];

const PAGE = 6;

/**
 * Selector de tela del catálogo maestro: sólo lista telas compatibles con la
 * aplicación (uso recomendado y resistencia mínima), con filtros rápidos,
 * colores, precio por metro, disponibilidad, muestra y enlace a la ficha.
 */
export function FabricPicker({
  id,
  label,
  application,
  value,
  onChange,
  error,
  describedBy,
}: {
  id: string;
  label: string;
  application: FabricApplicationId;
  value: FabricChoice | null;
  onChange: (v: FabricChoice) => void;
  error?: string;
  describedBy?: string;
}) {
  const db = useDb();
  const [q, setQ] = useState("");
  const query = useDeferredValue(q);
  const [quick, setQuick] = useState<QuickFilter[]>([]);
  const [transparency, setTransparency] = useState<Transparency | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const { compatible, hidden } = useMemo(() => {
    const ctx = { fabrics: db.fabrics, applications: db.fabricApplications };
    const active = db.fabrics.filter((f) => f.active);
    const ok = active.filter((f) => !fabricIncompatibility(f, application, ctx));
    ok.sort((a, b) => Number(b.featured) - Number(a.featured) || a.pricePerMeter - b.pricePerMeter);
    return { compatible: ok, hidden: active.length - ok.length };
  }, [db.fabrics, db.fabricApplications, application]);

  const colors = useMemo(() => {
    const ids = [...new Set(compatible.flatMap((f) => f.variants.map((v) => v.colorId)))];
    return ids.map((cid) => ({ id: cid, label: attributeValue(db, cid)?.label ?? cid.split(":")[1] ?? cid, hex: attributeValue(db, cid)?.hex ?? compatible.flatMap((f) => f.variants).find((v) => v.colorId === cid)?.hex ?? "#ccc" }));
  }, [compatible, db]);

  const transparencies = useMemo(() => (application === "cortinas" || application === "visillos" ? [...new Set(compatible.map((f) => f.transparency))] : []), [compatible, application]);

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").split(/\s+/).filter(Boolean);
    return compatible.filter((f) => {
      for (const id of quick) {
        if (id === "stock") {
          if (fabricAvailability(db, f) === "out_of_stock") return false;
        } else if (!QUICK.find((x) => x.id === id)!.test(f)) return false;
      }
      if (transparency && f.transparency !== transparency) return false;
      if (color && !f.variants.some((v) => v.colorId === color)) return false;
      if (terms.length) {
        const hay = `${f.name} ${f.code} ${f.composition} ${TEXTURE_LABELS[f.texture]} ${f.variants.map((v) => v.name).join(" ")}`.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
  }, [compatible, quick, transparency, color, query, db]);

  const selectedFabric = value ? db.fabrics.find((f) => f.id === value.fabricId) : undefined;
  const selectedVariant = selectedFabric?.variants.find((v) => v.id === value?.variantId);
  const shown = filtered.slice(0, limit);
  const toggleQuick = (id: QuickFilter) => {
    setQuick((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
    setLimit(PAGE);
  };
  const activeFilters = quick.length + (transparency ? 1 : 0) + (color ? 1 : 0) + (q ? 1 : 0);

  const requestSample = (fabric: Fabric, variantId: string) => {
    const res = addSampleToCart(fabric.id, variantId);
    if (res.ok) toast({ title: "Muestra agregada al carro", description: `${fabric.name} · ${fabric.variants.find((v) => v.id === variantId)?.name}`, action: { label: "Ver carro", href: "/carrito" } });
    else toast.error("No pudimos agregar la muestra", res.error);
  };

  const chip = (active: boolean) =>
    cn("inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors", active ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:border-ink-faint");

  return (
    <div id={id} tabIndex={-1} aria-describedby={describedBy} className="focus:outline-none">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13px] font-medium text-ink">{label}</p>
        <p className="text-[12px] text-ink-soft">
          {compatible.length} telas aptas para {applicationName(db, application).toLowerCase()}
          {hidden > 0 && <> · ocultamos {hidden} no recomendadas</>}
        </p>
      </div>

      {selectedFabric && selectedVariant && (
        <div className="mt-2 flex items-center gap-3 rounded-md bg-olive-soft/40 px-3 py-2 text-sm" aria-live="polite">
          <span className="size-8 shrink-0 overflow-hidden rounded-sm">
            <FabricSwatchArt hex={selectedVariant.hex} accentHex={selectedVariant.accentHex} pattern={selectedFabric.pattern} texture={selectedFabric.texture} folded={false} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="text-ink-soft">Elegida: </span>
            <span className="font-medium text-ink">
              {selectedFabric.name} · {selectedVariant.name}
            </span>
          </span>
          <span className="text-[13px] tabular-nums text-ink-soft">{formatCLP(selectedFabric.pricePerMeter)}/m</span>
        </div>
      )}

      <div className="mt-3 space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <Input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Buscar por nombre, color o composición"
            aria-label={`Buscar en ${label.toLowerCase()}`}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtros rápidos">
          {QUICK.map((f) => (
            <button key={f.id} type="button" className={chip(quick.includes(f.id))} aria-pressed={quick.includes(f.id)} onClick={() => toggleQuick(f.id)}>
              {f.label}
            </button>
          ))}
          <button type="button" className={chip(quick.includes("stock"))} aria-pressed={quick.includes("stock")} onClick={() => toggleQuick("stock")}>
            Con stock
          </button>
          {transparencies.map((t) => (
            <button
              key={t}
              type="button"
              className={chip(transparency === t)}
              aria-pressed={transparency === t}
              onClick={() => {
                setTransparency((cur) => (cur === t ? null : t));
                setLimit(PAGE);
              }}
            >
              {TRANSPARENCY_LABELS[t]}
            </button>
          ))}
        </div>
        {colors.length > 1 && (
          <div className="flex flex-wrap items-center gap-0.5" role="group" aria-label="Filtrar por color">
            <span className="mr-1.5 text-[12px] text-ink-soft">Color</span>
            {colors.map((c) => (
              <Swatch
                key={c.id}
                size="sm"
                hex={c.hex}
                label={`Color ${c.label}`}
                selected={color === c.id}
                onClick={() => {
                  setColor((cur) => (cur === c.id ? null : c.id));
                  setLimit(PAGE);
                }}
              />
            ))}
          </div>
        )}
        {activeFilters > 0 && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setQuick([]);
              setTransparency(null);
              setColor(null);
              setLimit(PAGE);
            }}
            className="inline-flex cursor-pointer items-center gap-1 text-[13px] text-olive-deep underline-offset-4 hover:underline"
          >
            <X className="size-3.5" aria-hidden /> Limpiar filtros
          </button>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {filtered.length} telas encontradas
      </p>

      {filtered.length === 0 ? (
        <p className="mt-4 rounded-md bg-linen px-4 py-6 text-center text-sm text-ink-soft">No hay telas compatibles con esos filtros.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {shown.map((fabric) => {
            const isSelected = value?.fabricId === fabric.id;
            const variant = (isSelected && fabric.variants.find((v) => v.id === value?.variantId)) || (color && fabric.variants.find((v) => v.colorId === color)) || fabric.variants[0]!;
            const availability = fabricVariantAvailability(db, fabric, variant);
            return (
              <li key={fabric.id} className={cn("relative flex gap-3 px-1 py-3", isSelected && "bg-olive-soft/30")}>
                <button
                  type="button"
                  onClick={() => onChange({ fabricId: fabric.id, variantId: variant.id })}
                  aria-pressed={isSelected}
                  className={cn("size-[72px] shrink-0 cursor-pointer overflow-hidden rounded-sm ring-offset-2 transition-shadow", isSelected ? "ring-2 ring-olive-deep" : "hover:ring-1 hover:ring-line-strong")}
                >
                  <FabricSwatchArt hex={variant.hex} accentHex={variant.accentHex} pattern={fabric.pattern} texture={fabric.texture} />
                  <span className="sr-only">
                    {isSelected ? "Elegida: " : "Elegir "}
                    {fabric.name} color {variant.name}
                  </span>
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] tracking-wider text-ink-soft uppercase">{fabric.code}</p>
                      <p className="text-[15px] leading-snug font-medium text-ink">{fabric.name}</p>
                    </div>
                    <p className="shrink-0 text-sm tabular-nums">
                      <span className="font-medium">{formatCLP(fabric.pricePerMeter)}</span>
                      <span className="text-ink-soft"> /m</span>
                    </p>
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">
                    {fabric.composition} · rollo {fabric.rollWidthCm} cm · {fabric.abrasionCycles.toLocaleString("es-CL")} ciclos
                  </p>
                  <div className="mt-2 flex flex-wrap gap-0.5" role="group" aria-label={`Colores de ${fabric.name}`}>
                    {fabric.variants.map((v) => {
                      const a = fabricVariantAvailability(db, fabric, v);
                      return (
                        <Swatch
                          key={v.id}
                          size="sm"
                          hex={v.hex}
                          accentHex={v.accentHex}
                          label={`${fabric.name}, color ${v.name}${a === "out_of_stock" ? " (sin stock)" : ""}`}
                          selected={isSelected && value?.variantId === v.id}
                          unavailable={a === "out_of_stock"}
                          onClick={() => onChange({ fabricId: fabric.id, variantId: v.id })}
                        />
                      );
                    })}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]">
                    <Badge tone={AVAILABILITY[availability].tone}>{AVAILABILITY[availability].label}</Badge>
                    {fabric.stainResistant && <span className="text-ink-soft">Antimanchas</span>}
                    {fabric.petFriendly && <span className="text-ink-soft">Apta mascotas</span>}
                    {fabric.sampleAvailable && (
                      <button type="button" onClick={() => requestSample(fabric, variant.id)} className="cursor-pointer text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
                        Pedir muestra<span className="sr-only"> de {fabric.name} {variant.name}</span>
                      </button>
                    )}
                    <Link href={`/telas/${fabric.slug}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
                      Ver ficha<span className="sr-only"> de {fabric.name} (se abre en una pestaña nueva)</span>
                      <ExternalLink className="size-3" aria-hidden />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {filtered.length > limit && (
        <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="mt-3 w-full cursor-pointer rounded-sm border border-line-strong py-2 text-sm text-ink hover:border-ink">
          Ver más telas ({filtered.length - limit})
        </button>
      )}
      {error && (
        <p className="mt-2 text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
