import Link from "next/link";
import { SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";

/** Estado "no encontrado" para rutas con slug (sin links muertos). */
export function MissingState({ title, description, links, icon }: { title: string; description?: ReactNode; links: Array<{ href: string; label: string }>; icon?: ReactNode }) {
  return (
    <div className="container-page py-16">
      <EmptyState
        icon={icon ?? <SearchX />}
        title={title}
        description={description}
        action={links.map((l, i) => (
          <Link key={l.href} href={l.href} className={buttonClass(i === 0 ? "primary" : "secondary")}>
            {l.label}
          </Link>
        ))}
      />
    </div>
  );
}
