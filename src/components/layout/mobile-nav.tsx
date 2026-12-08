"use client";

import Link from "next/link";
import { Accordion as A } from "radix-ui";
import { Building2, ChevronDown, CircleHelp, Heart, LayoutGrid, User } from "lucide-react";
import { Sheet } from "@/components/ui/dialog";
import { useQuery } from "@/hooks/use-store";
import { buildNavigation } from "@/services/navigation";

/** Cajón de navegación móvil. Comparte la misma fuente que el mega menú. */
export function MobileNav({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const nodes = useQuery(buildNavigation);
  const close = () => onOpenChange(false);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} side="left" title="Menú">
      <nav aria-label="Principal (móvil)" className="px-5">
        <A.Root type="single" collapsible>
          {nodes.map((node) =>
            node.columns.length ? (
              <A.Item key={node.id} value={node.id} className="border-b border-line">
                <A.Header>
                  <A.Trigger className="group flex w-full cursor-pointer items-center justify-between py-3.5 text-left font-serif text-lg">
                    {node.label}
                    <ChevronDown className="size-4 text-ink-soft transition-transform group-data-[state=open]:rotate-180" aria-hidden />
                  </A.Trigger>
                </A.Header>
                <A.Content className="overflow-hidden pb-4">
                  {node.columns.map((col) => (
                    <div key={col.id} className="mb-3">
                      <p className="eyebrow mb-1.5">{col.title}</p>
                      <ul>
                        {col.links.map((l) => (
                          <li key={l.id}>
                            <Link href={l.href} onClick={close} className="block py-1.5 text-[0.95rem]">
                              {l.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <Link href={node.href} onClick={close} className="inline-block py-1 text-sm font-medium text-olive-deep underline underline-offset-4">
                    Ver todo {node.label.toLowerCase()}
                  </Link>
                </A.Content>
              </A.Item>
            ) : (
              <div key={node.id} className="border-b border-line">
                <Link href={node.href} onClick={close} className="block py-3.5 font-serif text-lg">
                  {node.label}
                </Link>
              </div>
            ),
          )}
        </A.Root>
        <ul className="space-y-1 py-5 text-[0.95rem]">
          {[
            { href: "/mi-cuenta", label: "Mi cuenta", icon: User },
            { href: "/favoritos", label: "Favoritos", icon: Heart },
            { href: "/tableros", label: "Tableros de inspiración", icon: LayoutGrid },
            { href: "/empresas", label: "Empresas y proyectos", icon: Building2 },
            { href: "/ayuda", label: "Ayuda", icon: CircleHelp },
          ].map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} onClick={close} className="flex items-center gap-3 py-2">
                <Icon className="size-4 text-ink-soft" aria-hidden /> {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Sheet>
  );
}
