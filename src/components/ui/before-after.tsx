"use client";

import { useRef, useState, type ReactNode } from "react";
import { ChevronsLeftRight } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Comparador antes/después. Se controla arrastrando, con clic o con el
 * teclado (flechas) mediante un control deslizante accesible.
 */
export function BeforeAfter({ before, after, label = "Comparar antes y después", className, initial = 50 }: { before: ReactNode; after: ReactNode; label?: string; className?: string; initial?: number }) {
  const [pos, setPos] = useState(initial);
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const setFromClient = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setPos(Math.min(100, Math.max(0, ((clientX - box.left) / box.width) * 100)));
  };
  return (
    <div
      ref={ref}
      className={cn("relative isolate cursor-ew-resize select-none overflow-hidden rounded-md bg-linen touch-pan-y", className)}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        setFromClient(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && setFromClient(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      <div className="absolute inset-0">{after}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        {before}
      </div>
      <span className="pointer-events-none absolute top-3 left-3 rounded-sm bg-ink/70 px-2 py-0.5 text-xs font-medium text-white">Antes</span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-sm bg-ink/70 px-2 py-0.5 text-xs font-medium text-white">Después</span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(pos)}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={label}
        aria-valuetext={`${Math.round(pos)}% antes`}
        className="peer pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/90 peer-focus-visible:[&>span]:ring-2 peer-focus-visible:[&>span]:ring-olive" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-soft">
          <ChevronsLeftRight className="size-5" aria-hidden />
        </span>
      </div>
    </div>
  );
}
