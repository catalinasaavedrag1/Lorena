"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import type { AdvisorContext, RoomType } from "@/domain";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Select } from "@/components/ui/field";
import { ROOM_TYPE_LABELS, STYLE_OPTIONS } from "@/data/vocabulary";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { BUDGET_LABELS } from "@/services/advisor";
import type { HomeFlags } from "./advisor-rules";

function Chip({ on, onClick, hex, children }: { on: boolean; onClick: () => void; hex?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive",
        on ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink",
      )}
    >
      {hex && <span className="size-3 rounded-full ring-1 ring-black/10" style={{ background: hex }} aria-hidden />}
      {children}
      {on && <Check className="size-3" aria-hidden />}
    </button>
  );
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Panel de contexto del asesor: espacio, estilos, colores, presupuesto y hogar. */
export function ContextPanel({
  context,
  onChange,
  flags,
  onFlags,
  preferences,
  idPrefix = "ctx",
}: {
  context: AdvisorContext;
  onChange: (c: AdvisorContext) => void;
  flags: HomeFlags;
  onFlags: (f: HomeFlags) => void;
  preferences?: { styles: string[]; colors: string[] };
  idPrefix?: string;
}) {
  const colors = useQuery((db) => db.attributes.find((a) => a.id === "color")?.values ?? [], []);
  const hasPrefs = !!preferences && (preferences.styles.length > 0 || preferences.colors.length > 0);
  return (
    <div className="space-y-6 text-sm">
      <div>
        <label htmlFor={`${idPrefix}-room`} className="mb-1.5 block text-[13px] font-medium text-ink">
          Espacio
        </label>
        <Select id={`${idPrefix}-room`} value={context.room ?? ""} onChange={(e) => onChange({ ...context, room: (e.target.value || undefined) as RoomType | undefined })}>
          <option value="">Sin definir</option>
          {Object.entries(ROOM_TYPE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      </div>

      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-ink">Estilos</legend>
        <div className="flex flex-wrap gap-1.5">
          {STYLE_OPTIONS.map((s) => (
            <Chip key={s} on={context.styles.includes(s)} onClick={() => onChange({ ...context, styles: toggle(context.styles, s) })}>
              {s}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-ink">Colores</legend>
        <div className="flex flex-wrap gap-1.5">
          {colors.map((c) => (
            <Chip key={c.id} hex={c.hex} on={context.colors.includes(c.label)} onClick={() => onChange({ ...context, colors: toggle(context.colors, c.label) })}>
              {c.label}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-ink">Presupuesto por producto</legend>
        <div className="flex flex-wrap gap-1.5">
          <Chip on={!context.budget} onClick={() => onChange({ ...context, budget: undefined })}>
            Sin límite
          </Chip>
          {(Object.keys(BUDGET_LABELS) as Array<keyof typeof BUDGET_LABELS>).map((b) => (
            <Chip key={b} on={context.budget === b} onClick={() => onChange({ ...context, budget: b })}>
              {BUDGET_LABELS[b]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-[13px] font-medium text-ink">Tu hogar</legend>
        <Switch id={`${idPrefix}-pets`} checked={flags.pets} onCheckedChange={(pets) => onFlags({ ...flags, pets })} label="Tengo mascotas" description="Priorizamos telas antimanchas o aptas para mascotas." />
        <Switch id={`${idPrefix}-kids`} checked={flags.kids} onCheckedChange={(kids) => onFlags({ ...flags, kids })} label="Hay niños pequeños" description="Sumamos consejos de seguridad y limpieza." />
      </fieldset>

      {hasPrefs && (
        <Button variant="secondary" size="sm" onClick={() => onChange({ ...context, styles: [...new Set([...context.styles, ...preferences!.styles])], colors: [...new Set([...context.colors, ...preferences!.colors])] })}>
          Usar mis preferencias guardadas
        </Button>
      )}
      <p className="text-[12.5px] leading-relaxed text-ink-faint">El contexto se aplica a tu próximo mensaje. Mascotas y niños se agregan como una línea visible al final del mensaje.</p>
    </div>
  );
}
