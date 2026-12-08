"use client";

import Link from "next/link";
import { DropdownMenu, Popover as P, Tooltip as T } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Popover({ trigger, children, align = "start", className, open, onOpenChange, label }: { trigger: ReactNode; children: ReactNode; align?: "start" | "center" | "end"; className?: string; open?: boolean; onOpenChange?: (o: boolean) => void; /** Nombre accesible del panel. */ label?: string }) {
  return (
    <P.Root open={open} onOpenChange={onOpenChange}>
      <P.Trigger asChild>{trigger}</P.Trigger>
      <P.Portal>
        <P.Content align={align} sideOffset={6} aria-label={label} className={cn("z-50 rounded-md border border-line bg-surface p-3 shadow-lift animate-fade-in focus:outline-none", className)}>
          {children}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}

export function Tooltip({ content, children }: { content: ReactNode; children: ReactNode }) {
  return (
    <T.Provider delayDuration={250}>
      <T.Root>
        <T.Trigger asChild>{children}</T.Trigger>
        <T.Portal>
          <T.Content sideOffset={6} className="z-50 max-w-64 rounded-sm bg-ink px-2.5 py-1.5 text-[12.5px] leading-snug text-white shadow-soft animate-fade-in">
            {content}
            <T.Arrow className="fill-ink" />
          </T.Content>
        </T.Portal>
      </T.Root>
    </T.Provider>
  );
}

export interface MenuItem {
  label: ReactNode;
  icon?: ReactNode;
  onSelect?: () => void;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
}

export function Menu({ trigger, items, align = "end", label }: { trigger: ReactNode; items: Array<MenuItem | "separator">; align?: "start" | "end"; label?: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align={align} sideOffset={6} aria-label={label} className="z-50 min-w-48 rounded-md border border-line bg-surface p-1 shadow-lift animate-fade-in">
          {items.map((item, i) =>
            item === "separator" ? (
              <DropdownMenu.Separator key={i} className="my-1 h-px bg-line" />
            ) : (
              <DropdownMenu.Item
                key={i}
                disabled={item.disabled}
                onSelect={item.onSelect}
                asChild={!!item.href}
                className={cn("flex cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-sm outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-linen [&_svg]:size-4", item.danger ? "text-danger" : "text-ink")}
              >
                {item.href ? (
                  <Link href={item.href}>
                    {item.icon}
                    {item.label}
                  </Link>
                ) : (
                  <span className="contents">
                    {item.icon}
                    {item.label}
                  </span>
                )}
              </DropdownMenu.Item>
            ),
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
