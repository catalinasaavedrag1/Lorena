"use client";

import { useId, type ReactNode } from "react";
import { FabricPatternDef, fabricFill, hasSheen, svgId } from "@/components/art/fabric-fill";
import { shade } from "@/lib/color";
import { bool, num, str } from "@/services/configurator/schema";
import { DimLine, type PreviewProps, Tag, WALL, WOOD, clamp } from "./common";

const NEUTRAL = "#CFC6B8";

/** Vista frontal de funda de sofá, sillón o silla con brazos, cojines, respaldo y faldón. */
export function FurniturePreview({ values, looks, className }: PreviewProps) {
  const id = svgId(useId());
  const look = looks.fabric!;
  const F = fabricFill(id);
  const sheen = hasSheen(look) ? `url(#${id}-sheen)` : null;
  const furniture = str(values.furniture, "sofa-3");
  const cover = str(values.coverType, "holgada");
  const skirt = str(values.skirt, "recta");
  const backType = str(values.backType, "cojines");
  const armShape = str(values.armShape, "rectos");
  const piping = bool(values.piping);
  const chaiseSide = str(values.chaiseSide, "derecha");
  const W = clamp(num(values.totalWidth, 210), 35, 450);
  const H = clamp(num(values.totalHeight, 85), 40, 140);
  const backH = clamp(num(values.backHeight, 42), 10, H - 20);
  const armHeightCm = clamp(num(values.armHeight, 62), 20, H);
  const armWidthCm = clamp(num(values.armWidth, 20), 5, 45);
  const chair = furniture === "silla";
  const hasArms = !chair && furniture !== "chaise-longue" && armShape !== "sin-brazos";
  const cushions = chair ? 0 : clamp(Math.round(num(values.cushions, 3)), 0, 8);
  const ext = furniture === "seccional-l" ? 1 : furniture === "sofa-u" ? 2 : 0;
  const extW = ext ? Math.min(0.42 * W, 110) : 0;

  const s = Math.min(320 / (W + extW * ext), 210 / H);
  const cx = 200;
  const floorY = 270;
  const x0 = cx - ((W + extW * ext) * s) / 2 + (ext === 1 && chaiseSide === "izquierda" ? extW * s : 0) + (ext === 2 ? extW * s : 0);
  const x1 = x0 + W * s;
  const topY = floorY - H * s;
  const seatTop = floorY - Math.max(30, H - backH) * s;
  const cushionH = chair ? 6 * s : 14 * s;
  const legH = skirt === "sin" || chair ? 12 * s : 0;
  const baseBottom = floorY - legH;
  const armW = hasArms ? armWidthCm * s : 0;
  const armTop = floorY - armHeightCm * s;

  const all = !["cubretapiz", "protector-parcial", "protector-completo", "cojines"].includes(cover);
  const seatFill = all || cover.startsWith("protector") || cover === "cojines" ? F : NEUTRAL;
  const backFill = all || cover === "protector-completo" || (cover === "cojines" && backType === "cojines") ? F : NEUTRAL;
  const armFill = all ? F : NEUTRAL;
  const baseFill = all ? F : NEUTRAL;
  const edge = shade(look.hex, -0.35);
  const stroke = piping ? { stroke: edge, strokeWidth: 1.8 } : { stroke: "#1c1d18", strokeOpacity: 0.12, strokeWidth: 1 };

  const shapes: ReactNode[] = [];
  const shade12 = (d: string, k: string) => <path key={k} d={d} fill="#1c1d18" opacity={0.1} />;

  // Respaldo
  const bx0 = x0 + armW * 0.6;
  const bx1 = x1 - armW * 0.6;
  if (chair) {
    shapes.push(<rect key="back" x={x0 + W * s * 0.12} y={topY} width={W * s * 0.76} height={seatTop - topY} rx={6} fill={backFill} {...stroke} />);
  } else if (furniture === "chaise-longue") {
    const half = chaiseSide === "derecha" ? [x0, x0 + W * s * 0.45] : [x1 - W * s * 0.45, x1];
    shapes.push(<rect key="back" x={half[0]} y={topY} width={half[1]! - half[0]!} height={seatTop - topY + 6} rx={10} fill={backFill} {...stroke} />);
  } else {
    shapes.push(<rect key="back" x={bx0} y={topY} width={bx1 - bx0} height={seatTop - topY + 6} rx={12} fill={backFill} {...stroke} />);
    if (backType === "cojines") {
      const n = Math.max(2, cushions || 2);
      const w = (bx1 - bx0 - 8) / n;
      for (let i = 0; i < n; i++) shapes.push(<rect key={`bc${i}`} x={bx0 + 4 + i * w + 2} y={topY + 8} width={w - 4} height={seatTop - topY - 8} rx={8} fill={backFill} {...stroke} />);
    }
    if (backType === "capitone") {
      const cols = Math.max(3, Math.round((bx1 - bx0) / 22));
      const rows = Math.max(2, Math.round((seatTop - topY) / 22));
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const x = bx0 + ((c + (r % 2 ? 0.5 : 0.25)) * (bx1 - bx0)) / cols;
          const y = topY + ((r + 0.6) * (seatTop - topY)) / (rows + 0.4);
          shapes.push(<circle key={`t${r}-${c}`} cx={x} cy={y} r={1.6} fill={edge} opacity={0.8} />);
        }
    }
  }

  // Base y asiento
  const sx0 = x0 + armW;
  const sx1 = x1 - armW;
  shapes.push(<rect key="base" x={x0 + (chair ? W * s * 0.06 : 2)} y={seatTop + cushionH - 2} width={W * s - (chair ? W * s * 0.12 : 4)} height={baseBottom - seatTop - cushionH + 2} fill={baseFill} {...stroke} />);
  shapes.push(shade12(`M${x0 + 2} ${baseBottom - 8} h${W * s - 4} v8 h-${W * s - 4}z`, "bshade"));
  const n = cushions || 1;
  const cw = (sx1 - sx0) / n;
  for (let i = 0; i < n; i++) shapes.push(<rect key={`sc${i}`} x={sx0 + i * cw + 1} y={seatTop} width={cw - 2} height={cushionH} rx={5} fill={seatFill} {...stroke} />);

  // Extensiones (seccional en L o en U)
  const extBlock = (side: "left" | "right") => {
    const ex0 = side === "left" ? x0 - extW * s : x1;
    const ex1 = side === "left" ? x0 : x1 + extW * s;
    const arm = side === "left" ? [ex0, ex0 + armW] : [ex1 - armW, ex1];
    return (
      <g key={`ext-${side}`}>
        <rect x={ex0} y={seatTop + cushionH - 2} width={ex1 - ex0} height={baseBottom - seatTop - cushionH + 2} fill={baseFill} {...stroke} />
        <rect x={side === "left" ? ex0 + armW : ex0 + 1} y={seatTop} width={ex1 - ex0 - armW - 1} height={cushionH} rx={5} fill={seatFill} {...stroke} />
        {hasArms && <rect x={arm[0]} y={armTop} width={armW} height={baseBottom - armTop} rx={6} fill={armFill} {...stroke} />}
      </g>
    );
  };
  if (ext === 2) shapes.push(extBlock("left"), extBlock("right"));
  if (ext === 1) shapes.push(extBlock(chaiseSide === "izquierda" ? "left" : "right"));

  // Brazos
  if (hasArms) {
    const showLeft = !(ext === 2 || (ext === 1 && chaiseSide === "izquierda"));
    const showRight = !(ext === 2 || (ext === 1 && chaiseSide === "derecha"));
    const arm = (x: number, k: string, outer: "l" | "r") => {
      const rx = armShape === "redondeados" ? armW / 2 : armShape === "enrollados" ? armW / 2.2 : 4;
      return (
        <g key={k}>
          <rect x={x} y={armTop} width={armW} height={baseBottom - armTop} rx={rx} fill={armFill} {...stroke} />
          {armShape === "enrollados" && <circle cx={outer === "l" ? x + armW * 0.32 : x + armW * 0.68} cy={armTop + armW * 0.4} r={armW * 0.32} fill="none" stroke={edge} strokeOpacity={0.5} strokeWidth={1.2} />}
        </g>
      );
    };
    if (showLeft) shapes.push(arm(x0, "al", "l"));
    if (showRight) shapes.push(arm(x1 - armW, "ar", "r"));
  }

  const left = ext === 2 || (ext === 1 && chaiseSide === "izquierda") ? x0 - extW * s : x0;
  const right = ext === 2 || (ext === 1 && chaiseSide === "derecha") ? x1 + extW * s : x1;

  return (
    <svg viewBox="0 0 400 320" className={className} role="img" aria-label={`Vista previa de ${cover.replace(/-/g, " ")} para mueble de ${W} cm de ancho y ${H} cm de alto`}>
      <defs>
        <FabricPatternDef id={id} look={look} scale={0.7} />
      </defs>
      <rect width="400" height="320" fill={WALL} />
      <rect y={floorY} width="400" height={50} fill="#DDD1BF" />
      <ellipse cx={(left + right) / 2} cy={floorY + 2} rx={(right - left) / 2 + 10} ry={6} fill="#1c1d18" opacity={0.1} />
      {/* Patas */}
      {legH > 0 &&
        [left + 8, right - 14, ...(chair ? [] : [(left + right) / 2 - 3])].map((x) => <rect key={x} x={x} y={baseBottom} width={6} height={legH} fill={WOOD} />)}
      {shapes}
      {sheen && all && <rect x={left} y={topY} width={right - left} height={baseBottom - topY} fill={sheen} opacity={0.6} />}

      {/* Faldón */}
      {skirt !== "sin" && !chair && (
        <g>
          <rect x={left} y={baseBottom - 22 * s} width={right - left} height={22 * s - 1} fill={baseFill} {...stroke} />
          {skirt === "plisado" &&
            Array.from({ length: Math.max(4, Math.round((right - left) / 14)) }, (_, i) => {
              const x = left + ((i + 0.5) * (right - left)) / Math.max(4, Math.round((right - left) / 14));
              return <line key={i} x1={x} y1={baseBottom - 22 * s + 2} x2={x} y2={baseBottom - 1} stroke="#1c1d18" strokeOpacity={0.22} strokeWidth={1.2} />;
            })}
        </g>
      )}

      {/* Detalles del tipo de funda */}
      {cover === "holgada" && (
        <g stroke="#1c1d18" strokeOpacity={0.1} strokeWidth={3} fill="none">
          {[0.2, 0.45, 0.7].map((t) => (
            <path key={t} d={`M${left + (right - left) * t} ${seatTop + cushionH + 4} q 4 ${(baseBottom - seatTop) * 0.4} -2 ${(baseBottom - seatTop) * 0.7}`} />
          ))}
        </g>
      )}
      {cover === "elastica" &&
        Array.from({ length: 6 }, (_, i) => <line key={i} x1={left + 4} x2={right - 4} y1={topY + 10 + ((baseBottom - topY - 10) * i) / 6} y2={topY + 10 + ((baseBottom - topY - 10) * i) / 6} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={1} />)}
      {cover === "removible" && (
        <g stroke={edge} strokeWidth={1} strokeDasharray="2 2" opacity={0.7}>
          <line x1={left + 3} y1={armTop + 6} x2={left + 3} y2={baseBottom - 4} />
          <line x1={right - 3} y1={armTop + 6} x2={right - 3} y2={baseBottom - 4} />
        </g>
      )}
      {cover === "cubretapiz" && (
        <path
          d={`M${bx0 + (bx1 - bx0) * 0.12} ${topY - 2} H${bx1 - (bx1 - bx0) * 0.12} L${bx1 - (bx1 - bx0) * 0.08} ${seatTop + cushionH} L${bx1 - (bx1 - bx0) * 0.1} ${baseBottom - 6} q -${(bx1 - bx0) * 0.2} 8 -${(bx1 - bx0) * 0.4} 0 t -${(bx1 - bx0) * 0.38} 0 L${bx0 + (bx1 - bx0) * 0.08} ${seatTop + cushionH} Z`}
          fill={F}
          stroke={edge}
          strokeOpacity={0.4}
        />
      )}

      {/* Cotas */}
      <DimLine x1={left} y1={topY - 16} x2={right} y2={topY - 16} />
      <Tag x={(left + right) / 2} y={topY - 22}>
        Ancho {(W + (ext ? extW * ext : 0)).toLocaleString("es-CL", { maximumFractionDigits: 0 })} cm
      </Tag>
      <DimLine x1={right + 16} y1={topY} x2={right + 16} y2={floorY} />
      <g transform={`translate(${right + 30} ${(topY + floorY) / 2}) rotate(-90)`}>
        <Tag x={0} y={0}>
          Alto {H.toLocaleString("es-CL")} cm
        </Tag>
      </g>
    </svg>
  );
}
