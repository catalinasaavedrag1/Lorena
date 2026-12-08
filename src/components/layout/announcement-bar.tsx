"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Building2, Phone } from "lucide-react";
import { useQuery } from "@/hooks/use-store";

/** Barra informativa superior. Los mensajes se editan en Administración → Contenido. */
export function AnnouncementBar() {
  const { announcements, phone } = useQuery((db) => ({ announcements: db.settings.announcements.filter(Boolean), phone: db.settings.business.phone }));
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (announcements.length < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % announcements.length), 5000);
    return () => window.clearInterval(t);
  }, [announcements.length]);
  const current = announcements[index % Math.max(1, announcements.length)];
  return (
    <div className="bg-olive-deep text-canvas">
      <div className="container-page flex h-9 items-center justify-between gap-4 text-[0.78rem]">
        <a href={`tel:${phone.replace(/\s+/g, "")}`} className="hidden items-center gap-1.5 text-canvas/85 hover:text-canvas md:inline-flex">
          <Phone className="size-3.5" aria-hidden /> {phone}
        </a>
        <p className="min-w-0 flex-1 truncate text-center" aria-live="polite">
          {current}
        </p>
        <nav aria-label="Accesos rápidos" className="hidden items-center gap-4 md:flex">
          <Link href="/ayuda" className="text-canvas/85 hover:text-canvas">
            Ayuda
          </Link>
          <Link href="/empresas" className="inline-flex items-center gap-1.5 text-canvas/85 hover:text-canvas">
            <Building2 className="size-3.5" aria-hidden /> Empresas
          </Link>
        </nav>
      </div>
    </div>
  );
}
