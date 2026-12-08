"use client";

import { ZoomIn, ZoomOut } from "lucide-react";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Fabric, FabricVariant } from "@/domain";
import { FabricSwatchArt, ProductArt } from "@/components/art/product-art";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { fabricViews } from "./lib";

const ZOOM = 2.6;
const clamp = (n: number) => Math.min(100, Math.max(0, n));

/**
 * Muestra grande con lupa: con mouse se amplía al pasar el cursor; con teclado
 * o pantalla táctil se activa con el botón "Lupa" y se recorre con flechas o arrastrando.
 */
export function ZoomableSwatch({ fabric, variant }: { fabric: Fabric; variant: FabricVariant }) {
  const [zoom, setZoom] = useState(false);
  const [hover, setHover] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const active = zoom || hover;

  const track = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" && !zoom) return;
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin({ x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(((e.clientY - r.top) / r.height) * 100) });
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = 10;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (e.key === "Escape" && zoom) {
      e.preventDefault();
      setZoom(false);
    } else if (e.key === "+" || e.key === "=" || e.key === "Enter") {
      e.preventDefault();
      setZoom(true);
    } else if (e.key === "-") {
      e.preventDefault();
      setZoom(false);
    } else if (zoom && moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key]!;
      setOrigin((o) => ({ x: clamp(o.x + dx), y: clamp(o.y + dy) }));
    }
  };

  return (
    <div className="relative">
      <div
        role="group"
        aria-roledescription="visor con lupa"
        aria-label={`Muestra de ${fabric.name}, color ${variant.name}. ${zoom ? "Ampliada: usa las flechas para recorrerla y Escape para salir." : "Presiona Enter o el botón Lupa para ampliar la trama."}`}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onPointerMove={track}
        onPointerDown={track}
        className={cn("relative aspect-square overflow-hidden rounded-sm bg-linen", active ? "cursor-zoom-out" : "cursor-zoom-in", zoom && "touch-none")}
      >
        <div className="h-full w-full transition-transform duration-200 ease-out" style={{ transform: active ? `scale(${ZOOM})` : undefined, transformOrigin: `${origin.x}% ${origin.y}%` }}>
          <FabricSwatchArt hex={variant.hex} accentHex={variant.accentHex} pattern={fabric.pattern} texture={fabric.texture} folded={false} title={`${fabric.name}, color ${variant.name} (ilustración)`} />
        </div>
      </div>
      <Button variant="secondary" size="sm" className="absolute right-3 bottom-3 bg-surface/95 backdrop-blur" aria-pressed={zoom} onClick={() => setZoom((z) => !z)}>
        {zoom ? <ZoomOut aria-hidden /> : <ZoomIn aria-hidden />}
        {zoom ? "Reducir" : "Lupa"}
      </Button>
      <p className="sr-only" aria-live="polite">
        {zoom ? "Lupa activada" : ""}
      </p>
    </div>
  );
}

/** Galería: muestra con lupa, rollo y la tela aplicada (cortina, sofá…) según sus usos. */
export function FabricGallery({ fabric, variant }: { fabric: Fabric; variant: FabricVariant }) {
  const views = fabricViews(fabric);
  const [viewId, setViewId] = useState(views[0]!.id);
  const view = views.find((v) => v.id === viewId) ?? views[0]!;
  return (
    <div>
      {view.render === "swatch" ? (
        <ZoomableSwatch fabric={fabric} variant={variant} />
      ) : (
        <div className="aspect-square overflow-hidden rounded-sm bg-linen">
          <ProductArt render={view.render} ratio="square" hex={variant.hex} accentHex={variant.accentHex} pattern={fabric.pattern} texture={fabric.texture} title={`${fabric.name} en ${variant.name}: ${view.label.toLowerCase()} (ilustración)`} />
        </div>
      )}
      <ul className="mt-3 grid grid-cols-4 gap-2" aria-label="Vistas de la tela">
        {views.map((v) => {
          const on = v.id === view.id;
          return (
            <li key={v.id}>
              <button type="button" aria-pressed={on} onClick={() => setViewId(v.id)} className={cn("group block w-full cursor-pointer text-left", on ? "text-ink" : "text-ink-soft hover:text-ink")}>
                <span className={cn("block aspect-square overflow-hidden rounded-sm bg-linen ring-offset-2 ring-offset-canvas transition-shadow", on ? "ring-[1.5px] ring-ink" : "group-hover:ring-1 group-hover:ring-line-strong")}>
                  {v.render === "swatch" ? (
                    <FabricSwatchArt hex={variant.hex} accentHex={variant.accentHex} pattern={fabric.pattern} texture={fabric.texture} />
                  ) : (
                    <ProductArt render={v.render} ratio="square" hex={variant.hex} accentHex={variant.accentHex} pattern={fabric.pattern} texture={fabric.texture} />
                  )}
                </span>
                <span className="mt-1.5 block truncate text-[12px]">{v.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[12px] text-ink-faint">Ilustraciones generadas a partir de la tela: el color real puede variar. Pide una muestra para verla en persona.</p>
    </div>
  );
}
