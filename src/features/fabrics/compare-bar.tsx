"use client";

import Link from "next/link";
import { GitCompareArrows, X } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { useHydrated, useQuery, useSession } from "@/hooks/use-store";
import { fabricById } from "@/services/fabrics";
import { COMPARE_MAX, clearCompare, toggleCompare } from "@/services/preferences";

/** Barra flotante del comparador de telas: "Comparar (n)" → /telas/comparar. */
export function FabricCompareBar() {
  const hydrated = useHydrated();
  const ids = useSession((s) => s.compare.fabrics);
  const fabrics = useQuery((db) => ids.map((id) => fabricById(db, id)).filter((f) => f !== undefined), [ids]);
  if (!hydrated || fabrics.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 sm:bottom-5">
      <section aria-label="Comparador de telas" className="pointer-events-auto flex w-full max-w-xl items-center gap-3 rounded-md border border-line bg-surface/95 p-2 pl-3 shadow-lift backdrop-blur animate-rise">
        <ul className="flex min-w-0 flex-1 items-center gap-1.5" aria-live="polite">
          {fabrics.map((f) => (
            <li key={f.id} className="group relative">
              <span className="block size-9 overflow-hidden rounded-sm border border-ink/10" style={{ background: f.variants[0]?.accentHex ? `linear-gradient(135deg, ${f.variants[0].hex} 55%, ${f.variants[0].accentHex} 55%)` : f.variants[0]?.hex }} title={f.name} />
              <button
                type="button"
                onClick={() => toggleCompare("fabrics", f.id)}
                className="absolute -top-1.5 -right-1.5 flex size-4.5 cursor-pointer items-center justify-center rounded-full bg-ink text-white opacity-90 hover:opacity-100"
                aria-label={`Quitar ${f.name} de la comparación`}
              >
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
          {Array.from({ length: COMPARE_MAX - fabrics.length }, (_, i) => (
            <li key={`empty-${i}`} aria-hidden className="hidden size-9 rounded-sm border border-dashed border-line-strong sm:block" />
          ))}
          <li className="sr-only">
            {fabrics.length} de {COMPARE_MAX} telas para comparar
          </li>
        </ul>
        <button type="button" onClick={() => clearCompare("fabrics")} className="cursor-pointer px-1 text-[13px] text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          Limpiar
        </button>
        <Link href="/telas/comparar" className={buttonClass("primary", "md")}>
          <GitCompareArrows aria-hidden />
          Comparar ({fabrics.length})
        </Link>
      </section>
    </div>
  );
}
