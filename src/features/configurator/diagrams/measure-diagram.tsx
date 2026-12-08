/**
 * Diagramas acotados (SVG) que indican dónde medir: cotas con flechas,
 * líneas de referencia y etiquetas en centímetros. Son esquemas
 * orientativos, no planos a escala.
 */
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type MeasureDiagramKind = "window" | "table" | "bed" | "sofa" | "cushion";

export interface MeasureDiagramProps {
  kind: MeasureDiagramKind;
  className?: string;
  /** Valores en cm por clave de cota (p. ej. { windowWidth: 180 }). */
  values?: Record<string, number>;
  /** Clave de la cota a resaltar (campo enfocado). */
  highlight?: string;
}

// Colores fijos del esquema (equivalentes a los tokens de la marca).
const INK = "#3B3C35";
const SOFT = "#6B6C62";
const FAINT = "#A3A396";
const LINE = "#D9D1C2";
const PAPER = "#FBF8F2";
const ACCENT = "#B5643F";
const OLIVE = "#5E6B4A";

const fmt = (n: number) => `${new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 }).format(n)} cm`;

interface DimProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  /** Clave de la cota (para valores y resaltado). */
  k: string;
  ctx: Ctx;
  /** Posición de la etiqueta respecto de la cota. */
  side?: "above" | "below" | "left" | "right";
}

interface Ctx {
  marker: string;
  markerHi: string;
  values?: Record<string, number>;
  highlight?: string;
}

/** Cota con flechas en ambos extremos y etiqueta. */
function Dim({ x1, y1, x2, y2, label, k, ctx, side }: DimProps) {
  const hi = ctx.highlight === k;
  const color = hi ? ACCENT : INK;
  const v = ctx.values?.[k];
  const text = v != null && Number.isFinite(v) && v > 0 ? `${label} · ${fmt(v)}` : label;
  const horizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const s = side ?? (horizontal ? "above" : "right");
  const tx = s === "left" ? mx - 8 : s === "right" ? mx + 8 : mx;
  const ty = s === "above" ? my - 7 : s === "below" ? my + 15 : my + 4;
  const anchor = s === "left" ? "end" : s === "right" ? "start" : "middle";
  return (
    <g data-dim={k}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={hi ? 1.8 : 1.2} markerStart={`url(#${hi ? ctx.markerHi : ctx.marker})`} markerEnd={`url(#${hi ? ctx.markerHi : ctx.marker})`} />
      <text x={tx} y={ty} textAnchor={anchor} fontSize={11.5} fontWeight={hi ? 600 : 500} fill={color} paintOrder="stroke" stroke={PAPER} strokeWidth={4} strokeLinejoin="round" style={{ fontFamily: "var(--font-sans, system-ui)" }}>
        {text}
      </text>
    </g>
  );
}

/** Línea de referencia punteada (extensión de cota). */
function Ext({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={FAINT} strokeWidth={0.9} strokeDasharray="3 3" />;
}

function Caption({ x, y, children, anchor = "start" }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} fontSize={10.5} fill={SOFT} textAnchor={anchor} style={{ fontFamily: "var(--font-sans, system-ui)" }}>
      {children}
    </text>
  );
}

function WindowDiagram({ ctx }: { ctx: Ctx }) {
  // Ventana 160–360 x, 90–290 y; riel 120–400 a y=60; piso y=380.
  return (
    <g>
      <rect x={0} y={380} width={520} height={4} fill={LINE} />
      <Caption x={14} y={398}>Piso</Caption>
      {/* Ventana */}
      <rect x={160} y={90} width={200} height={200} fill="#EAF0F0" stroke={SOFT} strokeWidth={2} />
      <line x1={260} y1={90} x2={260} y2={290} stroke={SOFT} strokeWidth={1.4} />
      <rect x={150} y={290} width={220} height={8} fill={LINE} stroke={SOFT} strokeWidth={1} />
      <Caption x={376} y={300}>Alféizar</Caption>
      {/* Riel */}
      <rect x={120} y={56} width={280} height={6} rx={3} fill={INK} />
      <circle cx={120} cy={59} r={5} fill={INK} />
      <circle cx={400} cy={59} r={5} fill={INK} />
      {/* Cortina insinuada */}
      <path d="M124 64 q6 150 -2 314 h40 q-6 -160 0 -314z" fill={OLIVE} opacity={0.16} />
      <path d="M396 64 q-6 150 2 314 h-40 q6 -160 0 -314z" fill={OLIVE} opacity={0.16} />
      {/* Cotas */}
      <Ext x1={120} y1={54} x2={120} y2={24} />
      <Ext x1={400} y1={54} x2={400} y2={24} />
      <Dim x1={120} y1={30} x2={400} y2={30} label="Ancho del riel" k="railWidth" ctx={ctx} />
      <Dim x1={160} y1={180} x2={360} y2={180} label="Ancho de la ventana" k="windowWidth" ctx={ctx} />
      <Ext x1={404} y1={62} x2={470} y2={62} />
      <Dim x1={460} y1={62} x2={460} y2={380} label="Riel a piso" k="railToFloor" ctx={ctx} side="left" />
      <Dim x1={80} y1={62} x2={80} y2={290} label="Riel a alféizar" k="railToSill" ctx={ctx} side="right" />
      <Ext x1={76} y1={62} x2={118} y2={62} />
      <Ext x1={76} y1={290} x2={150} y2={290} />
    </g>
  );
}

function TableDiagram({ ctx }: { ctx: Ctx }) {
  // Vista superior a la izquierda, vista lateral a la derecha.
  return (
    <g>
      <Caption x={30} y={20}>Vista superior</Caption>
      {/* Mantel terminado */}
      <rect x={40} y={60} width={250} height={170} fill="none" stroke={OLIVE} strokeWidth={1.2} strokeDasharray="6 4" />
      <Caption x={44} y={248}>Mantel terminado</Caption>
      {/* Cubierta */}
      <rect x={80} y={95} width={170} height={100} fill="#E9DFCF" stroke={SOFT} strokeWidth={2} />
      <Dim x1={80} y1={130} x2={250} y2={130} label="Largo" k="length" ctx={ctx} />
      <Dim x1={210} y1={95} x2={210} y2={195} label="Ancho" k="width" ctx={ctx} side="left" />
      <Dim x1={250} y1={165} x2={290} y2={165} label="Caída" k="drop" ctx={ctx} side="below" />
      <Ext x1={80} y1={195} x2={80} y2={226} />

      <Caption x={330} y={20}>Vista lateral</Caption>
      <rect x={340} y={300} width={170} height={3} fill={LINE} />
      <rect x={350} y={120} width={140} height={10} fill="#C9B79C" stroke={SOFT} strokeWidth={1.4} />
      <rect x={358} y={130} width={8} height={170} fill="#C9B79C" stroke={SOFT} strokeWidth={1} />
      <rect x={474} y={130} width={8} height={170} fill="#C9B79C" stroke={SOFT} strokeWidth={1} />
      {/* mantel con caída */}
      <path d="M346 118 h148 v50 h-148z" fill={OLIVE} opacity={0.2} />
      <Dim x1={330} y1={120} x2={330} y2={300} label="Altura" k="height" ctx={ctx} side="right" />
      <Dim x1={504} y1={120} x2={504} y2={168} label="Caída" k="drop" ctx={ctx} side="left" />
      <Ext x1={494} y1={168} x2={512} y2={168} />
      <Caption x={340} y={330}>La caída no debe superar la altura.</Caption>
    </g>
  );
}

function BedDiagram({ ctx }: { ctx: Ctx }) {
  // Colchón en perspectiva simple.
  return (
    <g>
      <rect x={20} y={330} width={480} height={3} fill={LINE} />
      {/* base */}
      <path d="M90 270 h300 l70 -50 v40 l-70 50 h-300z" fill="#D8CBB6" stroke={SOFT} strokeWidth={1} />
      {/* colchón: cara frontal */}
      <rect x={90} y={210} width={300} height={60} rx={6} fill="#F3EEE4" stroke={SOFT} strokeWidth={2} />
      {/* cara superior */}
      <path d="M96 210 l70 -100 h294 l-70 100z" fill="#FBF8F2" stroke={SOFT} strokeWidth={2} />
      {/* cara lateral */}
      <path d="M390 210 l70 -100 v60 l-70 100z" fill="#EDE5D7" stroke={SOFT} strokeWidth={2} />
      {/* almohadas */}
      <rect x={196} y={118} width={84} height={22} rx={10} fill="#FFFFFF" stroke={FAINT} transform="skewX(-35)" />
      <rect x={300} y={118} width={84} height={22} rx={10} fill="#FFFFFF" stroke={FAINT} transform="skewX(-35)" />
      <Dim x1={96} y1={292} x2={390} y2={292} label="Ancho" k="width" ctx={ctx} side="below" />
      <Ext x1={90} y1={272} x2={90} y2={298} />
      <Ext x1={390} y1={272} x2={390} y2={298} />
      <Dim x1={404} y1={222} x2={474} y2={122} label="Largo" k="length" ctx={ctx} side="right" />
      <Dim x1={70} y1={210} x2={70} y2={270} label="Altura" k="height" ctx={ctx} side="left" />
      <Ext x1={66} y1={210} x2={92} y2={210} />
      <Ext x1={66} y1={270} x2={92} y2={270} />
      <Caption x={260} y={60} anchor="middle">Mide el colchón sin sábanas; incluye el pillow top.</Caption>
    </g>
  );
}

function SofaDiagram({ ctx }: { ctx: Ctx }) {
  // Vista frontal a la izquierda y lateral a la derecha.
  return (
    <g>
      <Caption x={20} y={20}>Vista frontal</Caption>
      <rect x={10} y={330} width={510} height={3} fill={LINE} />
      {/* respaldo */}
      <rect x={60} y={110} width={240} height={110} rx={14} fill="#D9CDB8" stroke={SOFT} strokeWidth={1.6} />
      {/* brazos */}
      <rect x={40} y={170} width={42} height={150} rx={12} fill="#CFC1A9" stroke={SOFT} strokeWidth={1.6} />
      <rect x={278} y={170} width={42} height={150} rx={12} fill="#CFC1A9" stroke={SOFT} strokeWidth={1.6} />
      {/* asiento */}
      <rect x={82} y={215} width={196} height={45} rx={8} fill="#E6DCCB" stroke={SOFT} strokeWidth={1.4} />
      <line x1={147} y1={217} x2={147} y2={258} stroke={FAINT} />
      <line x1={213} y1={217} x2={213} y2={258} stroke={FAINT} />
      <rect x={82} y={260} width={196} height={60} fill="#D9CDB8" stroke={SOFT} strokeWidth={1.4} />
      <rect x={56} y={320} width={8} height={10} fill={INK} />
      <rect x={296} y={320} width={8} height={10} fill={INK} />
      <Dim x1={40} y1={60} x2={320} y2={60} label="Ancho total" k="totalWidth" ctx={ctx} />
      <Ext x1={40} y1={166} x2={40} y2={54} />
      <Ext x1={320} y1={166} x2={320} y2={54} />
      <Dim x1={82} y1={240} x2={278} y2={240} label="Asiento" k="seatWidth" ctx={ctx} />
      <Dim x1={20} y1={110} x2={20} y2={330} label="Alto" k="totalHeight" ctx={ctx} side="right" />
      <Ext x1={16} y1={110} x2={60} y2={110} />
      <Dim x1={61} y1={150} x2={61} y2={170} label="Brazo" k="armWidth" ctx={ctx} side="right" />

      <Caption x={360} y={20}>Vista lateral</Caption>
      <path d="M370 110 h40 v100 h80 v120 h-120z" fill="#D9CDB8" stroke={SOFT} strokeWidth={1.6} />
      <rect x={410} y={215} width={80} height={30} rx={6} fill="#E6DCCB" stroke={SOFT} strokeWidth={1.2} />
      <Dim x1={370} y1={360} x2={490} y2={360} label="Profundidad" k="depth" ctx={ctx} side="below" />
      <Ext x1={370} y1={332} x2={370} y2={366} />
      <Ext x1={490} y1={332} x2={490} y2={366} />
      <Dim x1={410} y1={200} x2={490} y2={200} label="Fondo asiento" k="seatDepth" ctx={ctx} />
      <Dim x1={505} y1={245} x2={505} y2={330} label="Asiento" k="seatHeight" ctx={ctx} side="left" />
      <Dim x1={360} y1={170} x2={360} y2={330} label="Brazo" k="armHeight" ctx={ctx} side="left" />
      <Ext x1={356} y1={170} x2={372} y2={170} />
      <Dim x1={385} y1={110} x2={385} y2={210} label="Respaldo" k="backHeight" ctx={ctx} side="right" />
    </g>
  );
}

function CushionDiagram({ ctx }: { ctx: Ctx }) {
  return (
    <g>
      <Caption x={30} y={20}>Frente</Caption>
      <path d="M70 80 q100 -14 200 0 q14 100 0 200 q-100 14 -200 0 q-14 -100 0 -200z" fill="#E6DCCB" stroke={SOFT} strokeWidth={2} />
      <path d="M90 100 q80 -10 160 0" stroke="#fff" strokeWidth={2} opacity={0.6} fill="none" />
      <Dim x1={70} y1={52} x2={270} y2={52} label="Largo" k="length" ctx={ctx} />
      <Ext x1={70} y1={78} x2={70} y2={46} />
      <Ext x1={270} y1={78} x2={270} y2={46} />
      <Dim x1={300} y1={80} x2={300} y2={280} label="Ancho" k="width" ctx={ctx} side="right" />
      <Ext x1={272} y1={80} x2={306} y2={80} />
      <Ext x1={272} y1={280} x2={306} y2={280} />
      <Caption x={170} y={310} anchor="middle">Mide de costura a costura, sin inflar.</Caption>

      <Caption x={390} y={20}>Perfil</Caption>
      <rect x={400} y={140} width={100} height={40} rx={8} fill="#E6DCCB" stroke={SOFT} strokeWidth={2} />
      <Dim x1={515} y1={140} x2={515} y2={180} label="Fuelle" k="thickness" ctx={ctx} side="left" />
      <Caption x={390} y={240}>Redondo o cilíndrico:</Caption>
      <circle cx={450} cy={290} r={30} fill="#E6DCCB" stroke={SOFT} strokeWidth={2} />
      <Dim x1={420} y1={290} x2={480} y2={290} label="Ø" k="diameter" ctx={ctx} side="below" />
    </g>
  );
}

const TITLES: Record<MeasureDiagramKind, string> = {
  window: "Cómo medir una ventana para cortinas",
  table: "Cómo medir una mesa para el mantel",
  bed: "Cómo medir un colchón",
  sofa: "Cómo medir un sofá o sillón",
  cushion: "Cómo medir un cojín",
};

const DESCRIPTIONS: Record<MeasureDiagramKind, string> = {
  window: "Cotas: ancho del riel, ancho de la ventana, altura del riel al piso y altura del riel al alféizar.",
  table: "Cotas: largo y ancho de la cubierta, caída por lado y altura de la mesa.",
  bed: "Cotas: ancho, largo y altura del colchón.",
  sofa: "Cotas: ancho total, ancho del asiento, alto total, profundidad, fondo y altura del asiento, altura y ancho del brazo y altura del respaldo.",
  cushion: "Cotas: largo, ancho, fuelle y diámetro.",
};

const VIEWBOX: Record<MeasureDiagramKind, string> = {
  window: "0 0 520 410",
  table: "0 0 520 345",
  bed: "0 0 520 345",
  sofa: "0 0 530 385",
  cushion: "0 0 530 330",
};

/**
 * Diagrama de medición acotado. `values` muestra las medidas ingresadas en
 * cada cota y `highlight` resalta la cota del campo enfocado.
 */
export function MeasureDiagram({ kind, className, values, highlight }: MeasureDiagramProps) {
  const raw = useId();
  const id = `md${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ctx: Ctx = { marker: `${id}-a`, markerHi: `${id}-h`, values, highlight };
  const titleId = `${id}-t`;
  const descId = `${id}-d`;
  return (
    <svg viewBox={VIEWBOX[kind]} role="img" aria-labelledby={`${titleId} ${descId}`} className={cn("block h-auto w-full", className)} xmlns="http://www.w3.org/2000/svg">
      <title id={titleId}>{TITLES[kind]}</title>
      <desc id={descId}>{DESCRIPTIONS[kind]}</desc>
      <defs>
        <marker id={ctx.marker} viewBox="0 0 10 10" refX={5} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
          <path d="M0 1 L9 5 L0 9 z" fill={INK} />
        </marker>
        <marker id={ctx.markerHi} viewBox="0 0 10 10" refX={5} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
          <path d="M0 1 L9 5 L0 9 z" fill={ACCENT} />
        </marker>
      </defs>
      <rect width="100%" height="100%" fill={PAPER} rx={8} />
      {kind === "window" && <WindowDiagram ctx={ctx} />}
      {kind === "table" && <TableDiagram ctx={ctx} />}
      {kind === "bed" && <BedDiagram ctx={ctx} />}
      {kind === "sofa" && <SofaDiagram ctx={ctx} />}
      {kind === "cushion" && <CushionDiagram ctx={ctx} />}
    </svg>
  );
}

/** Tipo de diagrama asociado al `diagram` de un paso del esquema. */
export function diagramKindFor(diagram: string | undefined): MeasureDiagramKind | null {
  switch (diagram) {
    case "window":
      return "window";
    case "table":
      return "table";
    case "mattress":
    case "bed":
      return "bed";
    case "furniture":
    case "upholstery":
    case "sofa":
      return "sofa";
    case "cushion":
      return "cushion";
    default:
      return null;
  }
}
