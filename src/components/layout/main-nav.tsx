"use client";

import Link from "next/link";
import { NavigationMenu as NM } from "radix-ui";
import { ArrowRight, ChevronDown } from "lucide-react";
import { ItemThumb } from "@/components/art/item-thumb";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { buildNavigation, type NavNode } from "@/services/navigation";

/** Menú principal de escritorio con mega menú (derivado de las categorías maestras). */
export function MainNav({ className }: { className?: string }) {
  const nodes = useQuery(buildNavigation);
  return (
    <NM.Root delayDuration={80} skipDelayDuration={200} className={cn("relative", className)} aria-label="Principal">
      <NM.List className="container-page flex items-center justify-center gap-1">
        {nodes.map((node) =>
          node.columns.length ? (
            <NM.Item key={node.id} value={node.id}>
              <NM.Trigger className="group inline-flex h-11 cursor-pointer items-center gap-1 rounded-sm px-3 text-[0.9rem] text-ink transition-colors hover:text-olive-deep data-[state=open]:text-olive-deep">
                {node.label}
                <ChevronDown className="size-3.5 text-ink-faint transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
              </NM.Trigger>
              <NM.Content className="w-full">
                <MegaPanel node={node} />
              </NM.Content>
            </NM.Item>
          ) : (
            <NM.Item key={node.id}>
              <NM.Link asChild>
                <Link href={node.href} className="inline-flex h-11 items-center rounded-sm px-3 text-[0.9rem] hover:text-olive-deep">
                  {node.label}
                </Link>
              </NM.Link>
            </NM.Item>
          ),
        )}
      </NM.List>
      <div className="absolute top-full right-0 left-0 z-30">
        <NM.Viewport className="relative h-[var(--radix-navigation-menu-viewport-height)] w-full origin-top overflow-hidden border-y border-line bg-surface shadow-soft transition-[height] duration-200 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
      </div>
    </NM.Root>
  );
}

function MegaPanel({ node }: { node: NavNode }) {
  return (
    <div className="container-page grid grid-cols-12 gap-8 py-8">
      <div className="col-span-7 flex flex-col justify-between gap-6">
        <div className="grid auto-cols-fr grid-flow-col gap-8">
        {node.columns.map((col) => (
          <div key={col.id}>
            <p className="eyebrow mb-3">{col.title}</p>
            <ul className="space-y-1">
              {col.links.map((l) => (
                <li key={l.id}>
                  <NM.Link asChild>
                    <Link href={l.href} className="block rounded-sm py-1 text-[0.92rem] text-ink hover:text-olive-deep hover:underline hover:underline-offset-4">
                      {l.label}
                    </Link>
                  </NM.Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        </div>
        <div>
          <NM.Link asChild>
            <Link href={node.href} className="inline-flex items-center gap-1.5 text-sm font-medium text-olive-deep hover:underline hover:underline-offset-4">
              Ver todo {node.label.toLowerCase()} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </NM.Link>
        </div>
      </div>
      <div className="col-span-5 grid grid-cols-2 gap-4">
        {node.featured.slice(0, 2).map((f) => (
          <NM.Link asChild key={f.id}>
            <Link href={f.href} className="group block">
              <span className="block aspect-[4/3] overflow-hidden rounded-sm bg-linen">
                <ItemThumb visual={f.art} ratio="landscape" className="transition-transform duration-500 group-hover:scale-[1.03]" />
              </span>
              <span className="mt-2.5 block font-serif text-[1.05rem] leading-snug group-hover:text-olive-deep">{f.label}</span>
              {f.description && <span className="mt-0.5 block text-xs text-ink-soft">{f.description}</span>}
            </Link>
          </NM.Link>
        ))}
      </div>
    </div>
  );
}
