"use client";

import { Checkbox as CheckboxPrimitive, RadioGroup, Switch as SwitchPrimitive } from "radix-ui";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Checkbox({ checked, onCheckedChange, label, description, id, disabled, className }: { checked: boolean; onCheckedChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; id?: string; disabled?: boolean; className?: string }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2.5 text-sm text-ink", disabled && "cursor-not-allowed opacity-60", className)}>
      <CheckboxPrimitive.Root
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-xs border border-line-strong bg-white transition-colors data-[state=checked]:border-olive-deep data-[state=checked]:bg-olive-deep"
      >
        <CheckboxPrimitive.Indicator>
          <Check className="size-3 text-white" strokeWidth={3} />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <span>
        <span className="leading-snug">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] text-ink-soft">{description}</span>}
      </span>
    </label>
  );
}

export function Switch({ checked, onCheckedChange, label, description, id, disabled }: { checked: boolean; onCheckedChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; id?: string; disabled?: boolean }) {
  return (
    <label className={cn("flex cursor-pointer items-start justify-between gap-4 text-sm", disabled && "cursor-not-allowed opacity-60")}>
      <span>
        <span className="font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] text-ink-soft">{description}</span>}
      </span>
      <SwitchPrimitive.Root
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        className="relative mt-0.5 h-6 w-10 shrink-0 cursor-pointer rounded-full bg-line-strong transition-colors data-[state=checked]:bg-olive-deep"
      >
        <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-soft transition-transform data-[state=checked]:translate-x-[18px]" />
      </SwitchPrimitive.Root>
    </label>
  );
}

export interface ChoiceOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  media?: ReactNode;
  aside?: ReactNode;
  disabled?: boolean;
}

/** Grupo de opciones en tarjetas (accesible como radio group). */
export function ChoiceCards({
  value,
  onChange,
  options,
  columns = 2,
  size = "md",
  label,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: ChoiceOption[];
  columns?: 1 | 2 | 3 | 4;
  size?: "sm" | "md";
  label: string;
  className?: string;
}) {
  const cols = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-2 sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[columns];
  return (
    <RadioGroup.Root value={value} onValueChange={onChange} aria-label={label} className={cn("grid gap-2", cols, className)}>
      {options.map((o) => (
        <RadioGroup.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className={cn(
            "group relative flex cursor-pointer flex-col items-start rounded-md border border-line bg-white text-left transition-colors hover:border-ink-faint disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-olive-deep data-[state=checked]:bg-olive-soft/40 data-[state=checked]:ring-1 data-[state=checked]:ring-olive-deep",
            size === "sm" ? "gap-1 p-2.5" : "gap-1.5 p-3",
          )}
        >
          {o.media && <span className="mb-1 block w-full">{o.media}</span>}
          <span className="flex w-full items-start justify-between gap-2">
            <span className={cn("font-medium text-ink", size === "sm" ? "text-[13px]" : "text-sm")}>{o.label}</span>
            {o.aside && <span className="shrink-0 text-[12px] text-ink-soft">{o.aside}</span>}
          </span>
          {o.description && <span className="text-[12.5px] leading-snug text-ink-soft">{o.description}</span>}
          <span className="absolute top-2 right-2 hidden size-4 items-center justify-center rounded-full bg-olive-deep group-data-[state=checked]:flex" aria-hidden>
            <Check className="size-2.5 text-white" strokeWidth={3} />
          </span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

/** Control segmentado compacto. */
export function Segmented({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: Array<{ value: string; label: ReactNode }>; label: string; className?: string }) {
  return (
    <RadioGroup.Root value={value} onValueChange={onChange} aria-label={label} className={cn("inline-flex rounded-sm border border-line-strong bg-white p-0.5", className)} orientation="horizontal">
      {options.map((o) => (
        <RadioGroup.Item key={o.value} value={o.value} className="cursor-pointer rounded-xs px-3 py-1.5 text-[13px] text-ink-soft transition-colors hover:text-ink data-[state=checked]:bg-ink data-[state=checked]:text-white">
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
