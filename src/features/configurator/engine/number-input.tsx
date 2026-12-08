"use client";

import { useState } from "react";
import { Input } from "@/components/ui/field";

const parse = (text: string): number | string => {
  const t = text.trim().replace(",", ".");
  if (t === "") return "";
  const n = Number(t);
  return Number.isFinite(n) ? n : text;
};

const display = (value: unknown) => (typeof value === "number" ? String(value).replace(".", ",") : typeof value === "string" ? value : "");

/**
 * Campo numérico con unidad (cm). Acepta coma decimal y conserva el texto
 * mientras se escribe; entrega número cuando es válido o el texto si no lo es
 * (la validación del paso informa el error).
 */
export function MeasureInput({
  id,
  value,
  onChange,
  unit,
  min,
  max,
  step,
  onFocus,
  onBlur,
  describedBy,
  invalid,
  placeholder,
}: {
  id: string;
  value: unknown;
  onChange: (v: number | string) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  onFocus?: () => void;
  onBlur?: () => void;
  describedBy?: string;
  invalid?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState(() => display(value));
  // Sincroniza cambios externos (presets, medidas cargadas) sin pisar lo que se escribe.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if (parse(text) !== value) setText(display(value));
  }
  return (
    <Input
      id={id}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={text}
      placeholder={placeholder}
      suffix={unit}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      data-min={min}
      data-max={max}
      data-step={step}
      onFocus={onFocus}
      onBlur={() => {
        const parsed = parse(text);
        if (typeof parsed === "number") setText(display(parsed));
        onBlur?.();
      }}
      onChange={(e) => {
        setText(e.target.value);
        const parsed = parse(e.target.value);
        setLastValue(parsed);
        onChange(parsed);
      }}
    />
  );
}
