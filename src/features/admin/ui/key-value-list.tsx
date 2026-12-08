import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface KeyValueItem {
  label: ReactNode;
  value: ReactNode;
  /** Ocupa todo el ancho (textos largos). */
  wide?: boolean;
}

/**
 * Lista de pares etiqueta/valor (`<dl>`), en 1–3 columnas.
 * Los valores vacíos (null/undefined/"") se muestran como "—".
 */
export function KeyValueList({ items, columns = 2, className }: { items: KeyValueItem[]; columns?: 1 | 2 | 3; className?: string }) {
  const cols = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" }[columns];
  return (
    <dl className={cn("grid gap-x-6 gap-y-2.5", cols, className)}>
      {items.map((item, i) => (
        <div key={i} className={cn("min-w-0", item.wide && "col-span-full")}>
          <dt className="text-[12px] text-ink-soft">{item.label}</dt>
          <dd className="mt-0.5 text-[13.5px] break-words text-ink">{item.value === null || item.value === undefined || item.value === "" ? "—" : item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
