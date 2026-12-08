"use client";

import { Check, GitCompareArrows, Scissors } from "lucide-react";
import { useState } from "react";
import type { Fabric } from "@/domain";
import { Button } from "@/components/ui/button";
import { Popover } from "@/components/ui/overlay";
import { useQuery, useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { toggleFabricCompare, toggleSample } from "./actions";

/** Variantes de tela cuya muestra está en el carro. */
export function useSampleVariantIds() {
  return useSession((s) => s.cart.flatMap((i) => (i.kind === "sample" && i.fabricVariantId ? [i.fabricVariantId] : [])));
}

/** Botón "Pedir muestra": agrega directo si hay un color, o abre un selector de colores. */
export function SampleButton({ fabric, className, size = "sm", block }: { fabric: Fabric; className?: string; size?: "sm" | "md"; block?: boolean }) {
  const inCart = useSampleVariantIds();
  const samples = useQuery((db) => db.settings.samples, []);
  const [open, setOpen] = useState(false);
  const chosen = fabric.variants.filter((v) => inCart.includes(v.id)).length;
  if (!fabric.sampleAvailable)
    return (
      <Button variant="secondary" size={size} disabled block={block} className={className}>
        Sin muestras
      </Button>
    );
  if (fabric.variants.length === 1) {
    const v = fabric.variants[0]!;
    const on = inCart.includes(v.id);
    return (
      <Button variant="secondary" size={size} block={block} className={className} aria-pressed={on} onClick={() => toggleSample(fabric, v)}>
        {on ? <Check aria-hidden /> : <Scissors aria-hidden />}
        {on ? "Muestra pedida" : "Pedir muestra"}
      </Button>
    );
  }
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="start"
      className="w-72"
      trigger={
        <Button variant="secondary" size={size} block={block} className={className} aria-label={`Pedir muestra de ${fabric.name}`}>
          {chosen ? <Check aria-hidden /> : <Scissors aria-hidden />}
          {chosen ? `Muestras (${chosen})` : "Pedir muestra"}
        </Button>
      }
    >
      <p className="text-sm font-medium">Elige los colores de {fabric.name}</p>
      <p className="mt-0.5 text-[12.5px] text-ink-soft">
        Las primeras {samples.freeCount} muestras son sin costo; luego {formatCLP(samples.unitPrice)} c/u.
      </p>
      <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">
        {fabric.variants.map((v) => {
          const on = inCart.includes(v.id);
          return (
            <li key={v.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggleSample(fabric, v)}
                className={cn("flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-linen", on && "bg-olive-soft/50")}
              >
                <span aria-hidden className="size-5 shrink-0 rounded-full border border-ink/15" style={{ background: v.accentHex ? `linear-gradient(135deg, ${v.hex} 55%, ${v.accentHex} 55%)` : v.hex }} />
                <span className="flex-1">{v.name}</span>
                {on ? <Check className="size-4 text-olive-deep" aria-label="En tu carro" /> : <span className="text-[12px] text-ink-soft">Agregar</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </Popover>
  );
}

/** Alterna la tela en el comparador. */
export function CompareToggle({ fabric, className, withLabel = false }: { fabric: Fabric; className?: string; withLabel?: boolean }) {
  const on = useSession((s) => s.compare.fabrics.includes(fabric.id));
  return (
    <Button
      variant={on ? "primary" : "secondary"}
      size="sm"
      className={cn(!withLabel && "px-2.5", className)}
      aria-pressed={on}
      aria-label={on ? `Quitar ${fabric.name} de la comparación` : `Comparar ${fabric.name}`}
      title={on ? "Quitar de la comparación" : "Comparar"}
      onClick={() => toggleFabricCompare(fabric)}
    >
      <GitCompareArrows aria-hidden />
      {withLabel && <span>{on ? "Comparando" : "Comparar"}</span>}
    </Button>
  );
}

/** Acciones rápidas bajo la tarjeta de tela. */
export function FabricQuickActions({ fabric }: { fabric: Fabric }) {
  return (
    <div className="flex gap-2">
      <SampleButton fabric={fabric} className="flex-1" />
      <CompareToggle fabric={fabric} />
    </div>
  );
}
