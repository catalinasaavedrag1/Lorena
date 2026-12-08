"use client";

import Link from "next/link";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";

/** Logotipo: monograma + nombre, ambos configurables desde Administración → Configuración. */
export function Logo({ className, compact, href = "/", tone = "ink" }: { className?: string; compact?: boolean; href?: string; tone?: "ink" | "light" }) {
  const brand = useQuery((db) => db.settings.brand);
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5 rounded-sm", tone === "light" ? "text-canvas" : "text-ink", className)} aria-label={compact ? `${brand.name}, ir al inicio` : undefined}>
      <span
        aria-hidden
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full border font-serif text-[0.8rem] tracking-wide transition-colors",
          tone === "light" ? "border-canvas/50 group-hover:bg-canvas/10" : "border-ink/30 group-hover:border-olive group-hover:text-olive-deep",
        )}
      >
        {brand.monogram}
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-serif text-[1.35rem] tracking-[-0.01em]">
            {brand.name}
            <span className="sr-only">, ir al inicio</span>
          </span>
          <span className={cn("mt-1 hidden text-[0.62rem] tracking-[0.16em] uppercase sm:block", tone === "light" ? "text-canvas/70" : "text-ink-soft")}>{brand.tagline}</span>
        </span>
      )}
    </Link>
  );
}
