"use client";

import { useId } from "react";
import { FabricPatternDef, fabricFill, hasSheen, svgId } from "@/components/art/fabric-fill";
import { shade } from "@/lib/color";
import { bool, num, str } from "@/services/configurator/schema";
import { curtainFinishedHeight } from "@/services/pricing/calculators/cortinas";
import { DimLine, FLOOR, METAL, type PreviewProps, Tag, WALL, WOOD, clamp } from "./common";

const FULLNESS: Record<string, number> = { ligero: 1.8, estandar: 2.2, completo: 2.6 };

interface PanelProps {
  x: number;
  w: number;
  top: number;
  bottom: number;
  folds: number;
  fill: string;
  sheen: string | null;
  opacity: number;
  style: string;
  railY: number;
  puddle: number;
  floorY: number;
  liningColor?: string;
  liningSide: "left" | "right";
}

function Panel({ x, w, top, bottom, folds, fill, sheen, opacity, style, railY, puddle, floorY, liningColor, liningSide }: PanelProps) {
  const flare = 3;
  const d = `M${x} ${top} H${x + w} L${x + w + flare} ${bottom} H${x - flare} Z`;
  const fw = w / folds;
  return (
    <g opacity={opacity}>
      <path d={d} fill={fill} />
      {sheen && <path d={d} fill={sheen} />}
      {Array.from({ length: folds }, (_, k) => {
        const fx = x + (k + 0.5) * fw;
        const drift = flare * (((k + 0.5) / folds) * 2 - 1);
        return (
          <g key={k}>
            <line x1={fx} y1={top + 2} x2={fx + drift} y2={bottom} stroke="#1c1d18" strokeOpacity={0.12} strokeWidth={fw * 0.42} />
            <line x1={fx + fw * 0.36} y1={top + 2} x2={fx + fw * 0.36 + drift} y2={bottom} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={fw * 0.14} />
          </g>
        );
      })}
      {style === "onda" && (
        <path
          d={`M${x} ${top + 4} ${Array.from({ length: folds }, (_, k) => `q ${fw / 2} ${k % 2 ? 7 : -7} ${fw} 0`).join(" ")} V${top + 12} H${x} Z`}
          fill={fill}
        />
      )}
      {style === "pliegues" &&
        Array.from({ length: Math.max(2, Math.floor(folds / 2)) }, (_, k) => {
          const px = x + ((k + 0.5) * w) / Math.max(2, Math.floor(folds / 2));
          return <path key={k} d={`M${px - 2.5} ${top} v10 l2.5 3 l2.5 -3 v-10`} stroke="#1c1d18" strokeOpacity={0.3} strokeWidth={1} fill="none" />;
        })}
      {style === "cinta" && <path d={`M${x + 2} ${top + 6} H${x + w - 2}`} stroke="#1c1d18" strokeOpacity={0.3} strokeWidth={1.2} strokeDasharray="2 2" />}
      {style === "argollas" &&
        Array.from({ length: folds + 1 }, (_, k) => <circle key={k} cx={x + k * fw} cy={railY} r={3.6} fill="none" stroke={METAL} strokeWidth={1.6} />)}
      {style === "presillas" &&
        Array.from({ length: folds + 1 }, (_, k) => <rect key={k} x={x + k * fw - fw * 0.22} y={railY - 4} width={fw * 0.44} height={top - railY + 6} fill={fill} stroke="#1c1d18" strokeOpacity={0.15} />)}
      {liningColor && <path d={liningSide === "right" ? `M${x + w - 2.5} ${top} H${x + w} L${x + w + flare} ${bottom} h-2.5 Z` : `M${x} ${top} h2.5 L${x - flare + 2.5} ${bottom} h-2.5 Z`} fill={liningColor} />}
      {puddle > 0 && <path d={`M${x - flare - 3} ${floorY - 1} Q ${x + w / 2} ${floorY + puddle + 8} ${x + w + flare + 3} ${floorY - 1} Z`} fill={fill} />}
    </g>
  );
}

/** Vista previa de cortina: ventana, riel o barra, cabezal, paños, largo y forro. */
export function CurtainPreview({ values, looks, className }: PreviewProps) {
  const id = svgId(useId());
  const main = looks.fabric!;
  const sheerLook = looks.sheerFabric ?? { hex: "#F4F1EA", texture: "gasa", pattern: "liso" };
  const style = str(values.style, "onda");
  const rail = clamp(num(values.railWidth, 210), 50, 900);
  const win = clamp(num(values.windowWidth, 180), 30, 900);
  const toFloor = clamp(num(values.railToFloor, 250), 60, 500);
  const toSill = clamp(num(values.railToSill, 150), 20, toFloor - 10);
  const height = clamp(curtainFinishedHeight(values), 20, toFloor + 30);
  const panels = clamp(Math.round(num(values.panels, 2)), 1, 4);
  const fullness = FULLNESS[str(values.fullness, "estandar")] ?? 2.2;
  const length = str(values.length, "piso");
  const hardware = str(values.hardware, "ninguno");
  const mount = str(values.mount, "muro");
  const lining = str(values.lining, "sin");
  const blackout = style === "blackout" || bool(values.blackoutLayer);

  const s = Math.min(290 / Math.max(rail, win), 320 / (toFloor + 20));
  const cx = 192;
  const railY = 50;
  const floorY = railY + toFloor * s;
  const railL = cx - (rail * s) / 2;
  const railR = cx + (rail * s) / 2;
  const winL = cx - (win * s) / 2;
  const winR = cx + (win * s) / 2;
  const sillY = railY + toSill * s;
  const winTop = Math.min(railY + 14 * s + 4, sillY - 20);
  const rodLike = ["argollas", "presillas"].includes(style) || hardware.startsWith("barra");
  const curtainTop = railY + (rodLike ? 7 : 4);
  const bottom = Math.min(curtainTop + height * s, floorY);
  const puddle = length === "caida" ? num(values.puddle, 8) * s : 0;
  const opacity = style === "visillo" ? 0.62 : blackout || lining !== "sin" ? 1 : 0.9;
  const liningColor = blackout ? "#CFCAC0" : lining === "termico" ? "#E2DDD3" : lining === "algodon" ? "#F3EEE4" : undefined;
  const fill = fabricFill(`${id}m`);
  const sheen = hasSheen(main) ? `url(#${id}m-sheen)` : null;

  const segW = (railR - railL) / panels;
  const pw = segW * (panels === 1 ? 0.55 : 0.64) * Math.pow(fullness / 2.2, 0.3);
  const folds = Math.max(3, Math.round(pw / (12 / (fullness / 2.2))));
  const panelX = (i: number) => {
    const segL = railL + i * segW;
    if (panels === 1) return segL;
    if (panels % 2 === 1 && i === (panels - 1) / 2) return segL + (segW - pw) / 2;
    return i < panels / 2 ? segL : segL + segW - pw;
  };
  const rodColor = hardware === "barra-madera" ? WOOD : METAL;

  return (
    <svg viewBox="0 0 400 440" className={className} role="img" aria-label={`Vista previa de cortina: ${panels} ${panels === 1 ? "paño" : "paños"}, alto terminado ${Math.round(height)} cm, riel de ${rail} cm`}>
      <defs>
        <FabricPatternDef id={`${id}m`} look={main} scale={0.8} />
        <FabricPatternDef id={`${id}s`} look={sheerLook} scale={0.8} />
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EAF2F3" />
          <stop offset="1" stopColor="#D5E2E3" />
        </linearGradient>
      </defs>
      <rect width="400" height="440" fill={WALL} />
      {mount === "cielo" && <rect width="400" height={railY - 4} fill="#E6DED1" />}
      <rect y={floorY} width="400" height={440 - floorY} fill={FLOOR} />
      <rect y={floorY - 6} width="400" height={6} fill={shade(WALL, -0.06)} />

      {/* Ventana */}
      <rect x={winL} y={winTop} width={winR - winL} height={sillY - winTop} fill={`url(#${id}-glass)`} stroke="#BFB4A2" strokeWidth={3} />
      <line x1={cx} y1={winTop} x2={cx} y2={sillY} stroke="#BFB4A2" strokeWidth={2.5} />
      <line x1={winL} y1={winTop + (sillY - winTop) * 0.38} x2={winR} y2={winTop + (sillY - winTop) * 0.38} stroke="#BFB4A2" strokeWidth={1.5} />
      <rect x={winL - 6} y={sillY} width={winR - winL + 12} height={5} fill="#E5DCCD" stroke="#BFB4A2" strokeWidth={1} />

      {/* Riel o barra */}
      {rodLike ? (
        <>
          <rect x={railL - 8} y={railY - 3} width={railR - railL + 16} height={5} rx={2.5} fill={rodColor} />
          <circle cx={railL - 10} cy={railY - 0.5} r={5.5} fill={rodColor} />
          <circle cx={railR + 10} cy={railY - 0.5} r={5.5} fill={rodColor} />
        </>
      ) : (
        <>
          <rect x={railL} y={railY - 3} width={railR - railL} height={4} fill="#DAD6CE" stroke="#9C9A92" strokeWidth={0.8} />
          {mount !== "cielo" && <rect x={railL + 4} y={railY - 8} width={4} height={6} fill="#9C9A92" />}
          {mount !== "cielo" && <rect x={railR - 8} y={railY - 8} width={4} height={6} fill="#9C9A92" />}
        </>
      )}

      {/* Capa de visillo (cortina doble) */}
      {style === "doble" && (
        <g opacity={0.6}>
          <rect x={railL + 2} y={curtainTop} width={railR - railL - 4} height={bottom - curtainTop} fill={fabricFill(`${id}s`)} />
          {Array.from({ length: Math.round((railR - railL) / 9) }, (_, k) => (
            <line key={k} x1={railL + 6 + k * 9} y1={curtainTop} x2={railL + 6 + k * 9} y2={bottom} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={2} />
          ))}
        </g>
      )}

      {Array.from({ length: panels }, (_, i) => (
        <Panel
          key={i}
          x={panelX(i)}
          w={pw}
          top={curtainTop}
          bottom={bottom}
          folds={folds}
          fill={fill}
          sheen={sheen}
          opacity={opacity}
          style={style === "doble" || style === "blackout" || style === "visillo" ? "onda" : style}
          railY={railY}
          puddle={puddle}
          floorY={floorY}
          liningColor={liningColor}
          liningSide={i < panels / 2 ? "right" : "left"}
        />
      ))}

      {/* Cotas */}
      <DimLine x1={railL} y1={railY - 20} x2={railR} y2={railY - 20} />
      <Tag x={cx} y={railY - 25}>
        Riel {rail.toLocaleString("es-CL")} cm
      </Tag>
      <DimLine x1={railR + 22} y1={curtainTop} x2={railR + 22} y2={bottom} />
      <g transform={`translate(${railR + 34} ${(curtainTop + bottom) / 2}) rotate(-90)`}>
        <Tag x={0} y={0}>
          Alto {Math.round(height)} cm
        </Tag>
      </g>
      <Tag x={cx} y={Math.min(432, floorY + 22 + puddle)}>
        {panels} {panels === 1 ? "paño" : "paños"} · fruncido ×{fullness.toLocaleString("es-CL")}
        {blackout ? " · blackout" : lining !== "sin" && style !== "visillo" ? " · con forro" : ""}
      </Tag>
    </svg>
  );
}
