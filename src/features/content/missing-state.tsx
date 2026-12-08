import Link from "next/link";
import { SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";

/** Estado "no encontrado" para rutas con slug (con h1 propio y sin links muertos). */
export function MissingState({ title, description, links, icon }: { title: string; description?: ReactNode; links: Array<{ href: string; label: string }>; icon?: ReactNode }) {
  return (
    <div className="container-page py-16">
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-linen text-ink-soft [&_svg]:size-6" aria-hidden>
          {icon ?? <SearchX />}
        </div>
        <h1 className="font-serif text-2xl text-ink">{title}</h1>
        {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{description}</p>}
        {links.length > 0 && (
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {links.map((l, i) => (
              <Link key={l.href} href={l.href} className={buttonClass(i === 0 ? "primary" : "secondary")}>
                {l.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
