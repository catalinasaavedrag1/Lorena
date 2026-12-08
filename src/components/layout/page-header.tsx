import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/ui/misc";
import { cn } from "@/lib/cn";

/** Encabezado estándar de página de tienda o cuenta. */
export function PageHeader({ title, eyebrow, description, breadcrumbs, actions, className, children }: { title: ReactNode; eyebrow?: string; description?: ReactNode; breadcrumbs?: Array<{ label: string; href?: string }>; actions?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <header className={cn("pt-6 pb-8 md:pt-8 md:pb-10", className)}>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} className="mb-5" />}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-2xl">
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h1 className="text-title">{title}</h1>
          {description && <div className="mt-3 text-[15px] leading-relaxed text-ink-soft">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}
