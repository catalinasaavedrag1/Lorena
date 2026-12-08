/**
 * Ilustraciones pequeñas (SVG de línea) para las opciones de los
 * configuradores: cabezales, largos, formas de mesa, terminaciones, forros,
 * muebles, tipos de funda, formas de cojín y rellenos. La clave viene de
 * `FieldOption.icon` o, si no existe, de `<campo>:<valor>`.
 */
import type { ReactNode } from "react";
import type { ConfiguratorField, FieldOption } from "@/domain";
import { cn } from "@/lib/cn";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const SOFT = { fill: "currentColor", opacity: 0.14 } as const;

// ——— Primitivas reutilizables
const rail = <path {...S} d="M6 7 H42" />;
const panelPair = (top = 9, bottom = 33) => (
  <>
    <path {...SOFT} d={`M8 ${top} h11 c-2 8 1 16 0 ${bottom - top} h-11z`} />
    <path {...SOFT} d={`M29 ${top} h11 v${bottom - top} h-11 c1-8 -2-16 0-${bottom - top}z`} />
  </>
);

function sofa(width: number, opts: { arms?: boolean; back?: boolean; l?: boolean; u?: boolean; chaise?: boolean } = {}) {
  const { arms = true, back = true } = opts;
  const x = 24 - width / 2;
  return (
    <>
      {back && <rect {...S} x={x + 3} y={10} width={width - 6} height={10} rx={2} />}
      <rect {...SOFT} x={x + 3} y={18} width={width - 6} height={8} />
      <path {...S} d={`M${x + 3} 26 h${width - 6} v4 h-${width - 6}z`} />
      {arms && (
        <>
          <rect {...S} x={x} y={15} width={4} height={15} rx={1.5} />
          <rect {...S} x={x + width - 4} y={15} width={4} height={15} rx={1.5} />
        </>
      )}
      {opts.l && <path {...S} d={`M${x + width - 4} 22 h6 v8 h-6`} />}
      {opts.u && (
        <>
          <path {...S} d={`M${x} 22 h-4 v8 h4`} />
          <path {...S} d={`M${x + width} 22 h4 v8 h-4`} />
        </>
      )}
      {opts.chaise && <path {...S} d={`M${x + width - 14} 26 l4 6 h12 v-6`} />}
      <path {...S} d={`M${x + 2} 30 v3 M${x + width - 2} 30 v3`} />
    </>
  );
}

const ICONS: Record<string, ReactNode> = {
  // Ambientes
  "room-living": sofa(30),
  "room-dormitorio": (
    <>
      <rect {...S} x={8} y={12} width={32} height={8} rx={2} />
      <rect {...SOFT} x={8} y={20} width={32} height={8} />
      <path {...S} d="M6 20 h36 v8 h-36z M8 28 v4 M40 28 v4" />
      <rect {...S} x={11} y={15} width={9} height={4} rx={2} />
    </>
  ),
  "room-comedor": (
    <>
      <path {...S} d="M8 16 h32 M12 16 v16 M36 16 v16" />
      <path {...S} d="M4 20 v12 M4 24 h5 M44 20 v12 M44 24 h-5" />
      <circle {...SOFT} cx={24} cy={12} r={4} />
    </>
  ),
  "room-oficina": (
    <>
      <path {...S} d="M6 20 h28 M10 20 v12 M30 20 v12" />
      <rect {...S} x={14} y={8} width={14} height={10} rx={1} />
      <path {...S} d="M38 14 h6 v8 h-6z M41 22 v10" />
    </>
  ),
  "room-otro": (
    <>
      <path {...S} d="M8 20 L24 8 L40 20 V33 H8 Z" />
      <rect {...SOFT} x={20} y={23} width={8} height={10} />
    </>
  ),
  // Cabezales de cortina
  "heading-onda": (
    <>
      {rail}
      <path {...S} d="M8 11 q3 -4 6 0 t6 0 t6 0 t6 0 t6 0" />
      <path {...SOFT} d="M8 11 q3 -4 6 0 t6 0 t6 0 t6 0 t6 0 V33 H8z" />
    </>
  ),
  "heading-pliegues": (
    <>
      {rail}
      <path {...SOFT} d="M8 9 H40 V33 H8z" />
      {[12, 20, 28, 36].map((x) => (
        <path key={x} {...S} d={`M${x - 1.5} 9 v6 l1.5 2 l1.5 -2 v-6 M${x} 17 v16`} />
      ))}
    </>
  ),
  "heading-argollas": (
    <>
      <path {...S} d="M4 8 H44" strokeWidth={2.2} />
      {[10, 18, 26, 34].map((x) => (
        <circle key={x} {...S} cx={x} cy={9} r={2.4} />
      ))}
      <path {...SOFT} d="M7 11 H39 V33 H7z" />
      <path {...S} d="M14 12 v21 M22 12 v21 M30 12 v21" opacity={0.5} />
    </>
  ),
  "heading-cinta": (
    <>
      {rail}
      <path {...SOFT} d="M8 9 H40 V33 H8z" />
      <path {...S} d="M8 12 H40" strokeDasharray="1.5 1.5" />
      <path {...S} d="M11 9 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3 l1 3 l1 -3" />
    </>
  ),
  "heading-presillas": (
    <>
      <path {...S} d="M4 8 H44" strokeWidth={2.2} />
      {[10, 17, 24, 31, 38].map((x) => (
        <path key={x} {...S} d={`M${x - 1.5} 12 v-6 h3 v6`} />
      ))}
      <path {...SOFT} d="M7 12 H41 V33 H7z" />
    </>
  ),
  "heading-visillo": (
    <>
      {rail}
      <path {...S} d="M8 9 H40 V33 H8z" strokeDasharray="2 2" opacity={0.7} />
      <path {...S} d="M14 10 v22 M22 10 v22 M30 10 v22" opacity={0.35} />
    </>
  ),
  "heading-blackout": (
    <>
      {rail}
      <path fill="currentColor" opacity={0.55} d="M8 9 H40 V33 H8z" />
    </>
  ),
  "heading-doble": (
    <>
      <path {...S} d="M6 6 H42 M6 10 H42" />
      <path {...S} d="M8 11 H40 V33 H8z" strokeDasharray="2 2" opacity={0.6} />
      {panelPair(11, 33)}
    </>
  ),
  // Largos
  "length-alfeizar": (
    <>
      {rail}
      <rect {...S} x={14} y={10} width={20} height={14} />
      <path {...S} d="M12 24 H36 M4 33 H44" />
      {panelPair(9, 24)}
    </>
  ),
  "length-bajo": (
    <>
      {rail}
      <rect {...S} x={14} y={10} width={20} height={14} />
      <path {...S} d="M12 24 H36 M4 33 H44" />
      {panelPair(9, 28)}
    </>
  ),
  "length-piso": (
    <>
      {rail}
      <rect {...S} x={14} y={10} width={20} height={14} />
      <path {...S} d="M4 33 H44" />
      {panelPair(9, 32)}
    </>
  ),
  "length-caida": (
    <>
      {rail}
      <rect {...S} x={14} y={10} width={20} height={14} />
      <path {...S} d="M4 33 H44" />
      {panelPair(9, 33)}
      <path {...SOFT} d="M6 33 q3 -3 15 0z M27 33 q12 -3 15 0z" />
    </>
  ),
  // Mesas
  "table-rect": (
    <>
      <rect {...SOFT} x={4} y={8} width={40} height={22} rx={1} />
      <rect {...S} x={10} y={12} width={28} height={14} />
    </>
  ),
  "table-square": (
    <>
      <rect {...SOFT} x={9} y={4} width={30} height={30} rx={1} />
      <rect {...S} x={15} y={10} width={18} height={18} />
    </>
  ),
  "table-round": (
    <>
      <circle {...SOFT} cx={24} cy={19} r={15} />
      <circle {...S} cx={24} cy={19} r={9} />
    </>
  ),
  "table-oval": (
    <>
      <ellipse {...SOFT} cx={24} cy={19} rx={21} ry={13} />
      <ellipse {...S} cx={24} cy={19} rx={14} ry={7} />
    </>
  ),
  // Bordes y terminaciones
  "edge-simple": (
    <>
      <path {...SOFT} d="M6 8 H42 V30 H6z" />
      <path {...S} d="M6 8 H42 V30 H6z M9 11 H39 V27 H9z" strokeDasharray="0" />
    </>
  ),
  "edge-mitre": (
    <>
      <path {...SOFT} d="M6 8 H42 V30 H6z" />
      <path {...S} d="M6 8 H42 V30 H6z M11 13 H37 V25 H11z M6 8 L11 13 M42 8 L37 13 M42 30 L37 25 M6 30 L11 25" />
    </>
  ),
  "edge-piping": (
    <>
      <path {...SOFT} d="M6 8 H42 V30 H6z" />
      <path {...S} d="M6 8 H42 V30 H6z" strokeWidth={3} />
    </>
  ),
  "edge-fringe": (
    <>
      <path {...SOFT} d="M6 6 H42 V26 H6z" />
      <path {...S} d="M6 6 H42 V26 H6z" />
      <path {...S} d="M8 26 v6 M12 26 v6 M16 26 v6 M20 26 v6 M24 26 v6 M28 26 v6 M32 26 v6 M36 26 v6 M40 26 v6" strokeWidth={1} />
    </>
  ),
  "edge-scallop": (
    <>
      <path {...SOFT} d="M6 6 H42 V26 q-3 4 -6 0 q-3 4 -6 0 q-3 4 -6 0 q-3 4 -6 0 q-3 4 -6 0 q-3 4 -6 0z" />
      <path {...S} d="M6 6 H42 V26 q-3 4 -6 0 q-3 4 -6 0 q-3 4 -6 0 q-3 4 -6 0 q-3 4 -6 0 q-3 4 -6 0z" />
    </>
  ),
  "edge-hemstitch": (
    <>
      <path {...SOFT} d="M6 8 H42 V30 H6z" />
      <path {...S} d="M6 8 H42 V30 H6z" />
      <path {...S} d="M9 24 H39" strokeDasharray="1 1.5" />
    </>
  ),
  // Sábanas
  "set-full": (
    <>
      <rect {...S} x={6} y={14} width={36} height={16} rx={2} />
      <path {...SOFT} d="M6 20 H42 V30 H6z" />
      <rect {...S} x={9} y={9} width={12} height={6} rx={3} />
      <rect {...S} x={27} y={9} width={12} height={6} rx={3} />
    </>
  ),
  "set-fitted": (
    <>
      <path {...SOFT} d="M6 14 H42 V26 H6z" />
      <path {...S} d="M6 14 H42 V26 H6z M6 26 q2 3 5 3 M42 26 q-2 3 -5 3" />
    </>
  ),
  "set-flat": (
    <>
      <path {...SOFT} d="M6 10 H42 V32 H6z" />
      <path {...S} d="M6 10 H42 V32 H6z M6 15 H42" />
    </>
  ),
  "set-pillow": (
    <>
      <rect {...SOFT} x={8} y={12} width={32} height={16} rx={6} />
      <rect {...S} x={8} y={12} width={32} height={16} rx={6} />
      <path {...S} d="M32 12 v16" strokeDasharray="1.5 1.5" />
    </>
  ),
  // Muebles
  "furn-sofa-2": sofa(26),
  "furn-sofa-3": sofa(34),
  "furn-sofa-4": sofa(40),
  "furn-seccional-l": sofa(32, { l: true }),
  "furn-sofa-u": sofa(28, { u: true }),
  "furn-chaise-longue": (
    <>
      <path {...S} d="M8 12 q0 -3 3 -3 h4 v13 h22 v4 H8z" />
      <path {...SOFT} d="M15 18 H37 V26 H15z" />
      <path {...S} d="M10 26 v4 M36 26 v4" />
    </>
  ),
  "furn-sillon": sofa(20),
  "furn-sitial": (
    <>
      <path {...S} d="M15 22 v-10 q0 -5 5 -5 h8 q5 0 5 5 v10" />
      <path {...S} d="M12 16 q-1 -4 3 -4 M36 16 q1 -4 -3 -4" />
      <rect {...SOFT} x={14} y={20} width={20} height={7} />
      <path {...S} d="M12 16 v12 h24 v-12 M14 28 l-1 4 M34 28 l1 4" />
    </>
  ),
  "furn-silla": (
    <>
      <path {...S} d="M16 6 v14 h16 v-14 M16 10 h16" />
      <rect {...SOFT} x={15} y={19} width={18} height={4} />
      <path {...S} d="M15 23 h18 M16 23 l-1 10 M32 23 l1 10" />
    </>
  ),
  "furn-respaldo": (
    <>
      <path {...SOFT} d="M8 26 V12 q0 -5 5 -5 h22 q5 0 5 5 V26z" />
      <path {...S} d="M8 26 V12 q0 -5 5 -5 h22 q5 0 5 5 V26 M16 9 v15 M24 9 v15 M32 9 v15" />
      <path {...S} d="M5 26 h38 v5 h-38z" />
    </>
  ),
  "furn-banqueta": (
    <>
      <rect {...SOFT} x={8} y={14} width={32} height={8} rx={3} />
      <rect {...S} x={8} y={14} width={32} height={8} rx={3} />
      <path {...S} d="M11 22 v10 M37 22 v10 M11 28 h26" />
    </>
  ),
  "furn-otro": (
    <>
      <rect {...S} x={10} y={10} width={28} height={20} rx={4} strokeDasharray="3 2" />
      <path {...S} d="M21 17 q0 -3 3 -3 q3 0 3 3 q0 2 -3 3 v2 M24 25 v0.5" />
    </>
  ),
  // Fundas
  "cover-ajustada": (
    <>
      {sofa(34)}
      <path {...S} d="M8 15 v15 M40 15 v15" strokeWidth={2.2} />
    </>
  ),
  "cover-holgada": (
    <>
      <path {...SOFT} d="M6 14 q2 -5 6 -5 h24 q4 0 6 5 v18 q-6 2 -9 0 q-6 2 -9 0 q-6 2 -9 0 q-6 2 -9 0z" />
      <path {...S} d="M6 14 q2 -5 6 -5 h24 q4 0 6 5 v18 q-6 2 -9 0 q-6 2 -9 0 q-6 2 -9 0 q-6 2 -9 0z" />
    </>
  ),
  "cover-elastica": (
    <>
      {sofa(34)}
      <path {...S} d="M10 21 h28 M10 24 h28" strokeDasharray="1 2" />
    </>
  ),
  "cover-removible": (
    <>
      {sofa(34)}
      <path {...S} d="M24 11 v19" strokeDasharray="2 1.5" />
    </>
  ),
  "cover-cubretapiz": (
    <>
      {sofa(34)}
      <path fill="currentColor" opacity={0.28} d="M10 10 h28 l2 20 l-6 2 l-2 -8 h-16 l-2 8 l-6 -2z" />
    </>
  ),
  "cover-protector-parcial": (
    <>
      {sofa(34)}
      <path fill="currentColor" opacity={0.3} d="M10 18 H38 V26 H10z" />
    </>
  ),
  "cover-protector-completo": (
    <>
      {sofa(34)}
      <path fill="currentColor" opacity={0.3} d="M10 10 H38 V26 H10z" />
    </>
  ),
  "cover-cojines": (
    <>
      {[8, 19, 30].map((x) => (
        <rect key={x} fill="currentColor" opacity={0.3} x={x} y={16} width={10} height={9} rx={2} />
      ))}
      {[8, 19, 30].map((x) => (
        <rect key={`s${x}`} {...S} x={x} y={16} width={10} height={9} rx={2} />
      ))}
    </>
  ),
  // Cojines
  "cushion-square": <path {...S} fill="currentColor" fillOpacity={0.14} d="M12 6 q12 -2 24 0 q2 13 0 26 q-12 2 -24 0 q-2 -13 0 -26z" />,
  "cushion-rect": <path {...S} fill="currentColor" fillOpacity={0.14} d="M6 11 q18 -2 36 0 q2 8 0 16 q-18 2 -36 0 q-2 -8 0 -16z" />,
  "cushion-round": (
    <>
      <circle {...S} fill="currentColor" fillOpacity={0.14} cx={24} cy={19} r={13} />
      <circle fill="currentColor" cx={24} cy={19} r={1.6} />
    </>
  ),
  "cushion-bolster": (
    <>
      <path {...S} fill="currentColor" fillOpacity={0.14} d="M12 12 h24 a4 7 0 0 1 0 14 h-24 a4 7 0 0 1 0 -14z" />
      <ellipse {...S} cx={12} cy={19} rx={4} ry={7} />
    </>
  ),
  "cushion-custom": (
    <>
      <path {...S} fill="currentColor" fillOpacity={0.14} d="M4 16 h40 v8 h-40z" />
      <path {...S} d="M4 12 v-3 M44 12 v-3 M4 10.5 H44" strokeWidth={1} />
    </>
  ),
  // Rellenos
  "fill-none": <path {...S} d="M12 10 q12 -2 24 0 q2 9 0 18 q-12 2 -24 0 q-2 -9 0 -18z" strokeDasharray="2.5 2" />,
  "fill-fiber": (
    <>
      <path {...S} d="M12 10 q12 -2 24 0 q2 9 0 18 q-12 2 -24 0 q-2 -9 0 -18z" />
      <path {...S} d="M16 16 q3 -3 6 0 t6 0 t6 0 M16 22 q3 -3 6 0 t6 0 t6 0" strokeWidth={1} />
    </>
  ),
  "fill-mix": (
    <>
      <path {...S} d="M12 10 q12 -2 24 0 q2 9 0 18 q-12 2 -24 0 q-2 -9 0 -18z" />
      <path {...S} d="M16 16 q3 -3 6 0 t6 0" strokeWidth={1} />
      <path {...S} d="M26 23 q4 -6 8 -6 q-2 4 -8 6z" strokeWidth={1} />
    </>
  ),
  "fill-feather": (
    <>
      <path {...S} d="M12 10 q12 -2 24 0 q2 9 0 18 q-12 2 -24 0 q-2 -9 0 -18z" />
      <path {...S} d="M17 25 q6 -12 14 -12 q-3 8 -14 12z M20 22 l8 -6" strokeWidth={1} />
    </>
  ),
  "fill-foam": (
    <>
      <rect {...S} fill="currentColor" fillOpacity={0.14} x={8} y={12} width={32} height={14} rx={1.5} />
      {[13, 19, 25, 31, 36].map((x, i) => (
        <circle key={x} fill="currentColor" opacity={0.4} cx={x} cy={i % 2 ? 16 : 21} r={1.1} />
      ))}
    </>
  ),
  // Forros (por campo)
  "lining:sin": (
    <>
      <path {...S} d="M10 6 h28 v26 h-28z" />
      <path {...S} d="M17 6 v26 M24 6 v26 M31 6 v26" opacity={0.35} />
    </>
  ),
  "lining:algodon": (
    <>
      <path {...SOFT} d="M14 9 h28 v26 h-28z" />
      <path {...S} d="M8 5 h28 v26 h-28z" />
    </>
  ),
  "lining:termico": (
    <>
      <path fill="currentColor" opacity={0.3} d="M14 9 h28 v26 h-28z" />
      <path {...S} d="M8 5 h28 v26 h-28z" />
      <path {...S} d="M18 14 q2 -3 0 -6 M24 14 q2 -3 0 -6" strokeWidth={1} opacity={0.6} />
    </>
  ),
  // Pliegues
  "pleat:doble": (
    <>
      {rail}
      {[14, 24, 34].map((x) => (
        <path key={x} {...S} d={`M${x - 2} 10 v8 M${x + 2} 10 v8 M${x - 2} 18 l2 3 l2 -3`} />
      ))}
      <path {...SOFT} d="M8 10 H40 V33 H8z" />
    </>
  ),
  "pleat:triple": (
    <>
      {rail}
      {[14, 24, 34].map((x) => (
        <path key={x} {...S} d={`M${x - 3} 10 v8 M${x} 10 v8 M${x + 3} 10 v8 M${x - 3} 18 l3 3 l3 -3`} />
      ))}
      <path {...SOFT} d="M8 10 H40 V33 H8z" />
    </>
  ),
  "pleat:copa": (
    <>
      {rail}
      {[14, 24, 34].map((x) => (
        <path key={x} {...S} d={`M${x - 3} 10 q0 8 3 9 q3 -1 3 -9`} />
      ))}
      <path {...SOFT} d="M8 10 H40 V33 H8z" />
    </>
  ),
  // Fruncido
  "fullness:ligero": <path {...S} d="M6 18 q9 -6 18 0 t18 0" />,
  "fullness:estandar": <path {...S} d="M6 18 q4.5 -6 9 0 t9 0 t9 0 t9 0" />,
  "fullness:completo": <path {...S} d="M6 18 q3 -6 6 0 t6 0 t6 0 t6 0 t6 0 t6 0" />,
  // Paños
  "panels:1": (
    <>
      {rail}
      <path {...SOFT} d="M8 9 h14 v24 h-14z" />
      <rect {...S} x={14} y={11} width={22} height={16} />
    </>
  ),
  "panels:2": (
    <>
      {rail}
      <rect {...S} x={14} y={11} width={20} height={16} />
      {panelPair(9, 33)}
    </>
  ),
};

/** Clave de ilustración para una opción de un campo. */
export function illustrationKey(field: Pick<ConfiguratorField, "id">, option: Pick<FieldOption, "icon" | "value">): string | undefined {
  if (option.icon && ICONS[option.icon]) return option.icon;
  const key = `${field.id}:${option.value}`;
  return ICONS[key] ? key : undefined;
}

export function hasIllustration(field: Pick<ConfiguratorField, "id">, option: Pick<FieldOption, "icon" | "value">) {
  return illustrationKey(field, option) !== undefined;
}

/** Ilustración decorativa de una opción (el texto de la tarjeta la describe). */
export function OptionIllustration({ name, className }: { name: string | undefined; className?: string }) {
  if (!name || !ICONS[name]) return null;
  return (
    <svg viewBox="0 0 48 38" aria-hidden className={cn("block h-9 w-12 text-ink-soft", className)}>
      {ICONS[name]}
    </svg>
  );
}
