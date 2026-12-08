import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface Crumb {
  label: string;
  href?: string;
}

/** Migas de pan compactas del panel. El primer nivel ("Panel") se agrega solo. */
export function AdminBreadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const all: Crumb[] = [{ label: "Panel", href: "/admin" }, ...items];
  return (
    <nav aria-label="Ruta de navegación" className={cn("text-[12px] text-ink-soft", className)}>
      <ol className="flex flex-wrap items-center gap-1">
        {all.map((c, i) => {
          const last = i === all.length - 1;
          return (
            <Fragment key={`${c.label}-${i}`}>
              {i > 0 && (
                <li aria-hidden className="text-ink-faint">
                  <ChevronRight className="size-3" />
                </li>
              )}
              <li className="min-w-0">
                {c.href && !last ? (
                  <Link href={c.href} className="hover:text-ink hover:underline hover:underline-offset-4">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current={last ? "page" : undefined} className={cn("truncate", last && "text-ink")}>
                    {c.label}
                  </span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Página estándar del panel.
 * - `title`: título (h1).
 * - `description`: bajada corta bajo el título.
 * - `actions`: botones a la derecha del título (crear, exportar…).
 * - `breadcrumbs`: niveles después de "Panel" (el último es la página actual).
 * - `meta`: línea secundaria (estado, badges) bajo el título.
 * - `width`: "full" (tablas) o "narrow" (formularios largos).
 */
export function AdminPage({
  title,
  description,
  actions,
  breadcrumbs,
  meta,
  children,
  width = "full",
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Crumb[];
  meta?: ReactNode;
  children?: ReactNode;
  width?: "full" | "narrow";
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full px-4 pt-4 pb-12 sm:px-6 lg:px-8", width === "narrow" ? "max-w-5xl" : "max-w-[96rem]", className)}>
      {breadcrumbs && <AdminBreadcrumbs items={breadcrumbs} className="mb-2" />}
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="font-serif text-[1.55rem] leading-tight font-normal tracking-[-0.01em] sm:text-[1.7rem]">{title}</h1>
          {meta && <div className="mt-1.5 flex flex-wrap items-center gap-2">{meta}</div>}
          {description && <div className="mt-1 max-w-3xl text-[13.5px] leading-relaxed text-ink-soft">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className="mt-5">{children}</div>
    </div>
  );
}

/**
 * Bloque de contenido con título opcional y acciones (panel con borde fino).
 * `flush` quita el relleno interior (para tablas o listas a todo el ancho).
 */
export function Panel({ title, description, actions, children, className, flush, id }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean; id?: string }) {
  return (
    <section id={id} className={cn("rounded-md border border-line bg-surface", className)} aria-labelledby={title && id ? `${id}-title` : undefined}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-2.5">
          <div className="min-w-0">
            {title && (
              <h2 id={id ? `${id}-title` : undefined} className="font-sans text-[13.5px] font-semibold tracking-normal text-ink">
                {title}
              </h2>
            )}
            {description && <p className="mt-0.5 text-[12.5px] leading-snug text-ink-soft">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
        </div>
      )}
      <div className={cn(!flush && "p-4")}>{children}</div>
    </section>
  );
}
