"use client";

import Link from "next/link";
import { Info, Mail, MapPin, Phone } from "lucide-react";
import { useQuery } from "@/hooks/use-store";
import { buildNavigation } from "@/services/navigation";
import { Logo } from "./logo";

const HELP_LINKS = [
  { href: "/ayuda", label: "Preguntas frecuentes" },
  { href: "/ayuda/despachos", label: "Despachos" },
  { href: "/ayuda/cambios-y-devoluciones", label: "Cambios y devoluciones" },
  { href: "/ayuda/garantias", label: "Garantías" },
  { href: "/ayuda/cuidados", label: "Cuidados de productos" },
  { href: "/ayuda/politicas-comerciales", label: "Políticas comerciales" },
  { href: "/ayuda/contacto", label: "Contacto" },
];

const SERVICE_LINKS = [
  { href: "/a-medida", label: "Confección a medida" },
  { href: "/tapiceria/cotizar", label: "Cotizar tapicería" },
  { href: "/telas/muestras", label: "Muestras de tela" },
  { href: "/guias", label: "Guías para medir" },
  { href: "/asesor", label: "Asesor de decoración (demo)" },
  { href: "/empresas", label: "Empresas y proyectos" },
];

export function SiteFooter() {
  const { brand, business, nodes } = useQuery((db) => ({ brand: db.settings.brand, business: db.settings.business, nodes: buildNavigation(db) }));
  return (
    <footer className="mt-24 bg-ink text-canvas/85">
      <div className="container-page grid gap-12 py-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo tone="light" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-canvas/70">{brand.description}</p>
          <ul className="mt-6 space-y-2 text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-sand" aria-hidden />
              {business.address}, {business.city}
            </li>
            <li>
              <a href={`tel:${business.phone.replace(/\s+/g, "")}`} className="flex items-center gap-2.5 hover:text-canvas">
                <Phone className="size-4 text-sand" aria-hidden /> {business.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${business.email}`} className="flex items-center gap-2.5 hover:text-canvas">
                <Mail className="size-4 text-sand" aria-hidden /> {business.email}
              </a>
            </li>
          </ul>
          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-canvas/65">
            {business.hours.map((h) => (
              <div key={h.days} className="contents">
                <dt>{h.days}</dt>
                <dd>{h.hours}</dd>
              </div>
            ))}
          </dl>
        </div>
        <nav aria-label="Tienda" className="lg:col-span-3">
          <p className="eyebrow !text-sand">Tienda</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm lg:grid-cols-1">
            {nodes.map((n) => (
              <li key={n.id}>
                <Link href={n.href} className="hover:text-canvas hover:underline hover:underline-offset-4">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Servicios" className="lg:col-span-2">
          <p className="eyebrow !text-sand">Servicios</p>
          <ul className="mt-4 space-y-2 text-sm">
            {SERVICE_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-canvas hover:underline hover:underline-offset-4">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Ayuda" className="lg:col-span-3">
          <p className="eyebrow !text-sand">Ayuda</p>
          <ul className="mt-4 space-y-2 text-sm">
            {HELP_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-canvas hover:underline hover:underline-offset-4">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          {business.social.length > 0 && (
            <p className="mt-6 text-xs text-canvas/65">
              Redes (demo): {business.social.map((s) => `${s.network} ${s.handle}`).join(" · ")}
            </p>
          )}
        </nav>
      </div>
      <div className="border-t border-canvas/10">
        <div className="container-page flex flex-col gap-3 py-6 text-xs text-canvas/60 md:flex-row md:items-center md:justify-between">
          <p className="flex items-start gap-2">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Sitio de demostración: productos, precios, pagos, cuentas y datos son simulados y se guardan solo en este navegador.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/admin" className="hover:text-canvas">
              Administración (demo)
            </Link>
            <Link href="/empresas" className="hover:text-canvas">
              Portal empresas
            </Link>
            <span>Precios en CLP con IVA incluido</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
