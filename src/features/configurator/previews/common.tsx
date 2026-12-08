import type { ReactNode } from "react";
import type { ConfigValues, Db } from "@/domain";
import type { FabricLook } from "@/components/art/fabric-fill";
import { asFabricChoice } from "@/services/configurator/validation";
import { fabricVariant } from "@/services/fabrics";
import { NEUTRAL_LOOK } from "../lib/values";

export interface PreviewLook extends FabricLook {
  /** Nombre de la tela elegida (o undefined si se usa la tela neutra). */
  name?: string;
}

/** Aspecto (color, diseño y textura) de la tela elegida en un campo. */
export function lookFor(db: Db, values: ConfigValues, fieldId: string): PreviewLook {
  const choice = asFabricChoice(values[fieldId]);
  const fv = choice ? fabricVariant(db, choice.fabricId, choice.variantId) : undefined;
  if (!fv) return { ...NEUTRAL_LOOK };
  return { hex: fv.variant.hex, accentHex: fv.variant.accentHex, pattern: fv.fabric.pattern, texture: fv.fabric.texture, name: `${fv.fabric.name} · ${fv.variant.name}` };
}

export interface PreviewProps {
  values: ConfigValues;
  looks: Record<string, PreviewLook>;
  className?: string;
}

export const INK = "#3B3C35";
export const SOFT = "#6B6C62";
export const WALL = "#F1EBE0";
export const FLOOR = "#DDD1BF";
export const WOOD = "#8A6A4F";
export const METAL = "#3F403A";

/** Etiqueta con fondo para anotaciones dentro de las vistas previas. */
export function Tag({ x, y, children, anchor = "middle", size = 11.5 }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; size?: number }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={INK} paintOrder="stroke" stroke="#FBF8F2" strokeWidth={4} strokeLinejoin="round" style={{ fontFamily: "var(--font-sans, system-ui)" }}>
      {children}
    </text>
  );
}

/** Cota simple con topes (sin marcadores para evitar ids duplicados). */
export function DimLine({ x1, y1, x2, y2, color = SOFT }: { x1: number; y1: number; x2: number; y2: number; color?: string }) {
  const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  const t = 4;
  return (
    <g stroke={color} strokeWidth={1}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      {vertical ? (
        <>
          <line x1={x1 - t} y1={y1} x2={x1 + t} y2={y1} />
          <line x1={x2 - t} y1={y2} x2={x2 + t} y2={y2} />
        </>
      ) : (
        <>
          <line x1={x1} y1={y1 - t} x2={x1} y2={y1 + t} />
          <line x1={x2} y1={y2 - t} x2={x2} y2={y2 + t} />
        </>
      )}
    </g>
  );
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
