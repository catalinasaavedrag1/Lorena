/**
 * Ilustraciones procedurales de productos. Cada render dibuja la pieza con la
 * tela real (color, diseño y textura) del producto o variante seleccionada.
 * Son representaciones aproximadas, no fotografías.
 */
import { useId, type ReactNode } from "react";
import type { ProductRender } from "@/domain";
import { cn } from "@/lib/cn";
import { mix, shade } from "@/lib/color";
import { FabricPatternDef, type FabricLook, backdropFor, fabricFill, hasSheen, svgId } from "./fabric-fill";

export interface ProductArtProps extends FabricLook {
  render: ProductRender | string;
  className?: string;
  /** Texto alternativo; si se omite, la imagen es decorativa. */
  title?: string;
  /** Sin fondo (para composiciones). */
  bare?: boolean;
  /** Proporción del lienzo. */
  ratio?: "portrait" | "square" | "landscape";
}

const WOOD = "#8A6A4F";
const METAL = "#3F403A";

function Shadow({ cx = 200, cy = 440, rx = 140, ry = 14 }: { cx?: number; cy?: number; rx?: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#1c1d18" opacity={0.12} />;
}

/** Superpone luz/sombra sobre una forma. */
function Tone({ d, dark = 0.12, light = 0 }: { d: string; dark?: number; light?: number }) {
  return (
    <>
      {dark > 0 && <path d={d} fill="#1c1d18" opacity={dark} />}
      {light > 0 && <path d={d} fill="#ffffff" opacity={light} />}
    </>
  );
}

function Scene({ render, F, look, sheen }: { render: string; F: string; look: FabricLook; sheen: string | null }) {
  const hex = look.hex;
  const edge = shade(hex, -0.25);
  const S = sheen ? (d: string) => <path d={d} fill={sheen} /> : () => null;
  switch (render) {
    case "fabric-bolt":
      return (
        <g>
          <Shadow cy={432} rx={150} />
          <path d="M70 140 h260 v270 a18 18 0 0 1 -18 18 h-224 a18 18 0 0 1 -18 -18z" fill={F} />
          <Tone d="M70 140 h260 v40 h-260z" dark={0.08} />
          <path d="M60 118 h280 a10 10 0 0 1 10 10 v28 a10 10 0 0 1 -10 10 h-280 a10 10 0 0 1 -10 -10 v-28 a10 10 0 0 1 10 -10z" fill={F} />
          <Tone d="M60 148 h280 a10 10 0 0 0 10 -10 v18 a10 10 0 0 1 -10 10 h-280 a10 10 0 0 1 -10 -10 v-18 a10 10 0 0 0 10 10z" dark={0.16} />
          <ellipse cx={60} cy={142} rx={10} ry={24} fill={shade(hex, -0.2)} />
          <ellipse cx={60} cy={142} rx={4} ry={9} fill="#d9cdb8" />
          {S("M70 140 h260 v270 h-260z")}
          <path d="M70 180 c 50 18 120 -8 260 6" stroke={edge} strokeWidth={1.2} fill="none" opacity={0.4} />
        </g>
      );
    case "folded-stack":
    case "pillowcase":
      return (
        <g>
          <Shadow cy={420} />
          {[0, 1, 2].map((i) => {
            const y = 330 - i * 62;
            const w = 250 - i * 6;
            const x = 200 - w / 2 + (i === 1 ? 6 : 0);
            const d = `M${x} ${y} h${w} a14 14 0 0 1 14 14 v34 a14 14 0 0 1 -14 14 h-${w} a14 14 0 0 1 -14 -14 v-34 a14 14 0 0 1 14 -14z`;
            return (
              <g key={i}>
                <path d={d} fill={F} />
                <Tone d={`M${x - 14} ${y + 34} h${w + 28} v14 a14 14 0 0 1 -14 14 h-${w} a14 14 0 0 1 -14 -14z`} dark={0.14} />
                <path d={`M${x + 8} ${y + 10} h${w - 16}`} stroke="#fff" strokeOpacity={0.35} strokeWidth={2} />
                {render === "pillowcase" && i === 2 && <path d={`M${x + w - 50} ${y} v62`} stroke={edge} strokeWidth={1.4} strokeDasharray="4 4" opacity={0.6} />}
                {S(d)}
              </g>
            );
          })}
        </g>
      );
    case "throw":
      return (
        <g>
          <Shadow cy={430} />
          <path d="M100 120 h200 c10 0 18 8 18 18 v250 c0 14 -10 24 -24 24 h-188 c-14 0 -24 -10 -24 -24 v-250 c0 -10 8 -18 18 -18z" fill={F} />
          <path d="M82 230 c 60 30 170 30 236 0 v40 c-70 28 -170 28 -236 0z" fill={F} />
          <Tone d="M82 230 c 60 30 170 30 236 0 v40 c-70 28 -170 28 -236 0z" dark={0.12} />
          <Tone d="M82 270 c 66 28 166 28 236 0 v20 c-70 26 -170 26 -236 0z" dark={0.22} />
          {[...Array(16)].map((_, i) => (
            <line key={i} x1={92 + i * 14} y1={412} x2={92 + i * 14} y2={430} stroke={shade(hex, -0.15)} strokeWidth={2.4} strokeLinecap="round" />
          ))}
          {S("M100 120 h200 v290 h-200z")}
        </g>
      );
    case "napkin":
    case "placemat":
      return (
        <g>
          <Shadow cy={410} rx={150} />
          {render === "placemat" ? (
            <>
              <path d="M70 190 h260 a8 8 0 0 1 8 8 v180 a8 8 0 0 1 -8 8 h-260 a8 8 0 0 1 -8 -8 v-180 a8 8 0 0 1 8 -8z" fill={F} />
              <circle cx={200} cy={288} r={64} fill="#fbf8f2" stroke="#e4dacb" strokeWidth={3} />
              <circle cx={200} cy={288} r={44} fill="none" stroke="#e4dacb" strokeWidth={1.5} />
              <rect x={290} y={220} width={6} height={130} rx={3} fill="#b9b2a4" />
            </>
          ) : (
            <>
              <path d="M110 160 h180 v220 h-180z" fill={F} />
              <path d="M110 160 l180 0 l-90 90z" fill={F} />
              <Tone d="M110 160 l180 0 l-90 90z" dark={0.12} />
              <path d="M200 250 l90 -90 v220 h-180 v-220z" fill="none" stroke={edge} strokeOpacity={0.3} />
              <rect x={104} y={296} width={192} height={22} fill={shade(hex, -0.12)} opacity={0.6} />
            </>
          )}
        </g>
      );
    case "runner":
    case "bed-runner":
      return (
        <g>
          <path d="M20 250 h360 v110 h-360z" fill="#cdbfa9" opacity={0.6} />
          <Shadow cy={420} rx={170} />
          <path d="M150 90 h100 v300 l-50 40 l-50 -40z" fill={F} />
          <Tone d="M150 300 h100 v90 l-50 40 l-50 -40z" dark={0.12} />
          {render === "runner" && <circle cx={200} cy={434} r={5} fill={shade(hex, -0.3)} />}
          {S("M150 90 h100 v300 l-50 40 l-50 -40z")}
        </g>
      );
    case "tablecloth":
    case "tablecloth-round": {
      const round = render === "tablecloth-round";
      return (
        <g>
          <Shadow cy={438} rx={160} />
          {round ? <ellipse cx={200} cy={200} rx={150} ry={46} fill={F} /> : <path d="M60 190 l60 -40 h160 l60 40z" fill={F} />}
          <path d={round ? "M50 200 c 0 70 10 150 20 228 c 80 18 180 18 260 0 c 10 -78 20 -158 20 -228 c -60 40 -240 40 -300 0z" : "M60 190 h280 v220 c-50 14 -230 14 -280 0z"} fill={F} />
          <Tone d={round ? "M50 200 c 0 70 10 150 20 228 c 80 18 180 18 260 0 c 10 -78 20 -158 20 -228 c -60 40 -240 40 -300 0z" : "M60 190 h280 v220 c-50 14 -230 14 -280 0z"} dark={0.1} />
          {[110, 160, 240, 290].map((x) => (
            <path key={x} d={`M${x} ${round ? 232 : 196} c -4 70 4 140 -2 210`} stroke="#1c1d18" strokeOpacity={0.08} strokeWidth={10} fill="none" />
          ))}
          <ellipse cx={170} cy={round ? 196 : 172} rx={34} ry={10} fill="#fbf8f2" />
          <rect x={232} y={round ? 160 : 140} width={18} height={34} rx={4} fill="#fbf8f2" opacity={0.9} />
        </g>
      );
    }
    case "duvet":
    case "quilt":
    case "bed-set":
      return (
        <g>
          <rect x={60} y={110} width={280} height={120} rx={12} fill={WOOD} opacity={0.85} />
          <Shadow cy={440} rx={170} />
          <rect x={40} y={210} width={320} height={210} rx={10} fill="#efe6d8" />
          <ellipse cx={135} cy={225} rx={70} ry={30} fill={render === "bed-set" ? F : "#fbf8f2"} />
          <ellipse cx={265} cy={225} rx={70} ry={30} fill={render === "bed-set" ? F : "#fbf8f2"} />
          <Tone d="M65 230 a70 30 0 0 0 140 0z M195 230 a70 30 0 0 0 140 0z" dark={0.08} />
          <path d="M34 262 h332 v150 c0 12 -10 20 -22 20 h-288 c-12 0 -22 -8 -22 -20z" fill={F} />
          {render === "bed-set" && <path d="M34 262 h332 v34 h-332z" fill="#fbf8f2" opacity={0.92} />}
          {render === "quilt" &&
            [0, 1, 2, 3].map((i) => <path key={i} d={`M34 ${300 + i * 34} h332`} stroke={shade(hex, -0.25)} strokeWidth={1.3} strokeDasharray="5 5" opacity={0.6} />)}
          <Tone d="M34 380 h332 v32 c0 12 -10 20 -22 20 h-288 c-12 0 -22 -8 -22 -20z" dark={0.14} />
          {S("M34 262 h332 v170 h-332z")}
        </g>
      );
    case "headboard":
      return (
        <g>
          <Shadow cy={436} rx={170} />
          <path d="M50 120 a30 30 0 0 1 30 -30 h240 a30 30 0 0 1 30 30 v250 h-300z" fill={F} />
          {[110, 170, 230, 290].map((x) => (
            <path key={x} d={`M${x} 104 v262`} stroke="#1c1d18" strokeOpacity={0.14} strokeWidth={2} />
          ))}
          <Tone d="M50 330 h300 v40 h-300z" dark={0.1} />
          <rect x={60} y={370} width={14} height={60} fill={WOOD} />
          <rect x={326} y={370} width={14} height={60} fill={WOOD} />
          <rect x={40} y={330} width={320} height={60} rx={8} fill="#efe6d8" />
          {S("M50 120 a30 30 0 0 1 30 -30 h240 a30 30 0 0 1 30 30 v250 h-300z")}
        </g>
      );
    case "cushion":
    case "cushion-rect":
    case "cushion-round":
    case "bolster": {
      if (render === "cushion-round")
        return (
          <g>
            <Shadow cy={408} rx={120} />
            <circle cx={200} cy={260} r={140} fill={F} />
            <circle cx={200} cy={260} r={140} fill="none" stroke={edge} strokeWidth={6} opacity={0.5} />
            <circle cx={200} cy={260} r={10} fill={shade(hex, -0.3)} />
            {[0, 45, 90, 135].map((a) => (
              <line key={a} x1={200} y1={120} x2={200} y2={400} transform={`rotate(${a} 200 260)`} stroke="#1c1d18" strokeOpacity={0.07} strokeWidth={8} />
            ))}
            {S("M60 260 a140 140 0 1 0 280 0 a140 140 0 1 0 -280 0")}
          </g>
        );
      if (render === "bolster")
        return (
          <g>
            <Shadow cy={340} rx={150} />
            <path d="M80 210 h240 a40 70 0 0 1 0 140 h-240 a40 70 0 0 1 0 -140z" fill={F} />
            <ellipse cx={80} cy={280} rx={40} ry={70} fill={shade(hex, -0.12)} />
            <circle cx={80} cy={280} r={8} fill={shade(hex, -0.35)} />
            <Tone d="M80 310 h240 a40 70 0 0 1 -6 40 h-234z" dark={0.14} />
            {S("M80 210 h240 v140 h-240z")}
          </g>
        );
      const rect = render === "cushion-rect";
      const d = rect
        ? "M60 190 q140 -24 280 0 q12 70 0 140 q-140 24 -280 0 q-12 -70 0 -140z"
        : "M80 130 q120 -22 240 0 q22 120 0 240 q-120 22 -240 0 q-22 -120 0 -240z";
      return (
        <g>
          <Shadow cy={rect ? 372 : 414} rx={140} />
          <path d={d} fill={F} />
          <Tone d={rect ? "M60 290 q140 26 280 0 q4 20 0 40 q-140 24 -280 0 q-4 -20 0 -40z" : "M80 330 q120 26 240 0 q8 20 0 40 q-120 22 -240 0 q-8 -20 0 -40z"} dark={0.14} />
          <path d={d} fill="none" stroke={edge} strokeWidth={3} opacity={0.35} />
          <path d={rect ? "M100 230 q100 -10 200 0" : "M120 170 q80 -12 160 0"} stroke="#fff" strokeOpacity={0.35} strokeWidth={3} fill="none" />
          {S(d)}
        </g>
      );
    }
    case "curtain":
    case "sheer": {
      const sheer = render === "sheer";
      const panel = (x: number, flip: boolean) => {
        const w = 120;
        const d = flip ? `M${x} 80 h${w} c 0 120 -20 230 -6 350 h-${w - 20} c 10 -120 -14 -240 6 -350z` : `M${x} 80 h${w} c -20 110 4 230 6 350 h-${w - 20} c -14 -120 -6 -240 -6 -350z`;
        return (
          <g opacity={sheer ? 0.72 : 1}>
            <path d={d} fill={F} />
            {[18, 46, 74, 102].map((o) => (
              <path key={o} d={`M${x + o} 84 c ${flip ? -4 : 4} 120 ${flip ? 6 : -6} 240 ${flip ? -2 : 2} 344`} stroke="#1c1d18" strokeOpacity={0.12} strokeWidth={8} fill="none" />
            ))}
            {S(d)}
          </g>
        );
      };
      return (
        <g>
          <rect x={110} y={100} width={180} height={300} fill="#ffffff" opacity={0.55} />
          <path d="M110 100 h180 v300 h-180z M200 100 v300 M110 250 h180" stroke="#cdbfa9" strokeWidth={4} fill="none" />
          <rect x={40} y={70} width={320} height={8} rx={4} fill={METAL} />
          <circle cx={40} cy={74} r={8} fill={METAL} />
          <circle cx={360} cy={74} r={8} fill={METAL} />
          {panel(48, false)}
          {panel(232, true)}
          <Shadow cy={440} rx={160} ry={8} />
        </g>
      );
    }
    case "rod":
      return (
        <g>
          <rect x={30} y={236} width={340} height={10} rx={5} fill={look.hex} />
          <rect x={30} y={236} width={340} height={4} rx={2} fill="#fff" opacity={0.25} />
          <circle cx={26} cy={241} r={13} fill={shade(look.hex, -0.1)} />
          <circle cx={374} cy={241} r={13} fill={shade(look.hex, -0.1)} />
          {[90, 310].map((x) => (
            <g key={x}>
              <rect x={x - 4} y={246} width={8} height={30} fill={shade(look.hex, -0.15)} />
              <rect x={x - 14} y={274} width={28} height={10} rx={3} fill={shade(look.hex, -0.2)} />
            </g>
          ))}
          {[120, 150, 180, 210, 240, 270].map((x) => (
            <circle key={x} cx={x} cy={241} r={9} fill="none" stroke={shade(look.hex, -0.1)} strokeWidth={3} />
          ))}
        </g>
      );
    case "foam":
      return (
        <g>
          <Shadow cy={380} rx={150} />
          <path d="M70 230 l60 -50 h210 l-60 50z" fill={mix(hex, "#f1e5b8", 0.6)} />
          <path d="M70 230 h210 v120 h-210z" fill={mix(hex, "#efe0a8", 0.5)} />
          <path d="M280 230 l60 -50 v120 l-60 50z" fill={mix(hex, "#d9c88d", 0.5)} />
          {[...Array(24)].map((_, i) => (
            <circle key={i} cx={85 + (i % 8) * 25} cy={250 + Math.floor(i / 8) * 34} r={3} fill="#1c1d18" opacity={0.08} />
          ))}
        </g>
      );
    case "sofa":
    case "sofa-cover":
    case "protector":
      return (
        <g>
          <Shadow cy={420} rx={180} />
          <rect x={60} y={400} width={12} height={22} fill={WOOD} />
          <rect x={328} y={400} width={12} height={22} fill={WOOD} />
          <path d="M70 170 a24 24 0 0 1 24 -24 h212 a24 24 0 0 1 24 24 v130 h-260z" fill={F} />
          <Tone d="M70 260 h260 v40 h-260z" dark={0.1} />
          <path d="M60 300 h280 v80 a20 20 0 0 1 -20 20 h-240 a20 20 0 0 1 -20 -20z" fill={F} />
          <path d="M84 262 h116 v44 h-116z M200 262 h116 v44 h-116z" fill={F} />
          <Tone d="M84 296 h232 v10 h-232z" dark={0.18} />
          <path d="M200 262 v44" stroke="#1c1d18" strokeOpacity={0.15} strokeWidth={2} />
          <path d="M30 230 a26 26 0 0 1 52 0 v160 a10 10 0 0 1 -10 10 h-32 a10 10 0 0 1 -10 -10z" fill={F} />
          <path d="M318 230 a26 26 0 0 1 52 0 v160 a10 10 0 0 1 -10 10 h-32 a10 10 0 0 1 -10 -10z" fill={F} />
          <Tone d="M30 230 a26 26 0 0 1 52 0 v160 a10 10 0 0 1 -10 10 h-32 a10 10 0 0 1 -10 -10z" dark={0.08} />
          {render === "sofa-cover" && <path d="M30 380 h340 v18 c-10 8 -20 -4 -30 4 c-10 8 -20 -4 -30 4 h-250 c-10 -8 -20 4 -30 -4z" fill={F} />}
          {render === "protector" && (
            <>
              <path d="M110 150 h180 v230 h-180z" fill={mix(hex, "#ffffff", 0.15)} opacity={0.95} />
              <path d="M110 150 h180 v230 h-180z" fill="none" stroke={edge} strokeWidth={2} strokeDasharray="3 5" opacity={0.6} />
            </>
          )}
          {S("M30 146 h340 v254 h-340z")}
        </g>
      );
    case "armchair":
    case "armchair-cover":
    case "wingchair":
    case "chair":
    case "chair-cover": {
      if (render === "chair" || render === "chair-cover")
        return (
          <g>
            <Shadow cy={430} rx={110} />
            <path d="M140 90 a20 20 0 0 1 20 -20 h80 a20 20 0 0 1 20 20 v190 h-120z" fill={render === "chair-cover" ? F : WOOD} />
            {render === "chair" && <path d="M155 100 h90 v160 h-90z" fill={F} />}
            <path d="M120 270 h160 a14 14 0 0 1 14 14 v20 a14 14 0 0 1 -14 14 h-160 a14 14 0 0 1 -14 -14 v-20 a14 14 0 0 1 14 -14z" fill={F} />
            {render === "chair-cover" ? (
              <path d="M110 300 h180 v120 c-30 6 -150 6 -180 0z" fill={F} />
            ) : (
              <>
                <rect x={124} y={316} width={10} height={112} fill={WOOD} />
                <rect x={266} y={316} width={10} height={112} fill={WOOD} />
              </>
            )}
            <Tone d="M106 298 h188 v20 h-188z" dark={0.14} />
            {S("M110 70 h180 v360 h-180z")}
          </g>
        );
      const wing = render === "wingchair";
      return (
        <g>
          <Shadow cy={426} rx={140} />
          <rect x={96} y={396} width={10} height={30} fill={WOOD} />
          <rect x={294} y={396} width={10} height={30} fill={WOOD} />
          <path d={wing ? "M110 120 q90 -50 180 0 v190 h-180z" : "M110 160 a24 24 0 0 1 24 -24 h132 a24 24 0 0 1 24 24 v150 h-180z"} fill={F} />
          {wing && (
            <>
              <path d="M80 160 q20 -40 50 -30 v170 h-50z" fill={F} />
              <path d="M320 160 q-20 -40 -50 -30 v170 h50z" fill={F} />
              <Tone d="M80 160 q20 -40 50 -30 v170 h-50z" dark={0.12} />
            </>
          )}
          <path d="M90 300 h220 v80 a16 16 0 0 1 -16 16 h-188 a16 16 0 0 1 -16 -16z" fill={F} />
          <path d="M120 270 h160 v38 h-160z" fill={F} />
          <Tone d="M120 298 h160 v10 h-160z" dark={0.2} />
          <path d="M62 250 a24 24 0 0 1 48 0 v136 a10 10 0 0 1 -10 10 h-28 a10 10 0 0 1 -10 -10z" fill={F} />
          <path d="M290 250 a24 24 0 0 1 48 0 v136 a10 10 0 0 1 -10 10 h-28 a10 10 0 0 1 -10 -10z" fill={F} />
          <Tone d="M62 250 a24 24 0 0 1 48 0 v136 a10 10 0 0 1 -10 10 h-28 a10 10 0 0 1 -10 -10z" dark={0.08} />
          {render === "armchair-cover" && <path d="M62 378 h276 v18 c-14 8 -24 -4 -36 4 h-204 c-12 -8 -22 4 -36 -4z" fill={F} />}
          {wing && [140, 200, 260].map((x) => <circle key={x} cx={x} cy={200} r={4} fill={shade(hex, -0.35)} />)}
          {S("M62 100 h276 v300 h-276z")}
        </g>
      );
    }
    default:
      return (
        <g>
          <Shadow />
          <rect x={90} y={150} width={220} height={260} rx={14} fill={F} />
          {S("M90 150 h220 v260 h-220z")}
        </g>
      );
  }
}

export function ProductArt({ render, hex, accentHex, pattern, texture, className, title, bare, ratio = "portrait" }: ProductArtProps) {
  const id = svgId(useId());
  const look: FabricLook = { hex, accentHex, pattern, texture };
  const vb = ratio === "square" ? "0 40 400 420" : ratio === "landscape" ? "0 90 400 320" : "0 0 400 500";
  const bg = backdropFor(hex);
  const sheen = hasSheen(look) ? `url(#${id}-sheen)` : null;
  const content: ReactNode = <Scene render={render} F={fabricFill(id)} look={look} sheen={sheen} />;
  return (
    <svg viewBox={vb} className={cn("block h-full w-full", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title} preserveAspectRatio="xMidYMid slice">
      <defs>
        <FabricPatternDef id={id} look={look} />
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(bg, 0.25)} />
          <stop offset="0.78" stopColor={bg} />
          <stop offset="0.78" stopColor={shade(bg, -0.05)} />
          <stop offset="1" stopColor={shade(bg, -0.08)} />
        </linearGradient>
      </defs>
      {!bare && <rect x="0" y="0" width="400" height="500" fill={`url(#${id}-bg)`} />}
      {content}
    </svg>
  );
}

/** Muestra plana de tela (swatch) para catálogo y selectores. */
export function FabricSwatchArt({ hex, accentHex, pattern, texture, className, title, folded = true }: FabricLook & { className?: string; title?: string; folded?: boolean }) {
  const id = svgId(useId());
  const look: FabricLook = { hex, accentHex, pattern, texture };
  return (
    <svg viewBox="0 0 200 200" className={cn("block h-full w-full", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title} preserveAspectRatio="xMidYMid slice">
      <defs>
        <FabricPatternDef id={id} look={look} scale={0.9} />
      </defs>
      <rect width="200" height="200" fill={fabricFill(id)} />
      {hasSheen(look) && <rect width="200" height="200" fill={`url(#${id}-sheen)`} />}
      {texture === "gasa" && <rect width="200" height="200" fill="#fff" opacity={0.25} />}
      {folded && (
        <>
          <path d="M130 200 L200 130 V200z" fill={shade(hex, 0.12)} />
          <path d="M130 200 L200 130" stroke="#1c1d18" strokeOpacity={0.2} />
          <path d="M126 200 L200 126" stroke="#1c1d18" strokeOpacity={0.12} strokeWidth={6} />
        </>
      )}
    </svg>
  );
}
