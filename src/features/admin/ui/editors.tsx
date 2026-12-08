"use client";

import { ArrowDown, ArrowUp, Check, ChevronDown, Plus, X } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Popover } from "@/components/ui/overlay";
import { cn } from "@/lib/cn";
import { normalize } from "@/lib/text";

const inputCls =
  "h-9 w-full rounded-sm border border-line-strong bg-white px-2.5 text-[13.5px] text-ink placeholder:text-ink-faint hover:border-ink-faint focus-visible:border-olive-deep focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-olive-deep/30 aria-[invalid=true]:border-danger";

/** Botones subir/bajar accesibles por teclado para reordenar listas. */
export function ReorderButtons({ index, count, onMove, label }: { index: number; count: number; onMove: (from: number, to: number) => void; label: string }) {
  return (
    <span className="inline-flex">
      <IconButton size="sm" label={`Subir ${label}`} disabled={index === 0} onClick={() => onMove(index, index - 1)}>
        <ArrowUp />
      </IconButton>
      <IconButton size="sm" label={`Bajar ${label}`} disabled={index >= count - 1} onClick={() => onMove(index, index + 1)}>
        <ArrowDown />
      </IconButton>
    </span>
  );
}

/** Mueve un elemento dentro de un arreglo (inmutable). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/**
 * Editor de lista de textos (características, cuidados, etiquetas…).
 * - `value`/`onChange`: arreglo de textos.
 * - `placeholder`: texto guía para el nuevo elemento.
 * - `multiline`: usa área de texto para cada elemento.
 */
export function ListEditor({ value, onChange, placeholder = "Agregar…", label, multiline, addLabel = "Agregar" }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; label: string; multiline?: boolean; addLabel?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (!t) return;
    onChange([...value, t]);
    setDraft("");
  };
  return (
    <div className="space-y-1.5" role="group" aria-label={label}>
      {value.length > 0 && (
        <ol className="space-y-1">
          {value.map((item, i) => (
            <li key={i} className="flex items-start gap-1">
              {multiline ? (
                <textarea value={item} rows={2} aria-label={`${label} ${i + 1}`} onChange={(e) => onChange(value.map((v, j) => (j === i ? e.target.value : v)))} className={cn(inputCls, "h-auto min-h-14 py-1.5 leading-snug")} />
              ) : (
                <input value={item} aria-label={`${label} ${i + 1}`} onChange={(e) => onChange(value.map((v, j) => (j === i ? e.target.value : v)))} className={inputCls} />
              )}
              <ReorderButtons index={i} count={value.length} onMove={(a, b) => onChange(moveItem(value, a, b))} label={`elemento ${i + 1}`} />
              <IconButton size="sm" label={`Quitar elemento ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-ink-soft hover:text-danger">
                <X />
              </IconButton>
            </li>
          ))}
        </ol>
      )}
      <div className="flex gap-1.5">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          aria-label={`Nuevo: ${label}`}
          className={inputCls}
        />
        <Button size="sm" variant="secondary" onClick={add} disabled={!draft.trim()} className="h-9">
          <Plus /> {addLabel}
        </Button>
      </div>
    </div>
  );
}

export interface PickerOption {
  value: string;
  label: string;
  hint?: string;
  swatch?: string;
}

/**
 * Selector múltiple con búsqueda (en un panel desplegable) y chips de lo elegido.
 * - `options`: opciones disponibles.
 * - `value`/`onChange`: valores elegidos.
 * - `max`: límite opcional de elementos.
 */
export function MultiPicker({ options, value, onChange, label, placeholder = "Elegir…", max, emptyText = "Nada seleccionado" }: { options: PickerOption[]; value: string[]; onChange: (v: string[]) => void; label: string; placeholder?: string; max?: number; emptyText?: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const id = useId();
  const byValue = useMemo(() => new Map(options.map((o) => [o.value, o])), [options]);
  const shown = useMemo(() => {
    const t = normalize(q);
    return options.filter((o) => !t || normalize(`${o.label} ${o.hint ?? ""}`).includes(t)).slice(0, 80);
  }, [options, q]);
  const full = max != null && value.length >= max;
  return (
    <div className="space-y-1.5">
      {value.length === 0 && <p className="text-[12.5px] text-ink-faint">{emptyText}</p>}
      <div className={cn("flex flex-wrap items-center gap-1", value.length === 0 && "hidden")} aria-label={`${label}: seleccionados`} role="list">
        {value.map((v) => {
          const o = byValue.get(v);
          return (
            <span key={v} role="listitem" className="inline-flex h-7 items-center gap-1 rounded-full border border-line-strong bg-white pr-0.5 pl-2.5 text-[12.5px] text-ink">
              {o?.swatch && <span className="size-3 rounded-full border border-ink/10" style={{ background: o.swatch }} aria-hidden />}
              {o?.label ?? v}
              <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} className="grid size-6 cursor-pointer place-items-center rounded-full text-ink-faint hover:bg-linen hover:text-ink" aria-label={`Quitar ${o?.label ?? v}`}>
                <X className="size-3" aria-hidden />
              </button>
            </span>
          );
        })}
      </div>
      <Popover
        open={open}
        onOpenChange={setOpen}
        className="w-[min(22rem,calc(100vw-2rem))] p-0"
        trigger={
          <button type="button" className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border border-line-strong bg-white px-2.5 text-[13px] text-ink hover:border-ink" aria-haspopup="listbox" aria-controls={open ? id : undefined}>
            {placeholder} <ChevronDown className="size-3.5 text-ink-soft" aria-hidden />
          </button>
        }
      >
        <div className="border-b border-line p-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" aria-label={`Buscar en ${label}`} className={inputCls} autoFocus />
        </div>
        <ul id={id} role="listbox" aria-multiselectable aria-label={label} className="max-h-72 overflow-y-auto p-1">
          {shown.length === 0 && <li className="px-2 py-3 text-center text-[12.5px] text-ink-soft">Sin coincidencias</li>}
          {shown.map((o) => {
            const on = value.includes(o.value);
            return (
              <li key={o.value} role="option" aria-selected={on}>
                <button
                  type="button"
                  disabled={!on && full}
                  onClick={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] hover:bg-linen disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className={cn("grid size-4 shrink-0 place-items-center rounded-xs border", on ? "border-olive-deep bg-olive-deep text-white" : "border-line-strong bg-white")} aria-hidden>
                    {on && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  {o.swatch && <span className="size-3.5 shrink-0 rounded-full border border-ink/10" style={{ background: o.swatch }} aria-hidden />}
                  <span className="min-w-0 flex-1 truncate text-ink">{o.label}</span>
                  {o.hint && <span className="shrink-0 text-[11.5px] text-ink-faint">{o.hint}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {max != null && <p className="border-t border-line px-3 py-1.5 text-[11.5px] text-ink-soft">Máximo {max}.</p>}
      </Popover>
    </div>
  );
}

/** Valida un color hexadecimal #RRGGBB. */
export const isHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

/** Campo de color: selector nativo + texto hexadecimal. */
export function ColorField({ value, onChange, label, id, invalid }: { value: string; onChange: (v: string) => void; label: string; id?: string; invalid?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <input type="color" value={isHex(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label={`${label} (selector)`} className="h-9 w-10 shrink-0 cursor-pointer rounded-sm border border-line-strong bg-white p-0.5" />
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} aria-invalid={invalid || (value !== "" && !isHex(value)) || undefined} placeholder="#RRGGBB" className={cn(inputCls, "font-mono uppercase")} maxLength={7} />
    </div>
  );
}

/**
 * Barra de guardado fija al pie (aparece cuando hay cambios sin guardar).
 * - `dirty`: hay cambios pendientes.
 * - `onReset`: descarta los cambios.
 * - `saving`: muestra el botón en carga.
 * - `form`: id del formulario a enviar (si el botón está fuera del `<form>`).
 */
export function SaveBar({ dirty, onReset, saving, form, label = "Guardar cambios", extra }: { dirty: boolean; onReset?: () => void; saving?: boolean; form?: string; label?: string; extra?: ReactNode }) {
  return (
    <div className={cn("sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-canvas/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8", !dirty && "opacity-90")}>
      <p className="mr-auto text-[12.5px] text-ink-soft" aria-live="polite">
        {dirty ? "Hay cambios sin guardar." : "Sin cambios pendientes."}
      </p>
      {extra}
      {onReset && (
        <Button variant="ghost" size="sm" onClick={onReset} disabled={!dirty || saving}>
          Descartar
        </Button>
      )}
      <Button type="submit" form={form} size="sm" loading={saving} disabled={!dirty}>
        {label}
      </Button>
    </div>
  );
}

/** Etiqueta + control compacto para formularios densos del panel. */
export function MiniField({ label, htmlFor, children, error, help, className }: { label: ReactNode; htmlFor?: string; children: ReactNode; error?: string; help?: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-[12.5px] font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-[12px] text-danger">
          {error}
        </p>
      ) : help ? (
        <p className="mt-1 text-[12px] leading-snug text-ink-soft">{help}</p>
      ) : null}
    </div>
  );
}

export { inputCls as adminInputClass };
