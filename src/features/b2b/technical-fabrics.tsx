"use client";

import Link from "next/link";
import { FabricSwatchArt } from "@/components/art/product-art";
import { TRANSPARENCY_LABELS } from "@/data/vocabulary";
import { useQuery } from "@/hooks/use-store";
import { formatCLP, formatNumber } from "@/lib/format";

/** Telas del catálogo con atributos útiles para proyectos (datos de la ficha de cada tela). */
export function TechnicalFabrics({ limit = 6 }: { limit?: number }) {
  const fabrics = useQuery(
    (db) =>
      db.fabrics
        .filter((f) => f.active && (f.stainResistant || f.abrasionCycles >= 30000 || f.transparency === "blackout" || f.usage !== "interior"))
        .sort((a, b) => Number(b.featured) - Number(a.featured) || b.abrasionCycles - a.abrasionCycles)
        .slice(0, limit),
    [limit],
  );
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3">
      {fabrics.map((f) => {
        const v = f.variants[0]!;
        const tags = [f.stainResistant && "Antimanchas", f.transparency === "blackout" && TRANSPARENCY_LABELS.blackout, f.usage !== "interior" && "Uso exterior", f.railroadable && "Rollo ancho"].filter(Boolean);
        return (
          <li key={f.id} className="group relative">
            <div className="aspect-[4/3] overflow-hidden rounded-sm bg-linen">
              <FabricSwatchArt hex={v.hex} accentHex={v.accentHex} pattern={f.pattern} texture={f.texture} title={`${f.name}, color ${v.name}`} />
            </div>
            <p className="mt-2 text-[11px] tracking-wider text-ink-soft uppercase">{f.code}</p>
            <h3 className="text-[15px] leading-snug">
              <Link href={`/telas/${f.slug}`} className="after:absolute after:inset-0 hover:text-olive-deep">
                {f.name}
              </Link>
            </h3>
            <p className="mt-0.5 text-[12.5px] text-ink-soft">
              {formatNumber(f.abrasionCycles)} ciclos Martindale · {f.weightGsm} g/m² · ancho {f.rollWidthCm} cm
            </p>
            {tags.length > 0 && <p className="mt-0.5 text-[12.5px] text-olive-deep">{tags.join(" · ")}</p>}
            <p className="mt-1 text-sm tabular-nums">
              {formatCLP(f.pricePerMeter)} <span className="text-ink-soft">/ metro (precio lista)</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
