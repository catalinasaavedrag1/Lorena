import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Sección de formulario: título y explicación a la izquierda (escritorio),
 * campos a la derecha. En móvil se apilan.
 * - `columns`: columnas de la grilla de campos (1, 2 o 3).
 */
export function FormSection({ title, description, children, columns = 2, className, id, aside }: { title: ReactNode; description?: ReactNode; children: ReactNode; columns?: 1 | 2 | 3; className?: string; id?: string; aside?: ReactNode }) {
  const cols = { 1: "grid-cols-1", 2: "grid-cols-1 sm:grid-cols-2", 3: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" }[columns];
  return (
    <section id={id} className={cn("grid gap-x-8 gap-y-3 border-b border-line py-5 first:pt-0 last:border-b-0 lg:grid-cols-[14rem_minmax(0,1fr)]", className)}>
      <div>
        <h2 className="font-sans text-[14px] font-semibold tracking-normal text-ink">{title}</h2>
        {description && <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">{description}</p>}
        {aside}
      </div>
      <div className={cn("grid content-start gap-x-4 gap-y-3.5", cols)}>{children}</div>
    </section>
  );
}

/** Ocupa todo el ancho de la grilla de un FormSection. */
export function FullRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("col-span-full", className)}>{children}</div>;
}
