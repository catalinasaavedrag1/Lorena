/**
 * Definiciones SVG de textura y diseño de tela. Se generan a partir de los
 * datos maestros (color, diseño, textura): no hay imágenes externas.
 */
import type { PatternKind, TextureKind } from "@/domain";
import { mix, shade } from "@/lib/color";

export interface FabricLook {
  hex: string;
  accentHex?: string;
  pattern?: PatternKind | string;
  texture?: TextureKind | string;
}

/** Convierte el id de React en un id válido para url(#…). */
export const svgId = (raw: string) => `f${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;

function PatternMotif({ pattern, hex, accent, s }: { pattern: string; hex: string; accent: string; s: number }) {
  const dark = shade(hex, -0.14);
  switch (pattern) {
    case "rayas":
      return (
        <>
          <rect x={s * 0.1} width={s * 0.16} height={s} fill={accent} opacity={0.85} />
          <rect x={s * 0.32} width={s * 0.04} height={s} fill={accent} opacity={0.55} />
        </>
      );
    case "cuadros":
      return (
        <>
          <rect width={s * 0.5} height={s} fill={accent} opacity={0.35} />
          <rect width={s} height={s * 0.5} fill={accent} opacity={0.35} />
          <rect width={s * 0.5} height={s * 0.5} fill={accent} opacity={0.25} />
        </>
      );
    case "espiga":
      return (
        <g stroke={dark} strokeWidth={s * 0.06} opacity={0.55} fill="none">
          <path d={`M0 ${s * 0.25} L${s * 0.25} 0 M0 ${s * 0.75} L${s * 0.5} ${s * 0.25} M${s * 0.25} ${s} L${s * 0.5} ${s * 0.75}`} />
          <path d={`M${s * 0.5} ${s * 0.25} L${s * 0.75} ${s * 0.5} M${s * 0.5} 0 L${s} ${s * 0.5} M${s * 0.75} 0 L${s} ${s * 0.25} M${s * 0.5} ${s * 0.75} L${s * 0.75} ${s}`} />
        </g>
      );
    case "floral": {
      const r = s * 0.09;
      const flower = (cx: number, cy: number, k: string) => (
        <g key={k} fill={accent}>
          {[0, 72, 144, 216, 288].map((a) => {
            // Redondeo: Math.cos/sin pueden diferir en el último decimal entre servidor y navegador (hidratación).
            const px = Math.round((cx + Math.cos((a * Math.PI) / 180) * r) * 1000) / 1000;
            const py = Math.round((cy + Math.sin((a * Math.PI) / 180) * r) * 1000) / 1000;
            return <ellipse key={a} cx={px} cy={py} rx={r * 0.75} ry={r * 0.5} transform={`rotate(${a} ${px} ${py})`} opacity={0.8} />;
          })}
          <circle cx={cx} cy={cy} r={r * 0.45} fill={shade(accent, -0.3)} />
        </g>
      );
      return (
        <>
          {flower(s * 0.25, s * 0.28, "a")}
          {flower(s * 0.75, s * 0.76, "b")}
          <path d={`M${s * 0.35} ${s * 0.4} q ${s * 0.1} ${s * 0.15} ${s * 0.3} ${s * 0.22}`} stroke={shade(accent, -0.2)} strokeWidth={s * 0.02} fill="none" opacity={0.6} />
        </>
      );
    }
    case "geometrico":
      return (
        <g fill="none" stroke={accent} strokeWidth={s * 0.05} opacity={0.75}>
          <path d={`M${s * 0.5} ${s * 0.08} L${s * 0.92} ${s * 0.5} L${s * 0.5} ${s * 0.92} L${s * 0.08} ${s * 0.5} Z`} />
          <circle cx={s * 0.5} cy={s * 0.5} r={s * 0.08} fill={accent} stroke="none" />
        </g>
      );
    case "damasco":
      return (
        <g fill={dark} opacity={0.32}>
          <path d={`M${s * 0.5} ${s * 0.08} C ${s * 0.68} ${s * 0.25}, ${s * 0.7} ${s * 0.38}, ${s * 0.5} ${s * 0.5} C ${s * 0.3} ${s * 0.38}, ${s * 0.32} ${s * 0.25}, ${s * 0.5} ${s * 0.08} Z`} />
          <path d={`M${s * 0.5} ${s * 0.5} C ${s * 0.75} ${s * 0.6}, ${s * 0.72} ${s * 0.82}, ${s * 0.5} ${s * 0.92} C ${s * 0.28} ${s * 0.82}, ${s * 0.25} ${s * 0.6}, ${s * 0.5} ${s * 0.5} Z`} />
          <circle cx={0} cy={s * 0.5} r={s * 0.1} />
          <circle cx={s} cy={s * 0.5} r={s * 0.1} />
        </g>
      );
    case "ikat":
      return (
        <g fill={accent} opacity={0.7}>
          <path d={`M${s * 0.5} ${s * 0.1} L${s * 0.72} ${s * 0.5} L${s * 0.5} ${s * 0.9} L${s * 0.28} ${s * 0.5} Z`} />
          <path d={`M${s * 0.5} ${s * 0.3} L${s * 0.6} ${s * 0.5} L${s * 0.5} ${s * 0.7} L${s * 0.4} ${s * 0.5} Z`} fill={hex} opacity={0.9} />
          <rect x={s * 0.47} y={0} width={s * 0.06} height={s * 0.1} />
        </g>
      );
    default:
      return null;
  }
}

function TextureMotif({ texture, hex, s }: { texture: string; hex: string; s: number }) {
  const light = shade(hex, 0.22);
  const dark = shade(hex, -0.18);
  switch (texture) {
    case "lino":
      return (
        <g strokeWidth={0.6} opacity={0.45}>
          <path d={`M0 ${s * 0.2} H${s} M0 ${s * 0.55} H${s * 0.6} M${s * 0.3} ${s * 0.8} H${s}`} stroke={dark} />
          <path d={`M${s * 0.15} 0 V${s} M${s * 0.62} 0 V${s * 0.7}`} stroke={light} />
        </g>
      );
    case "boucle":
      return (
        <g fill="none" stroke={light} strokeWidth={0.9} opacity={0.75}>
          <circle cx={s * 0.22} cy={s * 0.25} r={s * 0.09} />
          <circle cx={s * 0.7} cy={s * 0.2} r={s * 0.08} />
          <circle cx={s * 0.48} cy={s * 0.6} r={s * 0.1} />
          <circle cx={s * 0.12} cy={s * 0.82} r={s * 0.07} />
          <circle cx={s * 0.85} cy={s * 0.75} r={s * 0.09} />
        </g>
      );
    case "chenilla":
      return <path d={`M${s * 0.25} 0 V${s} M${s * 0.75} 0 V${s}`} stroke={dark} strokeWidth={s * 0.12} opacity={0.18} />;
    case "lona":
    case "jacquard":
      return <path d={`M0 ${s / 2} H${s} M${s / 2} 0 V${s}`} stroke={dark} strokeWidth={0.6} opacity={0.35} />;
    case "tweed":
      return (
        <g opacity={0.6}>
          <rect x={s * 0.1} y={s * 0.2} width={1.4} height={1.4} fill={dark} />
          <rect x={s * 0.6} y={s * 0.1} width={1.4} height={1.4} fill={light} />
          <rect x={s * 0.4} y={s * 0.55} width={1.4} height={1.4} fill={dark} />
          <rect x={s * 0.8} y={s * 0.7} width={1.4} height={1.4} fill={light} />
          <rect x={s * 0.2} y={s * 0.85} width={1.4} height={1.4} fill={dark} />
        </g>
      );
    case "punto":
      return <path d={`M0 ${s * 0.2} L${s * 0.25} ${s * 0.55} L${s * 0.5} ${s * 0.2} L${s * 0.75} ${s * 0.55} L${s} ${s * 0.2}`} stroke={dark} strokeWidth={0.9} fill="none" opacity={0.4} />;
    default:
      return null;
  }
}

/**
 * Inserta en <defs> un patrón de tela y devuelve su id. El patrón combina
 * color base, diseño (rayas, cuadros, floral…) y textura (lino, bouclé…).
 */
export function FabricPatternDef({ id, look, scale = 1 }: { id: string; look: FabricLook; scale?: number }) {
  const pattern = look.pattern ?? "liso";
  const texture = look.texture ?? "algodon";
  const accent = look.accentHex ?? shade(look.hex, -0.35);
  const ps = (pattern === "liso" ? 14 : pattern === "rayas" ? 26 : pattern === "cuadros" ? 30 : pattern === "espiga" ? 12 : 44) * scale;
  const ts = 10 * scale;
  const sheen = texture === "terciopelo" || texture === "saten" || texture === "chenilla";
  return (
    <>
      <pattern id={`${id}-t`} width={ts} height={ts} patternUnits="userSpaceOnUse">
        <TextureMotif texture={texture} hex={look.hex} s={ts} />
      </pattern>
      <pattern id={`${id}-p`} width={ps} height={ps} patternUnits="userSpaceOnUse">
        <rect width={ps} height={ps} fill={look.hex} />
        <PatternMotif pattern={pattern} hex={look.hex} accent={accent} s={ps} />
        <rect width={ps} height={ps} fill={`url(#${id}-t)`} />
      </pattern>
      {sheen && (
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={texture === "saten" ? 0.28 : 0.2} />
          <stop offset="0.45" stopColor="#fff" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.14} />
        </linearGradient>
      )}
    </>
  );
}

/** Relleno a usar en formas: `url(#id-p)`. */
export const fabricFill = (id: string) => `url(#${id}-p)`;
export const hasSheen = (look: FabricLook) => look.texture === "terciopelo" || look.texture === "saten" || look.texture === "chenilla";

/** Tono de fondo cálido para acompañar el color de la tela. */
export const backdropFor = (hex: string) => mix(hex, "#F5F0E7", 0.82);
