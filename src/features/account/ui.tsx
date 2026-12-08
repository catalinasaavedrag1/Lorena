import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Encabezado de sección dentro de la cuenta. */
export function AccountPageHeader({ title, description, actions, back, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string }; eyebrow?: string }) {
  return (
    <header className="mb-6 lg:mb-8">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-[13px] text-ink-soft hover:text-ink print:hidden">
          <ChevronRight className="size-3.5 rotate-180" aria-hidden /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
          <h1 className="text-heading">{title}</h1>
          {description && <div className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
      </div>
    </header>
  );
}

export function Section({ title, action, children, className, id }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section className={cn("mt-10 first:mt-0", className)} aria-labelledby={id}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
        <h2 id={id} className="font-serif text-lg text-ink">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Lista de pares etiqueta/valor. */
export function DefinitionList({ items, className }: { items: Array<{ label: ReactNode; value: ReactNode }>; className?: string }) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(8rem,auto)_1fr]", className)}>
      {items.map((it, i) => (
        <div key={i} className="contents">
          <dt className="text-ink-soft">{it.label}</dt>
          <dd className="text-ink">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-1 text-[13px] font-medium text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep", className)}>
      {children}
    </Link>
  );
}
