"use client";

import { useId } from "react";
import { FabricPatternDef, fabricFill, svgId } from "@/components/art/fabric-fill";
import { shade } from "@/lib/color";
import { num, str } from "@/services/configurator/schema";
import { type PreviewProps, Tag, WALL, WOOD, clamp } from "./common";

/** Vista previa de sábanas: colchón con su altura, bolsillo de la ajustable, superior con embozo y fundas. */
export function BeddingPreview({ values, looks, className }: PreviewProps) {
  const id = svgId(useId());
  const look = looks.fabric!;
  const F = fabricFill(id);
  const W = clamp(num(values.mattressWidth, 150), 60, 260);
  const L = clamp(num(values.mattressLength, 200), 120, 240);
  const H = clamp(num(values.mattressHeight, 28), 10, 55);
  const setType = str(values.setType, "juego");
  const finish = str(values.finish, "dobladillo");
  const monogram = str(values.embroidery) === "monograma" ? str(values.monogram).trim().slice(0, 3).toUpperCase() : "";
  const hasFitted = setType === "juego" || setType === "ajustable";
  const hasFlat = setType === "juego" || setType === "superior";
  const pillowsInFabric = setType === "juego" || setType === "fundas";
  const pillowCount = pillowsInFabric ? clamp(Math.round(num(values.pillowcases, 2)), 0, 4) : W >= 140 ? 2 : 1;

  const wpx = W * 1.1;
  const hpx = H * 1.5;
  const dx = L * 0.3;
  const dy = -L * 0.24;
  const baseH = 24;
  const yb = 300;
  const x0 = 200 - (wpx + dx) / 2;
  const yTop = yb - baseH - hpx;
  const P = (t: number) => ({ x: x0 + dx * t, y: yTop + dy * t });
  const pocket = Math.round(H + 15);
  const edge = shade(look.hex, -0.35);
  const white = "#F8F4EC";

  const top = `M${x0} ${yTop} L${x0 + dx} ${yTop + dy} H${x0 + dx + wpx} L${x0 + wpx} ${yTop} Z`;
  const front = `M${x0} ${yTop} H${x0 + wpx} V${yTop + hpx} H${x0} Z`;
  const side = `M${x0 + wpx} ${yTop} L${x0 + wpx + dx} ${yTop + dy} V${yTop + dy + hpx} L${x0 + wpx} ${yTop + hpx} Z`;

  const fold = 0.58;
  const band = 0.13;
  const pf = P(fold);
  const pb = P(fold - band);
  const hang = Math.min(hpx + 12, 30 + hpx * 0.55);

  return (
    <svg viewBox="0 0 400 340" className={className} role="img" aria-label={`Vista previa de sábanas para colchón de ${W} × ${L} × ${H} cm${hasFitted ? `, bolsillo de ${pocket} cm` : ""}`}>
      <defs>
        <FabricPatternDef id={id} look={look} scale={0.7} />
      </defs>
      <rect width="400" height="340" fill={WALL} />
      <rect y={yb} width="400" height={40} fill="#DDD1BF" />
      {/* Respaldo */}
      <rect x={x0 + dx - 6} y={yTop + dy - 64} width={wpx + 12} height={64 + hpx * 0.4} rx={10} fill={shade(WOOD, 0.25)} />
      {/* Base */}
      <rect x={x0 - 4} y={yb - baseH} width={wpx + 8} height={baseH} fill="#E4D9C7" stroke="#C9BBA4" />
      <path d={`M${x0 + wpx + 4} ${yb - baseH} L${x0 + wpx + dx + 4} ${yb - baseH + dy} V${yb + dy} L${x0 + wpx + 4} ${yb} Z`} fill="#D6C9B4" />
      <rect x={x0} y={yb} width={6} height={10} fill={WOOD} />
      <rect x={x0 + wpx - 6} y={yb} width={6} height={10} fill={WOOD} />

      {/* Colchón (con ajustable o sin sábana) */}
      <path d={top} fill={hasFitted ? F : white} stroke="#CFC5B5" strokeWidth={0.8} />
      <path d={front} fill={hasFitted ? F : white} stroke="#CFC5B5" strokeWidth={0.8} />
      <path d={side} fill={hasFitted ? F : white} stroke="#CFC5B5" strokeWidth={0.8} />
      <path d={side} fill="#1c1d18" opacity={0.1} />
      <path d={front} fill="#1c1d18" opacity={0.04} />
      {!hasFitted && [0.25, 0.5, 0.75].map((t) => <line key={t} x1={x0 + wpx * t} y1={yTop + 4} x2={x0 + wpx * t} y2={yTop + hpx - 4} stroke="#D9D0C2" strokeWidth={1} />)}
      {hasFitted && <path d={`M${x0 + 2} ${yTop + hpx} q ${wpx / 2} 7 ${wpx - 4} 0`} stroke={edge} strokeWidth={1.4} fill="none" opacity={0.7} />}

      {/* Almohadas */}
      {Array.from({ length: pillowCount }, (_, i) => {
        const c = P(0.86);
        const slot = wpx / pillowCount;
        const rx = slot * 0.44;
        return (
          <g key={i}>
            <ellipse cx={c.x + slot * (i + 0.5)} cy={c.y} rx={rx} ry={11} fill={pillowsInFabric ? F : white} stroke={pillowsInFabric ? edge : "#D9D0C2"} strokeWidth={0.8} />
            <ellipse cx={c.x + slot * (i + 0.5)} cy={c.y + 3} rx={rx * 0.9} ry={6} fill="#1c1d18" opacity={0.06} />
          </g>
        );
      })}

      {/* Sábana superior con embozo */}
      {hasFlat && (
        <g>
          <path d={`M${x0} ${yTop} L${pf.x} ${pf.y} H${pf.x + wpx} L${x0 + wpx} ${yTop} Z`} fill={F} />
          <path d={`M${pb.x} ${pb.y} L${pf.x} ${pf.y} H${pf.x + wpx} L${pb.x + wpx} ${pb.y} Z`} fill={F} />
          <path d={`M${pb.x} ${pb.y} L${pf.x} ${pf.y} H${pf.x + wpx} L${pb.x + wpx} ${pb.y} Z`} fill="#ffffff" opacity={0.35} />
          <path d={`M${x0 - 2} ${yTop} H${x0 + wpx + 2} V${yTop + hang} q ${-wpx / 4} 5 ${-wpx / 2} 0 t ${-wpx / 2 - 4} 0 Z`} fill={F} />
          <path d={`M${x0 + wpx + 2} ${yTop} L${pf.x + wpx + 2} ${pf.y} V${pf.y + hang} L${x0 + wpx + 2} ${yTop + hang} Z`} fill={F} />
          <path d={`M${x0 + wpx + 2} ${yTop} L${pf.x + wpx + 2} ${pf.y} V${pf.y + hang} L${x0 + wpx + 2} ${yTop + hang} Z`} fill="#1c1d18" opacity={0.12} />
          {finish === "vainilla" && <line x1={pb.x + 4} y1={pb.y + 2} x2={pb.x + wpx - 4} y2={pb.y + 2} stroke={edge} strokeWidth={1} strokeDasharray="1.5 2" />}
          {finish === "vivo" && <line x1={pb.x} y1={pb.y} x2={pb.x + wpx} y2={pb.y} stroke={look.accentHex ?? edge} strokeWidth={2.6} />}
          {finish === "feston" &&
            Array.from({ length: Math.round(wpx / 7) }, (_, i) => <circle key={i} cx={pb.x + 3.5 + i * 7} cy={pb.y} r={2.6} fill={look.hex} stroke={edge} strokeWidth={0.6} />)}
          {monogram && (
            <text x={(pb.x + pf.x) / 2 + wpx / 2} y={(pb.y + pf.y) / 2 + 4} textAnchor="middle" fontSize={11} fontStyle="italic" fill={edge} style={{ fontFamily: "var(--font-serif, serif)" }}>
              {monogram}
            </text>
          )}
        </g>
      )}

      <Tag x={200} y={yb + 30}>
        Colchón {W.toLocaleString("es-CL")} × {L.toLocaleString("es-CL")} × {H.toLocaleString("es-CL")} cm
      </Tag>
      {hasFitted && (
        <Tag x={Math.min(392, x0 + wpx + dx + 8)} y={yTop + dy + hpx / 2 + 4} anchor="end" size={11}>
          Bolsillo {pocket} cm
        </Tag>
      )}
    </svg>
  );
}
