"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { WorkOrder } from "@/domain";
import { ProductArt } from "@/components/art/product-art";
import { MediaImage } from "@/components/art/media-image";
import { Badge } from "@/components/ui/feedback";
import { Timeline } from "@/components/ui/misc";
import { WORK_KIND_LABELS } from "@/data/vocabulary";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { fabricVariant } from "@/services/fabrics";
import { isFinished, stageLabel, workProgress, workTimeline } from "@/services/production";
import { ProgressBar } from "./progress-bar";

const RENDER_BY_KIND: Record<WorkOrder["kind"], string> = { tapiceria: "armchair", confeccion: "curtain", instalacion: "rod" };

/** Seguimiento de una orden de trabajo (tapicería, confección o instalación) para el cliente. */
export function WorkOrderTracker({ workOrder, defaultOpen = false, className }: { workOrder: WorkOrder; defaultOpen?: boolean; className?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  const data = useQuery(
    (db) => ({
      progress: workProgress(db, workOrder),
      timeline: workTimeline(db, workOrder),
      stage: stageLabel(db, workOrder),
      finished: isFinished(db, workOrder),
      fabric: fabricVariant(db, workOrder.fabricId, workOrder.fabricVariantId),
    }),
    [workOrder],
  );
  const current = data.timeline.find((s) => s.state === "current");
  const pct = Math.round(data.progress * 100);
  const panelId = `wo-${workOrder.id}`;
  return (
    <article className={cn("rounded-md border border-line bg-surface", className)}>
      <div className="flex gap-4 p-4">
        <div className="size-16 shrink-0 overflow-hidden rounded-sm bg-linen">
          <ProductArt render={RENDER_BY_KIND[workOrder.kind]} hex={data.fabric?.variant.hex ?? "#B3A893"} accentHex={data.fabric?.variant.accentHex} pattern={data.fabric?.fabric.pattern} texture={data.fabric?.fabric.texture} ratio="square" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-[12px] tracking-wide text-ink-soft uppercase">
              {WORK_KIND_LABELS[workOrder.kind]} · {workOrder.number}
            </p>
            <Badge tone={data.finished ? "success" : "accent"}>{data.stage}</Badge>
          </div>
          <p className="mt-0.5 font-medium text-ink">{workOrder.title}</p>
          <p className="text-[13px] text-ink-soft">
            {[workOrder.dimensions, data.fabric ? `${data.fabric.fabric.name} · ${data.fabric.variant.name}` : null].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <ProgressBar value={data.progress} label={`Avance de ${workOrder.title}`} className="flex-1" />
            <span className="text-[12px] text-ink-soft tabular-nums">{pct} %</span>
          </div>
          <p className="mt-1.5 text-[12.5px] text-ink-soft">
            {data.finished ? "Trabajo finalizado." : current ? current.description : ""} {!data.finished && <>Fecha estimada: {formatDate(`${workOrder.dueDate}T12:00:00`)}.</>}
          </p>
        </div>
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between border-t border-line px-4 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-linen/50 print:hidden"
      >
        {open ? "Ocultar etapas" : "Ver todas las etapas"}
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <div id={panelId} hidden={!open} className="border-t border-line px-4 py-4 print:block">
        <Timeline
          entries={data.timeline.map((s) => ({
            id: s.id,
            title: s.label,
            description: s.description,
            state: s.state,
            meta: s.at && s.state !== "pending" ? formatDateTime(s.at) : undefined,
            children: s.progress.length ? (
              <ul className="mt-2 flex flex-wrap gap-2" aria-label={`Avances: ${s.label}`}>
                {s.progress.map((p) => (
                  <li key={p.id} className="w-28">
                    <div className="aspect-square overflow-hidden rounded-sm bg-linen">
                      {p.media ? <MediaImage mediaRef={p.media} alt={p.caption} className="h-full w-full" /> : <ProductArt render={RENDER_BY_KIND[workOrder.kind]} hex={p.hex ?? "#B3A893"} ratio="square" title={`Ilustración de avance: ${p.caption}`} />}
                    </div>
                    <p className="mt-1 text-[11.5px] leading-snug text-ink-soft">{p.caption}</p>
                  </li>
                ))}
              </ul>
            ) : undefined,
          }))}
        />
        <p className="mt-4 text-[12px] text-ink-faint">Las imágenes de avance son ilustraciones demostrativas cuando el taller no adjunta fotografías.</p>
      </div>
    </article>
  );
}
