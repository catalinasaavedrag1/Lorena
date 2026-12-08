"use client";

import { useId, type SVGProps } from "react";
import { FabricPatternDef, fabricFill, svgId } from "@/components/art/fabric-fill";
import { shade } from "@/lib/color";
import { bool, num, str } from "@/services/configurator/schema";
import { tableclothFinished } from "@/services/pricing/calculators/manteles";
import { DimLine, type PreviewProps, Tag, WOOD, clamp } from "./common";

const fmt = (n: number) => Math.round(n).toLocaleString("es-CL");

/** Vista superior del mantel: mesa, caída, medidas terminadas y de corte, bordes y complementos. */
export function TableclothPreview({ values, looks, className }: PreviewProps) {
  const id = svgId(useId());
  const look = looks.fabric!;
  const fin = tableclothFinished(values);
  const round = fin.shape === "redonda" || fin.shape === "ovalada";
  const tableL = fin.length - 2 * fin.drop;
  const tableW = fin.width - 2 * fin.drop;
  const edge = str(values.edge, "dobladillo-doble");
  const hem = edge === "flecos" ? 1.5 : 5;
  const cutL = fin.length + 2 * hem;
  const cutW = fin.width + 2 * hem;
  const s = Math.min(300 / Math.max(cutL, 1), 190 / Math.max(cutW, 1));
  const cx = 200;
  const cy = 168;
  const F = fabricFill(id);
  const edgeColor = shade(look.hex, -0.38);

  const shapeEl = (l: number, w: number, props: SVGProps<SVGElement>) =>
    round ? <ellipse cx={cx} cy={cy} rx={(l * s) / 2} ry={(w * s) / 2} {...(props as SVGProps<SVGEllipseElement>)} /> : <rect x={cx - (l * s) / 2} y={cy - (w * s) / 2} width={l * s} height={w * s} rx={2} {...(props as SVGProps<SVGRectElement>)} />;

  // Puntos del perímetro para flecos y festones.
  const perimeterPoints = (step: number) => {
    const pts: Array<{ x: number; y: number; nx: number; ny: number }> = [];
    const a = (fin.length * s) / 2;
    const b = (fin.width * s) / 2;
    if (round) {
      const n = Math.max(24, Math.round((Math.PI * (a + b)) / step));
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const x = Math.cos(t) * a;
        const y = Math.sin(t) * b;
        const len = Math.hypot(x / (a * a), y / (b * b)) || 1;
        pts.push({ x: cx + x, y: cy + y, nx: x / (a * a) / len, ny: y / (b * b) / len });
      }
    } else {
      for (let x = -a; x <= a; x += step) {
        pts.push({ x: cx + x, y: cy - b, nx: 0, ny: -1 }, { x: cx + x, y: cy + b, nx: 0, ny: 1 });
      }
      for (let y = -b + step; y < b; y += step) {
        pts.push({ x: cx - a, y: cy + y, nx: -1, ny: 0 }, { x: cx + a, y: cy + y, nx: 1, ny: 0 });
      }
    }
    return pts;
  };

  const placemats = clamp(Math.round(num(values.placemats)), 0, 8);
  const napkins = Math.max(0, Math.round(num(values.napkins)));
  const runner = bool(values.runner);
  const embroidery = str(values.embroidery, "sin");
  const initials = str(values.initials).trim().slice(0, 3).toUpperCase();
  const finishedLabel = fin.shape === "redonda" ? `Ø ${fmt(fin.length)} cm` : `${fmt(fin.length)} × ${fmt(fin.width)} cm`;
  const tableLabel = fin.shape === "redonda" ? `Ø ${fmt(tableL)} cm` : `${fmt(tableL)} × ${fmt(tableW)} cm`;

  return (
    <svg viewBox="0 0 400 360" className={className} role="img" aria-label={`Vista superior del mantel: mesa ${tableLabel}, caída ${fmt(fin.drop)} cm, medida terminada ${finishedLabel}, medida de corte ${fmt(cutL)} × ${fmt(cutW)} cm`}>
      <defs>
        <FabricPatternDef id={id} look={look} scale={0.8} />
      </defs>
      <rect width="400" height="360" fill="#EFE8DC" />
      {/* Corte */}
      {shapeEl(cutL, cutW, { fill: "none", stroke: "#B5643F", strokeWidth: 1, strokeDasharray: "5 4" })}
      {/* Mantel terminado */}
      {shapeEl(fin.length, fin.width, { fill: F })}
      {shapeEl(fin.length, fin.width, { fill: "#1c1d18", opacity: 0.1 })}
      {/* Cubierta de la mesa */}
      {shapeEl(tableL, tableW, { fill: F })}
      {shapeEl(tableL, tableW, { fill: "none", stroke: WOOD, strokeWidth: 1.2, strokeDasharray: "3 3", opacity: 0.8 })}

      {/* Terminaciones */}
      {edge === "vivo" && shapeEl(fin.length, fin.width, { fill: "none", stroke: edgeColor, strokeWidth: 3 })}
      {(edge === "dobladillo-simple" || edge === "dobladillo-doble") && shapeEl(fin.length - 6, fin.width - 6, { fill: "none", stroke: edgeColor, strokeWidth: 0.9, strokeDasharray: "2 2", opacity: 0.7 })}
      {edge === "dobladillo-doble" && !round && (
        <g stroke={edgeColor} strokeWidth={0.9} opacity={0.7}>
          {[
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([sx, sy]) => (
            <line key={`${sx}${sy}`} x1={cx + (sx! * fin.length * s) / 2} y1={cy + (sy! * fin.width * s) / 2} x2={cx + sx! * ((fin.length * s) / 2 - 3 * s)} y2={cy + sy! * ((fin.width * s) / 2 - 3 * s)} />
          ))}
        </g>
      )}
      {edge === "flecos" && (
        <g stroke={edgeColor} strokeWidth={0.8} opacity={0.8}>
          {perimeterPoints(3).map((p, i) => (
            <line key={i} x1={p.x} y1={p.y} x2={p.x + p.nx * 5} y2={p.y + p.ny * 5} />
          ))}
        </g>
      )}
      {edge === "feston" && (
        <g fill={look.hex} stroke={edgeColor} strokeWidth={0.6}>
          {perimeterPoints(7).map((p, i) => (
            <circle key={i} cx={p.x + p.nx * 1.5} cy={p.y + p.ny * 1.5} r={3} />
          ))}
        </g>
      )}
      {embroidery === "guarda" && shapeEl(fin.length - 14, fin.width - 14, { fill: "none", stroke: look.accentHex ?? edgeColor, strokeWidth: 2.2, strokeDasharray: "6 3", opacity: 0.85 })}

      {/* Complementos */}
      {runner && <rect x={cx - ((tableL + 40) * s) / 2} y={cy - (40 * s) / 2} width={(tableL + 40) * s} height={40 * s} fill={F} stroke={edgeColor} strokeWidth={1.2} />}
      {placemats > 0 &&
        Array.from({ length: placemats }, (_, i) => {
          const perSide = Math.ceil(placemats / 2);
          const side = i < perSide ? -1 : 1;
          const k = side < 0 ? i : i - perSide;
          const count = side < 0 ? perSide : placemats - perSide;
          const w = 50 * s;
          const h = 35 * s;
          const span = tableL * s * (round ? 0.6 : 0.85);
          const x = cx - span / 2 + ((k + 0.5) * span) / count - w / 2;
          const y = side < 0 ? cy - (tableW * s) / 2 + 4 : cy + (tableW * s) / 2 - h - 4;
          return <rect key={i} x={x} y={y} width={w} height={h} rx={2} fill={shade(look.hex, -0.12)} stroke={edgeColor} strokeWidth={0.8} />;
        })}
      {embroidery === "iniciales" && initials && (
        <text x={cx + (tableL * s) / 2 - 8} y={cy + (tableW * s) / 2 + (fin.drop * s) / 2 + 4} textAnchor="end" fontSize={12} fontStyle="italic" fill={edgeColor} style={{ fontFamily: "var(--font-serif, serif)" }}>
          {initials}
        </text>
      )}

      {/* Cotas */}
      <DimLine x1={cx - (fin.length * s) / 2} y1={cy - (cutW * s) / 2 - 16} x2={cx + (fin.length * s) / 2} y2={cy - (cutW * s) / 2 - 16} />
      <Tag x={cx} y={cy - (cutW * s) / 2 - 22}>
        Terminado {finishedLabel}
      </Tag>
      <Tag x={cx} y={cy + 4}>
        Mesa {tableLabel}
      </Tag>
      <Tag x={cx} y={cy + (cutW * s) / 2 + 22}>
        <tspan fill="#B5643F">Corte {fmt(cutL)} × {fmt(cutW)} cm</tspan> · caída {fmt(fin.drop)} cm por lado
      </Tag>
      {napkins > 0 && (
        <g>
          <rect x={330} y={318} width={22} height={22} fill={F} stroke={edgeColor} strokeWidth={0.8} />
          <path d="M330 318 L352 340" stroke={edgeColor} strokeWidth={0.6} opacity={0.6} />
          <Tag x={358} y={333} anchor="start" size={11}>
            ×{napkins}
          </Tag>
        </g>
      )}
    </svg>
  );
}
