"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";

/**
 * Campo numérico tolerante a la escritura (acepta coma decimal y estados
 * intermedios como "1,"). Solo notifica valores válidos.
 */
export function NumInput({
  value,
  onChange,
  min,
  max,
  suffix,
  prefixNode,
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "min" | "max" | "type"> & {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  suffix?: ReactNode;
  prefixNode?: ReactNode;
}) {
  const [text, setText] = useState(() => format(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    if (parse(text) !== value) setText(format(value));
  }
  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={text}
      suffix={suffix}
      prefixNode={prefixNode}
      className={cn("tabular-nums", className)}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const n = parse(t);
        if (n == null) return;
        if (min != null && n < min) return;
        if (max != null && n > max) return;
        onChange(n);
      }}
      onBlur={(e) => {
        setText(format(value));
        props.onBlur?.(e);
      }}
    />
  );
}

function parse(t: string): number | null {
  const clean = t.trim().replace(/\./g, (m, i, s: string) => (s.includes(",") ? "" : m)).replace(",", ".");
  if (!clean || clean === "-" || clean.endsWith(".")) return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

const format = (n: number) => (Number.isFinite(n) ? String(n).replace(".", ",") : "");

/** Encabezado de sección dentro de una vista de detalle. */
export function SectionTitle({ children, action, id, className }: { children: ReactNode; action?: ReactNode; id?: string; className?: string }) {
  return (
    <div className={cn("mb-3 flex flex-wrap items-center justify-between gap-2", className)}>
      <h2 id={id} className="font-serif text-lg text-ink">
        {children}
      </h2>
      {action}
    </div>
  );
}

/** Lista de pares etiqueta/valor compacta. */
export function Facts({ items, className }: { items: Array<{ label: ReactNode; value: ReactNode } | null | false | undefined>; className?: string }) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(8rem,auto)_1fr]", className)}>
      {items.filter((it): it is { label: ReactNode; value: ReactNode } => !!it).map((it, i) => (
        <div key={i} className="contents">
          <dt className="text-ink-soft">{it.label}</dt>
          <dd className="text-ink">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const PRINT_CSS =
  "@media print{body *{visibility:hidden!important}.ops-print-doc,.ops-print-doc *{visibility:visible!important}.ops-print-doc{position:absolute;left:0;top:0;width:100%;padding:12mm}@page{margin:10mm}}";

/**
 * Documento que solo aparece al imprimir. Oculta el resto de la página
 * (incluida la estructura del panel) sin depender de clases externas.
 */
export function PrintOnly({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <div className={cn("ops-print-doc hidden text-[12px] leading-snug text-ink print:block", className)} aria-label={label} role="document">
      <style>{PRINT_CSS}</style>
      {children}
    </div>
  );
}
