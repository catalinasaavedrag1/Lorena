"use client";

import { ShoppingBag } from "lucide-react";
import { useId, useState } from "react";
import type { Fabric, FabricVariant } from "@/domain";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback";
import { QuantityStepper } from "@/components/ui/misc";
import { simulateLatency } from "@/lib/delay";
import { formatCLP, formatNumber } from "@/lib/format";
import { buyMeters } from "./actions";
import { METER_MIN, METER_STEP, type VariantStatus } from "./lib";

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Compra por metro: mínimo 0,5 m, paso de 0,1 m y total en vivo. */
export function BuyByMeter({ fabric, variant, status }: { fabric: Fabric; variant: FabricVariant; status: VariantStatus }) {
  const [meters, setMeters] = useState(1);
  const [loading, setLoading] = useState(false);
  const totalId = useId();
  const max = Math.max(METER_MIN, status.availability === "in_stock" || status.availability === "low_stock" ? status.maxMeters : 100);
  const value = Math.min(Math.max(METER_MIN, meters), max);
  const total = Math.round(value * fabric.pricePerMeter);

  const add = async () => {
    setLoading(true);
    await simulateLatency("fast");
    buyMeters(fabric, variant, value);
    setLoading(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <div>
          <p className="mb-1.5 text-[13px] font-medium" aria-hidden>
            Metros
          </p>
          <QuantityStepper value={value} onChange={(v) => setMeters(round1(v))} min={METER_MIN} max={max} step={METER_STEP} label={`Metros de ${fabric.name}`} format={(v) => formatNumber(v)} />
        </div>
        <div aria-live="polite" aria-atomic="true" id={totalId}>
          <p className="text-[13px] text-ink-soft">
            {formatNumber(value)} m × {formatCLP(fabric.pricePerMeter)}
          </p>
          <p className="font-serif text-2xl tabular-nums">
            <span className="sr-only">Total: </span>
            {formatCLP(total)}
          </p>
        </div>
      </div>
      <p className="mt-2 text-[12.5px] text-ink-soft">
        Venta desde {formatNumber(METER_MIN)} m en tramos de 10 cm. Ancho del rollo: {fabric.rollWidthCm} cm.
        {status.availability === "low_stock" && ` Quedan ${formatNumber(status.availableM)} m de este color.`}
      </p>
      {status.canBuy ? (
        <Button size="lg" block className="mt-4" loading={loading} onClick={add} aria-describedby={totalId}>
          <ShoppingBag aria-hidden /> Agregar {formatNumber(value)} m al carro
        </Button>
      ) : (
        <Notice tone="warning" className="mt-4" title={status.label}>
          {status.detail}. Mientras tanto, puedes pedir una muestra o elegir otro color.
        </Notice>
      )}
    </div>
  );
}
