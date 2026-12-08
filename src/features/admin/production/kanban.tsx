"use client";

import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { useState, type DragEvent } from "react";
import type { WorkKind, WorkOrder } from "@/domain";
import { IconButton } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { Badge } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { WORK_KIND_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatDay } from "../agenda/dates";
import { kanbanColumns } from "@/services/production";
import { staffName, useActingStaff } from "./staff";
import { customerName, isLateOn, moveToStage, neighborStages } from "./work-helpers";

/** Tablero por etapas del flujo de un tipo de trabajo. Mover con botones (teclado) o arrastrando. */
export function ProductionKanban({ kind, onKind, today, assignee, lateOnly }: { kind: WorkKind; onKind: (k: WorkKind) => void; today: string | null; assignee?: string; lateOnly?: boolean }) {
  const db = useDb();
  const staff = useActingStaff();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const filter = (w: WorkOrder) => (!assignee || (assignee === "_none" ? !w.assigneeId : w.assigneeId === assignee)) && (!lateOnly || isLateOn(db, w, today));
  const columns = kanbanColumns(db, kind).map((c) => ({ ...c, items: c.items.filter(filter).sort((a, b) => a.dueDate.localeCompare(b.dueDate)) }));
  const kindCounts = (["tapiceria", "confeccion", "instalacion"] as WorkKind[]).map((k) => ({ k, n: db.workOrders.filter((w) => w.kind === k && filter(w)).length }));

  const move = (wo: WorkOrder, stageId: string) => {
    if (wo.stage === stageId) return;
    const r = moveToStage(wo.id, stageId, undefined, staff.name);
    const msg = `${wo.number} movida a «${r.stageLabel}».`;
    setAnnounce(msg);
    toast({ title: msg, description: [r.orderMessage, r.reservationConsumed ? "Se descontó la tela reservada del inventario." : undefined].filter(Boolean).join(" ") || undefined });
  };

  const onDrop = (e: DragEvent, stageId: string) => {
    e.preventDefault();
    setOverStage(null);
    const wo = db.workOrders.find((w) => w.id === (dragId ?? e.dataTransfer.getData("text/plain")));
    setDragId(null);
    if (wo) move(wo, stageId);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="Tipo de trabajo"
          value={kind}
          onChange={(k) => onKind(k as WorkKind)}
          options={kindCounts.map(({ k, n }) => ({ value: k, label: `${WORK_KIND_LABELS[k]} (${n})` }))}
        />
        <p className="text-[12.5px] text-ink-soft">Usa las flechas de cada tarjeta para cambiar de etapa (también puedes arrastrarlas en escritorio).</p>
      </div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        <ol className="flex min-w-max gap-3" aria-label={`Etapas de ${WORK_KIND_LABELS[kind]}`}>
          {columns.map(({ stage, items }) => (
            <li
              key={stage.id}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                setOverStage(stage.id);
              }}
              onDragLeave={() => setOverStage((s) => (s === stage.id ? null : s))}
              onDrop={(e) => onDrop(e, stage.id)}
              className={cn("flex shrink-0 flex-col rounded-md border border-line bg-linen/40 transition-[width,background-color]", items.length || dragId ? "w-64" : "w-36", overStage === stage.id && "border-olive-deep bg-olive-soft/40")}
            >
              <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
                <h3 className={cn("font-sans text-[13px] font-semibold", items.length ? "text-ink" : "text-ink-soft")} title={stage.description}>
                  {stage.label}
                </h3>
                <span className="rounded-full bg-surface px-2 text-[12px] tabular-nums text-ink-soft">{items.length}</span>
              </div>
              <ul className="flex min-h-24 flex-1 flex-col gap-2 p-2" aria-label={`${stage.label}: ${items.length} órdenes`}>
                {items.map((wo) => (
                  <KanbanCard key={wo.id} wo={wo} today={today} dragging={dragId === wo.id} onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", wo.id);
                    e.dataTransfer.effectAllowed = "move";
                    setDragId(wo.id);
                  }} onDragEnd={() => {
                    setDragId(null);
                    setOverStage(null);
                  }} onMove={(stageId) => move(wo, stageId)} />
                ))}
                {!items.length && <li className="px-1 py-3 text-center text-[12px] text-ink-faint">Sin órdenes</li>}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function KanbanCard({ wo, today, dragging, onDragStart, onDragEnd, onMove }: { wo: WorkOrder; today: string | null; dragging: boolean; onDragStart: (e: DragEvent) => void; onDragEnd: () => void; onMove: (stageId: string) => void }) {
  const db = useDb();
  const { prev, next } = neighborStages(db, wo);
  const late = isLateOn(db, wo, today);
  return (
    <li draggable onDragStart={onDragStart} onDragEnd={onDragEnd} className={cn("group rounded-sm border border-line bg-surface p-2.5 shadow-[0_1px_0_rgb(0_0_0/0.03)]", dragging && "opacity-50", late && "border-l-2 border-l-danger")}>
      <div className="flex items-start gap-1.5">
        <GripVertical className="mt-0.5 hidden size-3.5 shrink-0 cursor-grab text-ink-faint md:block" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="flex items-center justify-between gap-2 text-[12px] text-ink-soft">
            <Link href={`/admin/produccion/${wo.id}`} className="font-medium text-ink hover:underline hover:underline-offset-4">
              {wo.number}
            </Link>
            {wo.priority === "alta" && <Badge tone="danger">Alta</Badge>}
          </p>
          <p className="mt-0.5 truncate text-[13px] font-medium" title={wo.title}>
            {wo.title}
          </p>
          <p className="truncate text-[12px] text-ink-soft">{customerName(db, wo)}</p>
          <p className={cn("mt-1 flex items-center gap-1 text-[12px]", late ? "font-medium text-danger" : "text-ink-soft")}>
            {late && <AlertTriangle className="size-3.5" aria-hidden />}
            {late ? "Atrasada · " : "Entrega "}
            {formatDay(wo.dueDate)}
          </p>
          <p className="truncate text-[12px] text-ink-faint">{staffName(db, wo.assigneeId)}</p>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-line pt-1.5">
        <IconButton size="sm" label={prev ? `Mover ${wo.number} a «${prev.label}»` : "Primera etapa"} disabled={!prev} onClick={() => prev && onMove(prev.id)}>
          <ChevronLeft />
        </IconButton>
        <span className="truncate px-1 text-[11.5px] text-ink-faint">{next ? `Siguiente: ${next.label}` : "Etapa final"}</span>
        <IconButton size="sm" label={next ? `Avanzar ${wo.number} a «${next.label}»` : "Etapa final"} disabled={!next} onClick={() => next && onMove(next.id)}>
          <ChevronRight />
        </IconButton>
      </div>
    </li>
  );
}
