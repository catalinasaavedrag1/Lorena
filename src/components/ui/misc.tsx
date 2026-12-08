"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Fragment, useRef, useState, useEffect, type ReactNode } from "react";
import { Slider } from "radix-ui";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";

export function Breadcrumbs({ items, className }: { items: Array<{ label: string; href?: string }>; className?: string }) {
  return (
    <nav aria-label="Ruta de navegación" className={cn("text-[13px] text-ink-soft", className)}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <Fragment key={`${item.label}-${i}`}>
            {i > 0 && (
              <li aria-hidden className="text-ink-faint">
                /
              </li>
            )}
            <li>
              {item.href && i < items.length - 1 ? (
                <Link href={item.href} className="hover:text-ink hover:underline hover:underline-offset-4">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={i === items.length - 1 ? "page" : undefined} className={i === items.length - 1 ? "text-ink" : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

export function Pagination({ page, pages, hrefFor, onPage, className }: { page: number; pages: number; hrefFor?: (p: number) => string; onPage?: (p: number) => void; className?: string }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const item = (n: number, label: ReactNode, opts: { current?: boolean; aria?: string; disabled?: boolean } = {}) => {
    const cls = cn("inline-flex h-9 min-w-9 items-center justify-center rounded-sm px-2 text-sm transition-colors", opts.current ? "bg-ink text-white" : "text-ink hover:bg-linen", opts.disabled && "pointer-events-none opacity-40");
    if (hrefFor && !opts.disabled)
      return (
        <Link href={hrefFor(n)} scroll className={cls} aria-label={opts.aria} aria-current={opts.current ? "page" : undefined}>
          {label}
        </Link>
      );
    return (
      <button type="button" disabled={opts.disabled} onClick={() => onPage?.(n)} className={cn(cls, "cursor-pointer")} aria-label={opts.aria} aria-current={opts.current ? "page" : undefined}>
        {label}
      </button>
    );
  };
  return (
    <nav aria-label="Paginación" className={cn("flex items-center justify-center gap-1", className)}>
      {item(page - 1, <ChevronLeft className="size-4" />, { aria: "Página anterior", disabled: page <= 1 })}
      {nums.map((n, i) => (
        <Fragment key={n}>
          {i > 0 && n - nums[i - 1]! > 1 && <span className="px-1 text-ink-faint">…</span>}
          {item(n, n, { current: n === page, aria: `Página ${n}` })}
        </Fragment>
      ))}
      {item(page + 1, <ChevronRight className="size-4" />, { aria: "Página siguiente", disabled: page >= pages })}
    </nav>
  );
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, step = 1, label = "Cantidad", size = "md", format }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label?: string; size?: "sm" | "md"; format?: (v: number) => string }) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const h = size === "sm" ? "h-8" : "h-10";
  return (
    <div className={cn("inline-flex items-center rounded-sm border border-line-strong bg-white", h)} role="group" aria-label={label}>
      <button type="button" className="flex h-full w-8 cursor-pointer items-center justify-center text-ink-soft hover:text-ink disabled:opacity-30" onClick={() => onChange(clamp(value - step))} disabled={value <= min} aria-label="Disminuir">
        <Minus className="size-3.5" />
      </button>
      <input
        className="h-full w-12 border-x border-line bg-transparent text-center text-sm tabular-nums focus:outline-none"
        value={format ? format(value) : value}
        aria-label={label}
        inputMode="decimal"
        onChange={(e) => {
          const n = Number(e.target.value.replace(",", ".").replace(/[^\d.]/g, ""));
          if (Number.isFinite(n) && n > 0) onChange(clamp(n));
        }}
      />
      <button type="button" className="flex h-full w-8 cursor-pointer items-center justify-center text-ink-soft hover:text-ink disabled:opacity-30" onClick={() => onChange(clamp(value + step))} disabled={value >= max} aria-label="Aumentar">
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

export function Price({ amount, prefix, compareAt, note, size = "md", className }: { amount: number; prefix?: string; compareAt?: number; note?: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const text = { sm: "text-sm", md: "text-[15px]", lg: "text-2xl font-serif" }[size];
  if (!amount) return <span className={cn("text-sm text-ink-soft", className)}>{note ?? "Precio a cotizar"}</span>;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5", className)}>
      {prefix && <span className="text-[12.5px] text-ink-soft">{prefix}</span>}
      <span className={cn("font-medium tabular-nums text-ink", text)}>{formatCLP(amount)}</span>
      {compareAt && compareAt > amount && <s className="text-[13px] text-ink-faint tabular-nums">{formatCLP(compareAt)}</s>}
      {note && <span className="text-[12px] text-ink-soft">{note}</span>}
    </span>
  );
}

export function SectionHeading({ eyebrow, title, description, action, className, as: As = "h2" }: { eyebrow?: string; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string; as?: "h1" | "h2" | "h3" }) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <As className="text-title">{title}</As>
        {description && <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Carrusel horizontal con desplazamiento nativo y botones accesibles. */
export function Carousel({ children, label, className, itemClassName }: { children: ReactNode[]; label: string; className?: string; itemClassName?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = () => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  };
  useEffect(update, [children.length]);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  return (
    <div className={cn("relative", className)} role="region" aria-roledescription="carrusel" aria-label={label}>
      <div ref={ref} onScroll={update} className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-1 sm:-mx-0 sm:scroll-px-0 sm:px-0">
        {children.map((child, i) => (
          <div key={i} className={cn("w-[72%] shrink-0 snap-start sm:w-[42%] md:w-[31%] lg:w-[calc(25%-12px)]", itemClassName)}>
            {child}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute -top-14 right-0 hidden gap-1 sm:flex">
        <button type="button" onClick={() => scroll(-1)} disabled={edges.start} className="pointer-events-auto flex size-9 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-surface text-ink hover:border-ink disabled:cursor-default disabled:opacity-30" aria-label="Anterior">
          <ChevronLeft className="size-4" />
        </button>
        <button type="button" onClick={() => scroll(1)} disabled={edges.end} className="pointer-events-auto flex size-9 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-surface text-ink hover:border-ink disabled:cursor-default disabled:opacity-30" aria-label="Siguiente">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function RangeSlider({ min, max, step = 1000, value, onChange, label, format = formatCLP }: { min: number; max: number; step?: number; value: [number, number]; onChange: (v: [number, number]) => void; label: string; format?: (n: number) => string }) {
  return (
    <div>
      <Slider.Root min={min} max={max} step={step} value={value} onValueChange={(v) => onChange([v[0]!, v[1]!])} className="relative flex h-5 w-full touch-none items-center select-none" aria-label={label}>
        <Slider.Track className="relative h-[3px] grow rounded-full bg-line-strong">
          <Slider.Range className="absolute h-full rounded-full bg-ink" />
        </Slider.Track>
        <Slider.Thumb aria-label={`${label} mínimo`} className="block size-[18px] cursor-grab rounded-full border-2 border-ink bg-white shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-deep" />
        <Slider.Thumb aria-label={`${label} máximo`} className="block size-[18px] cursor-grab rounded-full border-2 border-ink bg-white shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-deep" />
      </Slider.Root>
      <div className="mt-2 flex justify-between text-[13px] text-ink-soft tabular-nums">
        <span>{format(value[0])}</span>
        <span>{format(value[1])}</span>
      </div>
    </div>
  );
}

/** Indicador de pasos compacto. */
export function StepProgress({ steps, current, onStep, className }: { steps: Array<{ id: string; label: string; done?: boolean; disabled?: boolean }>; current: number; onStep?: (i: number) => void; className?: string }) {
  return (
    <ol className={cn("flex w-full items-center gap-1", className)}>
      {steps.map((s, i) => {
        const state = i < current || s.done ? "done" : i === current ? "current" : "todo";
        return (
          <li key={s.id} className="min-w-0 flex-1">
            <button
              type="button"
              disabled={!onStep || s.disabled}
              onClick={() => onStep?.(i)}
              aria-current={state === "current" ? "step" : undefined}
              className="group block w-full cursor-pointer text-left disabled:cursor-default"
            >
              <span className={cn("block h-[3px] rounded-full transition-colors", state === "done" ? "bg-olive-deep" : state === "current" ? "bg-ink" : "bg-line-strong")} />
              <span className={cn("mt-1.5 hidden truncate text-[12px] md:block", state === "current" ? "font-medium text-ink" : "text-ink-soft")}>
                {i + 1}. {s.label}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export interface TimelineEntry {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  state: "done" | "current" | "pending";
  children?: ReactNode;
}

export function Timeline({ entries, className }: { entries: TimelineEntry[]; className?: string }) {
  return (
    <ol className={cn("relative", className)}>
      {entries.map((e, i) => (
        <li key={e.id} className="relative flex gap-4 pb-6 last:pb-0">
          {i < entries.length - 1 && <span aria-hidden className={cn("absolute top-5 left-[9px] h-[calc(100%-12px)] w-px", e.state === "done" ? "bg-olive-deep" : "bg-line-strong")} />}
          <span aria-hidden className={cn("relative z-10 mt-1 flex size-[19px] shrink-0 items-center justify-center rounded-full border-2", e.state === "done" ? "border-olive-deep bg-olive-deep" : e.state === "current" ? "border-terracotta-deep bg-white" : "border-line-strong bg-white")}>
            {e.state === "done" && <svg viewBox="0 0 12 12" className="size-2.5 text-white"><path d="M2.5 6.2l2.2 2.2 4.8-4.9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            {e.state === "current" && <span className="size-2 rounded-full bg-terracotta-deep" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className={cn("text-sm", e.state === "pending" ? "text-ink-soft" : "font-medium text-ink")}>
                {e.title}
                {e.state === "current" && <span className="sr-only"> (etapa actual)</span>}
              </p>
              {e.meta && <span className="text-[12px] text-ink-faint">{e.meta}</span>}
            </div>
            {e.description && <p className="mt-0.5 text-[13px] leading-snug text-ink-soft">{e.description}</p>}
            {e.children}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Swatch({ hex, accentHex, label, selected, onClick, size = "md", disabled, unavailable }: { hex: string; accentHex?: string; label: string; selected?: boolean; onClick?: () => void; size?: "sm" | "md" | "lg"; disabled?: boolean; unavailable?: boolean }) {
  const dim = { sm: "size-5", md: "size-7", lg: "size-9" }[size];
  const inner = (
    <span className={cn("relative block overflow-hidden rounded-full border border-ink/15", dim)} style={{ background: accentHex ? `linear-gradient(135deg, ${hex} 55%, ${accentHex} 55%)` : hex }}>
      {unavailable && <span className="absolute inset-0 m-auto h-px w-[140%] -translate-x-[15%] rotate-[-45deg] bg-ink/60" aria-hidden />}
    </span>
  );
  if (!onClick)
    return (
      <span title={label} className="inline-block">
        {inner}
        <span className="sr-only">{label}</span>
      </span>
    );
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={selected} aria-label={label} title={label} className={cn("cursor-pointer rounded-full p-[3px] transition-shadow disabled:cursor-not-allowed", selected ? "ring-[1.5px] ring-ink" : "hover:ring-1 hover:ring-line-strong")}>
      {inner}
    </button>
  );
}
