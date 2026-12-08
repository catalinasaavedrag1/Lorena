import type { ReactNode } from "react";
import { Badge } from "@/components/ui/feedback";
import type { Tone } from "@/data/vocabulary";

/**
 * Insignia de estado con los tonos del vocabulario.
 * - Con `map` + `value`: usa la etiqueta y el tono del vocabulario
 *   (p. ej. `<StatusBadge map={QUOTE_STATUS} value={q.status} />`).
 * - Con `tone` + `children`: insignia libre.
 */
export function StatusBadge<K extends string>(
  props:
    | { map: Record<K, { label: string; tone: Tone }>; value: K; className?: string; dot?: boolean }
    | { tone: Tone; children: ReactNode; className?: string; dot?: boolean },
) {
  if ("map" in props) {
    const entry = props.map[props.value];
    return (
      <Badge tone={entry?.tone ?? "neutral"} dot={props.dot ?? true} className={props.className}>
        {entry?.label ?? props.value}
      </Badge>
    );
  }
  return (
    <Badge tone={props.tone} dot={props.dot ?? true} className={props.className}>
      {props.children}
    </Badge>
  );
}

/** Insignia activo/inactivo. */
export function ActiveBadge({ active, on = "Activo", off = "Inactivo" }: { active: boolean; on?: string; off?: string }) {
  return (
    <Badge tone={active ? "success" : "neutral"} dot>
      {active ? on : off}
    </Badge>
  );
}
