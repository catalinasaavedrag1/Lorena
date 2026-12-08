"use client";

import { useId, type ReactNode } from "react";
import { FabricPatternDef, fabricFill, hasSheen, svgId } from "@/components/art/fabric-fill";
import { shade } from "@/lib/color";
import { bool, num, str } from "@/services/configurator/schema";
import { cushionDims } from "@/services/pricing/calculators/cojines";
import { type PreviewProps, Tag, WALL, clamp } from "./common";

const PUFF: Record<string, number> = { funda: 0.015, fibra: 0.06, "pluma-fibra": 0.07, pluma: 0.085, espuma: 0 };

function pillowPath(cx: number, cy: number, w: number, h: number, puff: number) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  if (puff === 0) return `M${x0 + 4} ${y0} H${x1 - 4} Q${x1} ${y0} ${x1} ${y0 + 4} V${y1 - 4} Q${x1} ${y1} ${x1 - 4} ${y1} H${x0 + 4} Q${x0} ${y1} ${x0} ${y1 - 4} V${y0 + 4} Q${x0} ${y0} ${x0 + 4} ${y0} Z`;
  return `M${x0} ${y0} Q${cx} ${y0 + puff * h * 2} ${x1} ${y0} Q${x1 - puff * w * 2} ${cy} ${x1} ${y1} Q${cx} ${y1 - puff * h * 2} ${x0} ${y1} Q${x0 + puff * w * 2} ${cy} ${x0} ${y0} Z`;
}

/** Vista previa de cojín: forma, telas por cara, vivo, flecos, cierre, relleno y bordado. */
export function CushionPreview({ values, looks, className }: PreviewProps) {
  const id = svgId(useId());
  const front = looks.frontFabric!;
  const sameBack = values.sameBack === undefined ? true : bool(values.sameBack);
  const back = sameBack ? front : (looks.backFabric ?? front);
  const pipingMode = str(values.piping, "sin");
  const pipingLook = pipingMode === "contraste" ? (looks.pipingFabric ?? front) : front;
  const dims = cushionDims(values);
  const filling = str(values.filling, "fibra");
  const puff = PUFF[filling] ?? 0.06;
  const fringe = str(values.fringe, "sin");
  const closure = str(values.closure, "cremallera");
  const embroidery = str(values.embroidery, "sin");
  const text = str(values.embroideryText).trim().slice(0, 3).toUpperCase();
  const thickness = dims.shape === "cilindrico" ? 0 : clamp(num(values.thickness), 0, 20);
  const qty = Math.max(1, Math.round(num(values.quantity, 2)));
  const FF = fabricFill(`${id}f`);
  const FB = fabricFill(`${id}b`);
  const FP = fabricFill(`${id}p`);
  const sheen = hasSheen(front) ? `url(#${id}f-sheen)` : null;
  const edge = shade(front.hex, -0.35);
  const pipingStroke = pipingMode === "contraste" ? FP : pipingMode === "mismo" ? shade(front.hex, -0.12) : null;

  const cx = 214;
  const cy = 158;
  const out: ReactNode[] = [];
  let label: string;

  if (dims.shape === "cilindrico") {
    const s = Math.min(280 / dims.a, 140 / dims.b);
    const w = dims.a * s;
    const h = dims.b * s;
    const x0 = cx - w / 2;
    const d = `M${x0} ${cy - h / 2} H${x0 + w} A${h * 0.28} ${h / 2} 0 0 1 ${x0 + w} ${cy + h / 2} H${x0} A${h * 0.28} ${h / 2} 0 0 1 ${x0} ${cy - h / 2} Z`;
    out.push(
      <g key="bolster">
        <path d={d} fill={FF} />
        {sheen && <path d={d} fill={sheen} />}
        <path d={`M${x0} ${cy + h * 0.15} H${x0 + w} V${cy + h / 2} H${x0} Z`} fill="#1c1d18" opacity={0.1} />
        <ellipse cx={x0} cy={cy} rx={h * 0.28} ry={h / 2} fill={FB} stroke={pipingStroke ?? edge} strokeWidth={pipingStroke ? 4 : 1} strokeOpacity={pipingStroke ? 1 : 0.4} />
        <circle cx={x0} cy={cy} r={4} fill={edge} />
        {pipingStroke && <ellipse cx={x0 + w} cy={cy} rx={h * 0.28} ry={h / 2} fill="none" stroke={pipingStroke} strokeWidth={4} strokeDasharray={`0 ${h * 0.9} ${h * 2}`} />}
      </g>,
    );
    label = `Ø ${dims.b.toLocaleString("es-CL")} × ${dims.a.toLocaleString("es-CL")} cm`;
  } else if (dims.shape === "redondo") {
    const r = Math.min(110, 220 / 2);
    if (!sameBack) out.push(<circle key="back" cx={cx - 46} cy={cy - 24} r={r * 0.92} fill={FB} stroke="#1c1d18" strokeOpacity={0.15} />);
    if (thickness > 0) out.push(<circle key="gusset" cx={cx} cy={cy + Math.min(14, thickness * 1.4)} r={r} fill={FF} />, <circle key="gs" cx={cx} cy={cy + Math.min(14, thickness * 1.4)} r={r} fill="#1c1d18" opacity={0.16} />);
    out.push(<circle key="face" cx={cx} cy={cy} r={r} fill={FF} />);
    if (sheen) out.push(<circle key="sh" cx={cx} cy={cy} r={r} fill={sheen} />);
    out.push(<circle key="btn" cx={cx} cy={cy} r={6} fill={edge} />);
    for (const a of [0, 45, 90, 135]) out.push(<line key={`l${a}`} x1={cx} y1={cy - r} x2={cx} y2={cy + r} transform={`rotate(${a} ${cx} ${cy})`} stroke="#1c1d18" strokeOpacity={0.06} strokeWidth={7} />);
    if (pipingStroke) out.push(<circle key="pip" cx={cx} cy={cy} r={r} fill="none" stroke={pipingStroke} strokeWidth={5} />);
    if (fringe === "flecos" || fringe === "pompones")
      for (let i = 0; i < 48; i++) {
        const t = (i / 48) * Math.PI * 2;
        const px = cx + Math.cos(t) * (r + 2);
        const py = cy + Math.sin(t) * (r + 2);
        out.push(fringe === "flecos" ? <line key={`f${i}`} x1={px} y1={py} x2={px + Math.cos(t) * 8} y2={py + Math.sin(t) * 8} stroke={edge} strokeWidth={1} /> : i % 2 === 0 ? <circle key={`f${i}`} cx={px + Math.cos(t) * 4} cy={py + Math.sin(t) * 4} r={3.4} fill={shade(front.hex, -0.2)} /> : null);
      }
    label = `Ø ${dims.a.toLocaleString("es-CL")} cm`;
  } else {
    const s = Math.min(250 / dims.a, 190 / dims.b);
    const w = dims.a * s;
    const h = dims.b * s;
    if (!sameBack) out.push(<path key="back" d={pillowPath(cx - 44, cy - 26, w * 0.94, h * 0.94, puff)} fill={FB} stroke="#1c1d18" strokeOpacity={0.15} transform={`rotate(-5 ${cx - 44} ${cy - 26})`} />);
    if (thickness > 0) {
      const t = Math.min(26, thickness * s * 0.7);
      out.push(<path key="gusset" d={pillowPath(cx, cy + t, w, h, puff)} fill={FF} />, <path key="gs" d={pillowPath(cx, cy + t, w, h, puff)} fill="#1c1d18" opacity={0.18} />);
    }
    const d = pillowPath(cx, cy, w, h, puff);
    out.push(<path key="face" d={d} fill={FF} strokeDasharray={filling === "funda" ? "4 3" : undefined} stroke={filling === "funda" ? edge : "none"} />);
    if (sheen) out.push(<path key="sh" d={d} fill={sheen} />);
    out.push(<path key="tone" d={`M${cx - w / 2 + 6} ${cy + h * 0.3} Q${cx} ${cy + h / 2 - puff * h * 2 + 2} ${cx + w / 2 - 6} ${cy + h * 0.3}`} stroke="#1c1d18" strokeOpacity={0.1} strokeWidth={10} fill="none" />);
    out.push(<path key="hl" d={`M${cx - w * 0.32} ${cy - h * 0.32} q ${w * 0.3} -${h * 0.05} ${w * 0.6} 0`} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={3} fill="none" />);
    if (pipingStroke) out.push(<path key="pip" d={d} fill="none" stroke={pipingStroke} strokeWidth={5} strokeLinejoin="round" />);
    const corners = [
      [cx - w / 2, cy - h / 2],
      [cx + w / 2, cy - h / 2],
      [cx + w / 2, cy + h / 2],
      [cx - w / 2, cy + h / 2],
    ] as const;
    if (fringe === "flecos" || fringe === "pompones") {
      const edges: Array<[number, number, number, number, number, number]> = [
        [cx - w / 2, cy - h / 2, cx + w / 2, cy - h / 2, 0, -1],
        [cx + w / 2, cy - h / 2, cx + w / 2, cy + h / 2, 1, 0],
        [cx + w / 2, cy + h / 2, cx - w / 2, cy + h / 2, 0, 1],
        [cx - w / 2, cy + h / 2, cx - w / 2, cy - h / 2, -1, 0],
      ];
      edges.forEach(([ax, ay, bx, by, nx, ny], e) => {
        const len = Math.hypot(bx - ax, by - ay);
        const n = Math.round(len / (fringe === "flecos" ? 4 : 12));
        for (let i = 0; i <= n; i++) {
          const px = ax + ((bx - ax) * i) / n;
          const py = ay + ((by - ay) * i) / n;
          out.push(fringe === "flecos" ? <line key={`f${e}-${i}`} x1={px} y1={py} x2={px + nx * 9} y2={py + ny * 9} stroke={edge} strokeWidth={1} /> : <circle key={`f${e}-${i}`} cx={px + nx * 5} cy={py + ny * 5} r={3.8} fill={shade(front.hex, -0.2)} />);
        }
      });
    }
    if (fringe === "borlas")
      corners.forEach(([x, y], i) => {
        const dx = i === 0 || i === 3 ? -1 : 1;
        const dy = i < 2 ? -1 : 1;
        out.push(<path key={`b${i}`} d={`M${x} ${y} l${dx * 6} ${dy * 6} l${dx * 2} ${dy * 14} l${-dx * 8} ${-dy * 2} z`} fill={shade(front.hex, -0.25)} />);
      });
    if (closure === "cremallera") out.push(<line key="zip" x1={cx - w * 0.38} x2={cx + w * 0.38} y1={cy + h / 2 - 5} y2={cy + h / 2 - 5} stroke={edge} strokeWidth={1.2} strokeDasharray="2 1.5" opacity={0.6} />);
    if (closure === "botones") for (const k of [-1, 0, 1]) out.push(<circle key={`btn${k}`} cx={cx + k * w * 0.18} cy={cy + h / 2 - 9} r={3.5} fill={FB} stroke={edge} strokeWidth={0.8} />);
    if (embroidery === "iniciales" && text)
      out.push(
        <text key="emb" x={cx} y={cy + 8} textAnchor="middle" fontSize={Math.min(30, w / 5)} fontStyle="italic" fill={front.accentHex ?? edge} style={{ fontFamily: "var(--font-serif, serif)" }}>
          {text}
        </text>,
      );
    if (embroidery === "motivo")
      out.push(
        <g key="motif" stroke={front.accentHex ?? edge} strokeWidth={1.6} fill="none" opacity={0.85}>
          <path d={`M${cx} ${cy + 22} C ${cx} ${cy}, ${cx} ${cy - 10}, ${cx} ${cy - 26}`} />
          {[-1, 1].map((k) => [0, 1, 2].map((j) => <path key={`${k}${j}`} d={`M${cx} ${cy + 12 - j * 12} q ${k * 12} -4 ${k * 16} -14 q ${-k * 10} 2 ${-k * 16} 14`} fill={front.accentHex ?? edge} fillOpacity={0.35} />))}
        </g>,
      );
    label = `${dims.a.toLocaleString("es-CL")} × ${dims.b.toLocaleString("es-CL")} cm`;
  }

  const fillingLabel = { funda: "solo funda", fibra: "fibra", "pluma-fibra": "pluma y fibra", pluma: "pluma", espuma: "espuma" }[filling] ?? filling;
  return (
    <svg viewBox="0 0 400 320" className={className} role="img" aria-label={`Vista previa de cojín ${label}${thickness ? ` con fuelle de ${thickness} cm` : ""}, relleno ${fillingLabel}, ${qty} unidades`}>
      <defs>
        <FabricPatternDef id={`${id}f`} look={front} scale={0.9} />
        <FabricPatternDef id={`${id}b`} look={back} scale={0.9} />
        <FabricPatternDef id={`${id}p`} look={pipingLook} scale={0.5} />
      </defs>
      <rect width="400" height="320" fill={WALL} />
      <ellipse cx={cx} cy={278} rx={130} ry={8} fill="#1c1d18" opacity={0.08} />
      {out}
      <Tag x={200} y={304}>
        Terminado {label}
        {thickness ? ` · fuelle ${thickness} cm` : ""} · {fillingLabel} · ×{qty}
      </Tag>
    </svg>
  );
}
