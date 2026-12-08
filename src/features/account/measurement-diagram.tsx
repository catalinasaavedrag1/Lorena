import { useId } from "react";
import type { MeasurementData } from "@/domain";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

const STROKE = "currentColor";

function DimLine({ x1, y1, x2, y2, label, vertical, marker }: { x1: number; y1: number; x2: number; y2: number; label: string; vertical?: boolean; marker: string }) {
  return (
    <g className="text-terracotta-deep">
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={STROKE} strokeWidth={1} markerStart={`url(#${marker})`} markerEnd={`url(#${marker})`} />
      <text x={(x1 + x2) / 2 + (vertical ? 4 : 0)} y={(y1 + y2) / 2 + (vertical ? 3 : -4)} fontSize={9} fill={STROKE} textAnchor={vertical ? "start" : "middle"} fontFamily="inherit">
        {label}
      </text>
    </g>
  );
}

const n = (v?: number) => (v == null ? "—" : formatNumber(v));

/** Diagrama esquemático de un perfil de medidas (ventana, mesa, cama o mueble). */
export function MeasurementDiagram({ data, className }: { data: MeasurementData; className?: string }) {
  const marker = `arr${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 160 120" className={cn("text-ink-soft", className)} role="img" aria-label="Diagrama de medidas">
      <defs>
        <marker id={marker} viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L6 3 L0 6z" fill="currentColor" />
        </marker>
      </defs>
      {data.kind === "window" && (
        <g fill="none" stroke={STROKE} strokeWidth={1.2}>
          <line x1={22} y1={18} x2={128} y2={18} strokeWidth={2.4} />
          <rect x={45} y={30} width={60} height={50} />
          <line x1={75} y1={30} x2={75} y2={80} />
          <line x1={10} y1={112} x2={150} y2={112} strokeDasharray="3 3" />
          <path d="M26 20 q6 45 0 90" />
          <path d="M124 20 q-6 45 0 90" />
          <DimLine marker={marker} x1={22} y1={10} x2={128} y2={10} label={`riel ${n(data.railWidth)}`} />
          <DimLine marker={marker} x1={45} y1={88} x2={105} y2={88} label={`vent. ${n(data.windowWidth)}`} />
          <DimLine marker={marker} x1={138} y1={18} x2={138} y2={112} label={n(data.railToFloor)} vertical />
        </g>
      )}
      {data.kind === "table" && (
        <g fill="none" stroke={STROKE} strokeWidth={1.2}>
          {data.shape === "redonda" ? (
            <circle cx={80} cy={58} r={36} />
          ) : data.shape === "ovalada" ? (
            <ellipse cx={80} cy={58} rx={56} ry={32} />
          ) : data.shape === "cuadrada" ? (
            <rect x={46} y={24} width={68} height={68} />
          ) : (
            <rect x={22} y={32} width={116} height={54} />
          )}
          {data.shape === "redonda" ? (
            <DimLine marker={marker} x1={44} y1={58} x2={116} y2={58} label={`Ø ${n(data.diameter ?? data.length)}`} />
          ) : (
            <>
              <DimLine marker={marker} x1={data.shape === "cuadrada" ? 46 : 22} y1={data.shape === "cuadrada" ? 16 : 22} x2={data.shape === "cuadrada" ? 114 : 138} y2={data.shape === "cuadrada" ? 16 : 22} label={n(data.length)} />
              {data.shape !== "cuadrada" && <DimLine marker={marker} x1={148} y1={32} x2={148} y2={86} label={n(data.width)} vertical />}
            </>
          )}
          <text x={80} y={112} fontSize={9} textAnchor="middle" fill={STROKE} stroke="none">
            alto {n(data.height)} cm
          </text>
        </g>
      )}
      {data.kind === "bed" && (
        <g fill="none" stroke={STROKE} strokeWidth={1.2}>
          <rect x={40} y={14} width={70} height={92} rx={4} />
          <rect x={48} y={20} width={24} height={12} rx={3} />
          <rect x={78} y={20} width={24} height={12} rx={3} />
          <DimLine marker={marker} x1={40} y1={112} x2={110} y2={112} label="" />
          <text x={75} y={108} fontSize={9} textAnchor="middle" fill={STROKE} stroke="none">
            {n(data.mattressWidth)}
          </text>
          <DimLine marker={marker} x1={122} y1={14} x2={122} y2={106} label={n(data.mattressLength)} vertical />
          <text x={8} y={62} fontSize={9} fill={STROKE} stroke="none">
            h {n(data.mattressHeight)}
          </text>
        </g>
      )}
      {data.kind === "furniture" && (
        <g fill="none" stroke={STROKE} strokeWidth={1.2}>
          <path d="M28 40 h104 v26 h-104z" />
          <path d="M18 50 h14 v40 h-14z M128 50 h14 v40 h-14z" />
          <path d="M32 66 h96 v24 h-96z" />
          <line x1={64} y1={66} x2={64} y2={90} />
          <line x1={96} y1={66} x2={96} y2={90} />
          <line x1={24} y1={90} x2={24} y2={98} />
          <line x1={136} y1={90} x2={136} y2={98} />
          <DimLine marker={marker} x1={18} y1={30} x2={142} y2={30} label={n(data.totalWidth)} />
          <DimLine marker={marker} x1={150} y1={40} x2={150} y2={98} label={n(data.totalHeight)} vertical />
          <text x={80} y={112} fontSize={9} textAnchor="middle" fill={STROKE} stroke="none">
            fondo {n(data.depth)} cm
          </text>
        </g>
      )}
    </svg>
  );
}
