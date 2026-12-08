"use client";

import { Accordion as A, Tabs as T } from "radix-ui";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Accordion({ items, type = "multiple", defaultValue, className }: { items: Array<{ id: string; title: ReactNode; content: ReactNode }>; type?: "single" | "multiple"; defaultValue?: string[]; className?: string }) {
  const inner = items.map((item) => (
    <A.Item key={item.id} value={item.id} className="border-b border-line">
      <A.Header>
        <A.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left text-[15px] font-medium text-ink">
          {item.title}
          <ChevronDown className="size-4 shrink-0 text-ink-soft transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
        </A.Trigger>
      </A.Header>
      <A.Content className="overflow-hidden pb-4 text-sm leading-relaxed text-ink-soft">{item.content}</A.Content>
    </A.Item>
  ));
  return type === "single" ? (
    <A.Root type="single" collapsible defaultValue={defaultValue?.[0]} className={className}>
      {inner}
    </A.Root>
  ) : (
    <A.Root type="multiple" defaultValue={defaultValue} className={className}>
      {inner}
    </A.Root>
  );
}

export function Tabs({ tabs, value, onValueChange, defaultValue, className, listClassName }: { tabs: Array<{ id: string; label: ReactNode; content: ReactNode }>; value?: string; onValueChange?: (v: string) => void; defaultValue?: string; className?: string; listClassName?: string }) {
  return (
    <T.Root value={value} onValueChange={onValueChange} defaultValue={defaultValue ?? tabs[0]?.id} className={className}>
      <T.List className={cn("scrollbar-none flex gap-6 overflow-x-auto border-b border-line", listClassName)}>
        {tabs.map((t) => (
          <T.Trigger key={t.id} value={t.id} className="-mb-px cursor-pointer border-b-2 border-transparent py-2.5 text-sm whitespace-nowrap text-ink-soft transition-colors hover:text-ink data-[state=active]:border-ink data-[state=active]:text-ink">
            {t.label}
          </T.Trigger>
        ))}
      </T.List>
      {tabs.map((t) => (
        <T.Content key={t.id} value={t.id} className="pt-5 focus:outline-none">
          {t.content}
        </T.Content>
      ))}
    </T.Root>
  );
}
