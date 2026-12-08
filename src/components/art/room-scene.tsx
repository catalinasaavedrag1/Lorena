/**
 * Escenas de ambiente procedurales (ilustraciones demostrativas). Cada
 * elemento textil se pinta con la tela del producto asociado al hotspot, por
 * lo que cambiar un producto en Administración cambia la escena.
 * Las posiciones coinciden con SCENE_SLOTS (porcentaje sobre 1000×640).
 */
import { useId, type ReactNode } from "react";
import type { Room, SceneLayout } from "@/domain";
import { cn } from "@/lib/cn";
import { mix, shade } from "@/lib/color";
import { FabricPatternDef, type FabricLook, fabricFill, hasSheen, svgId } from "./fabric-fill";

const W = 1000;
const H = 640;
const FLOOR = 470;

type Fill = (slot: string, fallback?: string) => string;
type Sheen = (slot: string, d: string) => ReactNode;

const SLOTS: Record<SceneLayout, string[]> = {
  bedroom: ["curtain", "headboard", "pillows", "cushion", "duvet", "throw"],
  living: ["curtain", "sofa", "cushion", "cushion2", "throw", "armchair"],
  dining: ["curtain", "runner", "tablecloth", "napkin", "chair"],
  terrace: ["curtain", "sofa", "cushion", "cushion2", "throw"],
  kids: ["curtain", "duvet", "cushion", "throw"],
  commercial: ["curtain", "tablecloth", "napkin", "chair", "sofa"],
};

function Window({ x, y, w, h, light, outdoor }: { x: number; y: number; w: number; h: number; light: number; outdoor?: boolean }) {
  const sky = mix("#DCE6E4", "#FFFFFF", light * 0.6);
  return (
    <g>
      <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} fill="#FBF8F2" />
      <rect x={x} y={y} width={w} height={h} fill={sky} />
      {outdoor && <path d={`M${x} ${y + h * 0.72} q ${w * 0.3} -40 ${w * 0.55} -10 t ${w * 0.45} -6 V${y + h} H${x}z`} fill="#9CA788" opacity={0.6} />}
      <rect x={x + w / 2 - 3} y={y} width={6} height={h} fill="#FBF8F2" />
      <rect x={x} y={y + h * 0.42} width={w} height={6} fill="#FBF8F2" />
      <rect x={x} y={y} width={w} height={h} fill="#FFFFFF" opacity={0.12 + light * 0.18} />
    </g>
  );
}

/** Par de paños de cortina con pliegues. */
function Curtain({ x, top, w, h, fill, sheen, panel = 0.36 }: { x: number; top: number; w: number; h: number; fill: string; sheen: ReactNode; panel?: number }) {
  const pw = w * panel;
  const folds = (px: number) =>
    Array.from({ length: 5 }, (_, i) => <rect key={i} x={px + (pw / 5) * i + pw / 10} y={top + 6} width={pw / 14} height={h - 6} fill="#1c1d18" opacity={0.07} />);
  const left = `M${x} ${top} h${pw} c -6 ${h * 0.5} 6 ${h * 0.8} -4 ${h} h${-pw + 4}z`;
  const right = `M${x + w - pw} ${top} h${pw} v${h} h${-pw + 4} c -10 ${-h * 0.2} 2 ${-h * 0.5} -4 ${-h}z`;
  return (
    <g>
      <rect x={x - 14} y={top - 6} width={w + 28} height={5} rx={2.5} fill="#5A5148" />
      <path d={left} fill={fill} />
      {folds(x)}
      <path d={right} fill={fill} />
      {folds(x + w - pw)}
      {sheen}
    </g>
  );
}

function Plant({ x, y, hex, s = 1 }: { x: number; y: number; hex: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-26 0 h52 l-8 60 h-36z" fill="#C9B79C" />
      {[-40, -18, 0, 20, 38].map((a, i) => (
        <ellipse key={i} cx={a * 0.9} cy={-40 - Math.abs(a) * 0.3} rx={14} ry={44} fill={shade(hex, (i % 2) * -0.12)} transform={`rotate(${a} ${a * 0.9} ${-40 - Math.abs(a) * 0.3})`} />
      ))}
    </g>
  );
}

function Art({ x, y, w, h, hex }: { x: number; y: number; w: number; h: number; hex: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#F7F2E9" stroke={shade(hex, -0.3)} strokeWidth={4} />
      <path d={`M${x + 14} ${y + h - 16} q ${w * 0.25} ${-h * 0.5} ${w * 0.45} ${-h * 0.18} t ${w * 0.4} ${-h * 0.32}`} stroke={hex} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.8} />
      <circle cx={x + w * 0.7} cy={y + h * 0.3} r={Math.min(w, h) * 0.12} fill={mix(hex, "#F5F0E7", 0.4)} />
    </g>
  );
}

function Lamp({ x, y, hex }: { x: number; y: number; hex: string }) {
  return (
    <g>
      <rect x={x - 3} y={y - 70} width={6} height={70} fill="#5A5148" />
      <path d={`M${x - 34} ${y - 70} l12 -46 h44 l12 46z`} fill={hex} />
      <path d={`M${x - 34} ${y - 70} l12 -46 h44 l12 46z`} fill="#fff" opacity={0.18} />
      <ellipse cx={x} cy={y} rx={22} ry={5} fill="#5A5148" />
    </g>
  );
}

function Bedroom({ f, s, p, d }: { f: Fill; s: Sheen; p: Room["palette"]; d: Record<string, string> }) {
  return (
    <g>
      <Window x={46} y={70} w={130} h={300} light={p.light} />
      <Curtain x={30} top={56} w={162} h={400} fill={f("curtain")} sheen={s("curtain", "M30 56 h162 v400 h-162z")} />
      <Art x={520} y={40} w={170} h={100} hex={d.art ?? p.accent} />
      <ellipse cx={560} cy={560} rx={360} ry={56} fill={d.rug ?? mix(p.floor, "#ffffff", 0.4)} />
      {/* Respaldo */}
      <path d="M380 170 q0 -24 24 -24 h412 q24 0 24 24 v200 h-460z" fill={f("headboard")} />
      {s("headboard", "M380 146 h460 v224 h-460z")}
      <path d="M380 170 q0 -24 24 -24 h412 q24 0 24 24" stroke="#1c1d18" strokeOpacity={0.12} strokeWidth={4} fill="none" />
      {/* Cama */}
      <rect x={330} y={340} width={520} height={150} rx={10} fill="#F8F4EC" />
      <rect x={330} y={470} width={520} height={46} fill={shade(p.wood, -0.05)} />
      {/* Fundas de almohada */}
      <rect x={410} y={280} width={170} height={70} rx={26} fill={f("pillows")} />
      <rect x={600} y={280} width={170} height={70} rx={26} fill={f("pillows")} />
      <path d="M410 330 h360" stroke="#1c1d18" strokeOpacity={0.05} strokeWidth={14} />
      {/* Cojín */}
      <rect x={555} y={312} width={110} height={56} rx={18} fill={f("cushion")} />
      {s("cushion", "M555 312 h110 v56 h-110z")}
      {/* Plumón */}
      <path d="M318 372 q270 -22 544 0 l10 136 q-282 22 -564 0z" fill={f("duvet")} />
      {s("duvet", "M318 372 h544 v136 h-544z")}
      <path d="M318 372 q270 -22 544 0 v24 q-272 -18 -544 0z" fill="#ffffff" opacity={0.25} />
      {/* Manta a los pies */}
      <path d="M720 372 h150 v170 h-60 l-20 -24 l-20 24 h-50z" fill={f("throw")} />
      {s("throw", "M720 372 h150 v170 h-150z")}
      <path d="M720 380 h150" stroke="#1c1d18" strokeOpacity={0.1} strokeWidth={6} />
      {/* Velador y lámpara */}
      <rect x={880} y={380} width={90} height={110} fill={p.wood} />
      <rect x={880} y={420} width={90} height={3} fill="#1c1d18" opacity={0.15} />
      <Lamp x={925} y={380} hex={d.lamp ?? "#EFE6D5"} />
      <Plant x={250} y={470} hex={d.plant ?? "#6B7A55"} s={0.9} />
    </g>
  );
}

function Living({ f, s, p, d }: { f: Fill; s: Sheen; p: Room["palette"]; d: Record<string, string> }) {
  return (
    <g>
      <Window x={804} y={64} w={150} h={320} light={p.light} />
      <Curtain x={786} top={50} w={186} h={410} fill={f("curtain")} sheen={s("curtain", "M786 50 h186 v410 h-186z")} />
      <Art x={210} y={110} w={200} h={130} hex={d.art ?? p.accent} />
      <ellipse cx={460} cy={570} rx={380} ry={50} fill={d.rug ?? mix(p.floor, "#ffffff", 0.4)} />
      {/* Sofá */}
      <rect x={110} y={330} width={440} height={110} rx={28} fill={f("sofa")} />
      <rect x={96} y={390} width={60} height={130} rx={24} fill={f("sofa")} />
      <rect x={504} y={390} width={60} height={130} rx={24} fill={f("sofa")} />
      <rect x={140} y={420} width={390} height={70} rx={18} fill={f("sofa")} />
      <path d="M140 430 h390" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={6} />
      <path d="M335 420 v68" stroke="#1c1d18" strokeOpacity={0.12} strokeWidth={3} />
      <rect x={140} y={486} width={390} height={34} fill="#1c1d18" opacity={0.1} />
      {s("sofa", "M96 330 h468 v190 h-468z")}
      <rect x={130} y={520} width={10} height={24} fill={shade(p.wood, -0.3)} />
      <rect x={520} y={520} width={10} height={24} fill={shade(p.wood, -0.3)} />
      {/* Cojines */}
      <rect x={164} y={334} width={110} height={100} rx={22} fill={f("cushion")} transform="rotate(-6 219 384)" />
      {s("cushion", "M164 334 h110 v100 h-110z")}
      <rect x={386} y={334} width={110} height={100} rx={22} fill={f("cushion2", f("cushion"))} transform="rotate(5 441 384)" />
      {s("cushion2", "M386 334 h110 v100 h-110z")}
      {/* Manta sobre el brazo */}
      <path d="M520 376 h80 v150 l-16 -10 l-16 12 l-16 -10 l-16 12 l-16 -10z" fill={f("throw")} />
      {s("throw", "M520 376 h80 v150 h-80z")}
      {/* Sillón */}
      <path d="M690 372 q80 -30 160 0 v80 h-160z" fill={f("armchair")} />
      <rect x={676} y={430} width={44} height={96} rx={18} fill={f("armchair")} />
      <rect x={820} y={430} width={44} height={96} rx={18} fill={f("armchair")} />
      <rect x={706} y={446} width={128} height={60} rx={14} fill={f("armchair")} />
      <rect x={706} y={496} width={128} height={30} fill="#1c1d18" opacity={0.12} />
      {s("armchair", "M676 350 h188 v176 h-188z")}
      <rect x={690} y={526} width={8} height={22} fill={shade(p.wood, -0.3)} />
      <rect x={842} y={526} width={8} height={22} fill={shade(p.wood, -0.3)} />
      {/* Mesa de centro y planta */}
      <ellipse cx={600} cy={576} rx={70} ry={14} fill={p.wood} />
      <Plant x={50} y={476} hex={d.plant ?? "#6B7A55"} s={0.85} />
    </g>
  );
}

function Dining({ f, s, p, d }: { f: Fill; s: Sheen; p: Room["palette"]; d: Record<string, string> }) {
  return (
    <g>
      <Window x={70} y={60} w={160} h={300} light={p.light} />
      <Curtain x={50} top={46} w={200} h={400} fill={f("curtain")} sheen={s("curtain", "M50 46 h200 v400 h-200z")} />
      {/* Lámpara colgante */}
      <rect x={498} y={0} width={4} height={150} fill="#5A5148" />
      <path d="M440 190 q60 -60 120 0z" fill={d.lamp ?? "#E6D8C0"} />
      <Art x={700} y={90} w={150} h={180} hex={d.art ?? p.accent} />
      {/* Silla posterior */}
      <rect x={300} y={300} width={90} height={110} rx={10} fill={shade(p.wood, -0.1)} />
      <rect x={610} y={300} width={90} height={110} rx={10} fill={shade(p.wood, -0.1)} />
      {/* Mesa con mantel */}
      <path d="M250 380 h500 l30 22 v150 q-280 26 -560 0 v-150z" fill={f("tablecloth")} />
      {s("tablecloth", "M220 380 h560 v176 h-560z")}
      {[300, 380, 460, 540, 620, 700].map((x) => (
        <path key={x} d={`M${x} 402 v150`} stroke="#1c1d18" strokeOpacity={0.06} strokeWidth={12} />
      ))}
      <path d="M220 402 h560" stroke="#1c1d18" strokeOpacity={0.12} strokeWidth={3} />
      {/* Camino de mesa */}
      <path d="M440 374 h120 l14 30 h-148z" fill={f("runner")} />
      <rect x={426} y={404} width={148} height={90} fill={f("runner")} />
      {s("runner", "M426 374 h148 v120 h-148z")}
      {/* Vajilla */}
      {[330, 670].map((x) => (
        <ellipse key={x} cx={x} cy={392} rx={44} ry={9} fill="#FBF8F2" stroke="#1c1d18" strokeOpacity={0.08} />
      ))}
      <rect x={490} y={340} width={20} height={44} rx={8} fill="#B9A98F" />
      {/* Servilleta */}
      <path d="M636 380 l46 -6 l14 16 l-48 6z" fill={f("napkin")} />
      {s("napkin", "M636 374 h60 v22 h-60z")}
      {/* Silla lateral con funda */}
      <rect x={820} y={330} width={90} height={150} rx={14} fill={f("chair")} />
      <rect x={806} y={450} width={118} height={56} rx={12} fill={f("chair")} />
      <path d="M806 500 h118 v40 h-118z" fill={f("chair")} />
      <rect x={806} y={500} width={118} height={40} fill="#1c1d18" opacity={0.08} />
      {s("chair", "M806 330 h118 v210 h-118z")}
      <rect x={814} y={540} width={8} height={34} fill={shade(p.wood, -0.3)} />
      <rect x={906} y={540} width={8} height={34} fill={shade(p.wood, -0.3)} />
      <Plant x={950} y={470} hex={d.plant ?? "#6B7A55"} s={0.75} />
    </g>
  );
}

function Terrace({ f, s, p, d }: { f: Fill; s: Sheen; p: Room["palette"]; d: Record<string, string> }) {
  return (
    <g>
      {/* Pérgola y vista exterior */}
      <rect x={0} y={0} width={W} height={FLOOR} fill={mix("#DCE6E4", "#ffffff", p.light * 0.5)} />
      <path d={`M0 ${FLOOR - 120} q 200 -70 420 -20 t 580 -30 V${FLOOR} H0z`} fill="#A7B293" opacity={0.7} />
      <path d={`M0 ${FLOOR - 70} q 260 -40 520 0 t 480 -10 V${FLOOR} H0z`} fill="#8C9A78" opacity={0.7} />
      <rect x={0} y={0} width={W} height={34} fill={p.wood} />
      {[60, 300, 540, 780].map((x) => (
        <rect key={x} x={x} y={34} width={16} height={18} fill={shade(p.wood, -0.15)} />
      ))}
      <rect x={30} y={34} width={22} height={FLOOR} fill={p.wood} />
      <rect x={948} y={34} width={22} height={FLOOR} fill={p.wood} />
      <Curtain x={40} top={48} w={130} h={430} fill={f("curtain")} sheen={s("curtain", "M40 48 h130 v430 h-130z")} panel={0.5} />
      {/* Sofá exterior */}
      <rect x={260} y={350} width={420} height={110} rx={14} fill={shade(p.wood, -0.05)} />
      <rect x={278} y={420} width={384} height={70} rx={16} fill={f("sofa")} />
      <rect x={278} y={366} width={384} height={64} rx={16} fill={f("sofa")} />
      {s("sofa", "M278 366 h384 v124 h-384z")}
      <rect x={250} y={480} width={440} height={30} rx={6} fill={shade(p.wood, -0.12)} />
      {/* Cojines */}
      <rect x={316} y={330} width={104} height={96} rx={20} fill={f("cushion")} transform="rotate(-5 368 378)" />
      {s("cushion", "M316 330 h104 v96 h-104z")}
      <rect x={516} y={330} width={104} height={96} rx={20} fill={f("cushion2", f("cushion"))} transform="rotate(5 568 378)" />
      {s("cushion2", "M516 330 h104 v96 h-104z")}
      {/* Puf con manta */}
      <rect x={710} y={430} width={120} height={90} rx={20} fill={shade(p.floor, -0.15)} />
      <path d="M700 412 h140 v40 q-20 40 -40 76 h-56 q-24 -36 -44 -76z" fill={f("throw")} />
      {s("throw", "M700 412 h140 v116 h-140z")}
      <Plant x={900} y={476} hex={d.plant ?? "#5F6E4B"} s={1.1} />
      <Plant x={200} y={476} hex={d.plant ?? "#5F6E4B"} s={0.7} />
    </g>
  );
}

function Kids({ f, s, p, d }: { f: Fill; s: Sheen; p: Room["palette"]; d: Record<string, string> }) {
  return (
    <g>
      <Window x={770} y={80} w={140} h={260} light={p.light} />
      <Curtain x={752} top={66} w={176} h={360} fill={f("curtain")} sheen={s("curtain", "M752 66 h176 v360 h-176z")} />
      {/* Guirnalda */}
      <path d="M120 120 q 220 70 520 0" stroke="#8A7A66" strokeWidth={2} fill="none" />
      {[170, 250, 330, 410, 490, 570].map((x, i) => (
        <path key={x} d={`M${x} ${Math.round((136 + Math.sin(i) * 6) * 100) / 100} l14 30 l14 -30z`} fill={[d.art ?? p.accent, p.accent, "#E2C9A6"][i % 3]} />
      ))}
      <ellipse cx={420} cy={572} rx={300} ry={48} fill={d.rug ?? mix(p.floor, "#ffffff", 0.45)} />
      {/* Cama */}
      <rect x={170} y={260} width={30} height={260} rx={12} fill={p.wood} />
      <rect x={630} y={340} width={26} height={180} rx={12} fill={p.wood} />
      <rect x={190} y={390} width={450} height={110} rx={10} fill="#F8F4EC" />
      <rect x={220} y={330} width={130} height={60} rx={22} fill="#FBF8F2" />
      {/* Cojín */}
      <circle cx={282} cy={366} r={38} fill={f("cushion")} />
      {s("cushion", "M244 328 h76 v76 h-76z")}
      {/* Plumón */}
      <path d="M200 396 q220 -18 440 0 l8 110 q-228 16 -456 0z" fill={f("duvet")} />
      {s("duvet", "M200 396 h440 v110 h-440z")}
      <path d="M200 396 q220 -18 440 0 v20 q-220 -14 -440 0z" fill="#ffffff" opacity={0.3} />
      {/* Manta */}
      <path d="M500 456 h150 v74 l-75 18 l-75 -18z" fill={f("throw")} />
      {s("throw", "M500 456 h150 v92 h-150z")}
      {/* Estante con juguetes */}
      <rect x={40} y={260} width={100} height={8} fill={p.wood} />
      <circle cx={70} cy={240} r={18} fill={p.accent} />
      <rect x={96} y={226} width={30} height={34} rx={4} fill="#E2C9A6" />
      <Plant x={900} y={474} hex={d.plant ?? "#6B7A55"} s={0.7} />
    </g>
  );
}

function Commercial({ f, s, p, d }: { f: Fill; s: Sheen; p: Room["palette"]; d: Record<string, string> }) {
  return (
    <g>
      <Window x={36} y={60} w={120} h={300} light={p.light} outdoor />
      <Curtain x={20} top={46} w={152} h={420} fill={f("curtain")} sheen={s("curtain", "M20 46 h152 v420 h-152z")} panel={0.42} />
      {/* Boiserie */}
      <rect x={200} y={300} width={800} height={170} fill={shade(p.wall, -0.04)} />
      {[240, 420, 600].map((x) => (
        <rect key={x} x={x} y={322} width={150} height={124} fill="none" stroke="#1c1d18" strokeOpacity={0.08} strokeWidth={3} />
      ))}
      <Art x={420} y={90} w={140} h={170} hex={d.art ?? p.accent} />
      {[340, 640].map((x) => (
        <g key={x}>
          <rect x={x - 2} y={0} width={4} height={110} fill="#5A5148" />
          <circle cx={x} cy={128} r={22} fill={d.lamp ?? "#EADBC0"} />
        </g>
      ))}
      {/* Mesa con mantel */}
      <path d="M200 418 h270 l24 18 v130 q-158 20 -318 0 v-130z" fill={f("tablecloth")} />
      {s("tablecloth", "M176 418 h318 v150 h-318z")}
      {[220, 290, 360, 430].map((x) => (
        <path key={x} d={`M${x} 436 v128`} stroke="#1c1d18" strokeOpacity={0.06} strokeWidth={10} />
      ))}
      <ellipse cx={260} cy={428} rx={34} ry={7} fill="#FBF8F2" stroke="#1c1d18" strokeOpacity={0.08} />
      <rect x={300} y={392} width={8} height={30} fill="#C9C1B4" />
      {/* Servilleta */}
      <path d="M340 414 l40 -8 l12 18 l-40 8z" fill={f("napkin")} />
      {s("napkin", "M340 406 h52 v26 h-52z")}
      {/* Silla tapizada */}
      <rect x={530} y={380} width={80} height={120} rx={12} fill={f("chair")} />
      <rect x={520} y={480} width={104} height={40} rx={10} fill={f("chair")} />
      {s("chair", "M520 380 h104 v140 h-104z")}
      <rect x={528} y={520} width={8} height={50} fill={shade(p.wood, -0.3)} />
      <rect x={608} y={520} width={8} height={50} fill={shade(p.wood, -0.3)} />
      {/* Banqueta */}
      <rect x={720} y={330} width={270} height={110} rx={16} fill={f("sofa")} />
      {[770, 830, 890, 950].map((x) => (
        <path key={x} d={`M${x} 336 v98`} stroke="#1c1d18" strokeOpacity={0.12} strokeWidth={3} />
      ))}
      <rect x={710} y={430} width={290} height={70} rx={14} fill={f("sofa")} />
      <rect x={710} y={480} width={290} height={20} fill="#1c1d18" opacity={0.12} />
      {s("sofa", "M710 330 h290 v170 h-290z")}
      <rect x={700} y={500} width={300} height={40} fill={shade(p.wood, -0.1)} />
    </g>
  );
}

const SCENES: Record<SceneLayout, typeof Bedroom> = { bedroom: Bedroom, living: Living, dining: Dining, terrace: Terrace, kids: Kids, commercial: Commercial };

export function RoomScene({ room, looks, className, title }: { room: Pick<Room, "layout" | "palette" | "decor">; looks: Record<string, FabricLook>; className?: string; title?: string }) {
  const id = svgId(useId());
  const p = room.palette;
  const slots = SLOTS[room.layout];
  const lookOf = (slot: string): FabricLook => looks[slot] ?? { hex: room.decor[slot] ?? mix(p.accent, p.wall, 0.4) };
  const f: Fill = (slot, fallback) => (looks[slot] || !fallback ? fabricFill(`${id}${slot}`) : fallback);
  const s: Sheen = (slot, d) => (hasSheen(lookOf(slot)) ? <path d={d} fill={`url(#${id}${slot}-sheen)`} style={{ mixBlendMode: "soft-light" }} pointerEvents="none" /> : null);
  const Scene = SCENES[room.layout];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("block h-full w-full", className)} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} preserveAspectRatio="xMidYMid slice">
      <defs>
        {slots.map((slot) => (
          <FabricPatternDef key={slot} id={`${id}${slot}`} look={lookOf(slot)} scale={0.8} />
        ))}
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor={shade(p.wall, 0.04 + p.light * 0.04)} />
          <stop offset="1" stopColor={shade(p.wall, -0.05)} />
        </linearGradient>
        <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(p.floor, -0.06)} />
          <stop offset="1" stopColor={p.floor} />
        </linearGradient>
      </defs>
      <rect width={W} height={FLOOR} fill={`url(#${id}-wall)`} />
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={`url(#${id}-floor)`} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${i * 125 - 60} ${H} L${i * 125 + 20} ${FLOOR}`} stroke="#1c1d18" strokeOpacity={0.05} strokeWidth={2} />
      ))}
      <rect y={FLOOR - 10} width={W} height={10} fill="#FBF8F2" opacity={0.85} />
      <Scene f={f} s={s} p={p} d={room.decor} />
      <rect width={W} height={H} fill="#FFF7E8" opacity={0.04 + p.light * 0.04} pointerEvents="none" />
    </svg>
  );
}
