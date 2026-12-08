"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarPlus, FileSearch, Plus, Trash2, Truck } from "lucide-react";
import { use, useState } from "react";
import type { PhotoRef, ProductionTask, WorkOrder } from "@/domain";
import { MediaImage } from "@/components/art/media-image";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox, Segmented } from "@/components/ui/choice";
import { Badge, EmptyState, Notice } from "@/components/ui/feedback";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import { PhotoUploader } from "@/components/ui/photo-uploader";
import { toast } from "@/components/ui/toast";
import { APPOINTMENT_KIND, APPOINTMENT_STATUS, LOGISTICS_OPTIONS, ORDER_STATUS, WORK_KIND_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP, formatDate, formatDateTime, formatMeters } from "@/lib/format";
import { uid } from "@/lib/ids";
import { variantStock } from "@/services/inventory";
import { addProgress, addTask, removeTask, stagesFor, toggleQuality, toggleTask, updateWorkOrder, workOrderById, workProgress, workTimeline } from "@/services/production";
import { releaseReservation, reserveFabric } from "@/services/admin/inventory";
import { AdminPage, KeyValueList, Panel, StatusBadge } from "@/features/admin/ui";
import { AppointmentDialog } from "../agenda/appointment-form";
import { formatDay, useTodayIso } from "../agenda/dates";
import { NumInput } from "../quotes/fields";
import { StaffSelect, staffName, useActingStaff } from "./staff";
import { customerName, isLateOn, moveToStage, neighborStages } from "./work-helpers";

const TASK_KIND_LABELS: Record<ProductionTask["kind"], string> = {
  corte: "Corte",
  confeccion: "Confección",
  tapizado: "Tapizado",
  terminaciones: "Terminaciones",
  calidad: "Control de calidad",
  evaluacion: "Evaluación",
  retiro: "Retiro",
  entrega: "Entrega",
  instalacion: "Instalación",
};

export function WorkOrderDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <WorkOrderDetail id={id} />;
}

export function WorkOrderDetail({ id }: { id: string }) {
  const db = useDb();
  const today = useTodayIso();
  const staff = useActingStaff();
  const wo = workOrderById(db, id);

  if (!wo) {
    return (
      <AdminPage title="Orden no encontrada" breadcrumbs={[{ label: "Producción", href: "/admin/produccion" }, { label: "No encontrada" }]}>
        <EmptyState
          icon={<FileSearch />}
          title="No encontramos esta orden de trabajo"
          description="Puede haber sido eliminada al restablecer los datos de demostración."
          action={
            <Button asChild variant="secondary">
              <Link href="/admin/produccion">Volver a producción</Link>
            </Button>
          }
        />
      </AdminPage>
    );
  }

  const { next, index, total } = neighborStages(db, wo);
  const late = isLateOn(db, wo, today);
  const stage = stagesFor(db, wo.kind)[index];

  const advance = () => {
    if (!next) return;
    const r = moveToStage(wo.id, next.id, undefined, staff.name);
    toast({ title: `${wo.number}: «${r.stageLabel}»`, description: [r.orderMessage, r.reservationConsumed ? "Se descontó la tela reservada del inventario." : undefined].filter(Boolean).join(" ") || undefined });
  };

  return (
    <AdminPage
      title={
        <>
          {wo.number} <span className="text-ink-soft">· {wo.title}</span>
        </>
      }
      breadcrumbs={[{ label: "Producción", href: "/admin/produccion" }, { label: wo.number }]}
      meta={
        <>
          <Badge tone="olive">{WORK_KIND_LABELS[wo.kind]}</Badge>
          <StatusBadge tone={index === total - 1 ? "success" : "accent"}>{stage?.label ?? wo.stage}</StatusBadge>
          {late && (
            <Badge tone="danger">
              <AlertTriangle className="size-3" aria-hidden /> Atrasada
            </Badge>
          )}
          {wo.priority === "alta" && <Badge tone="danger">Prioridad alta</Badge>}
        </>
      }
      actions={
        next ? (
          <Button onClick={advance}>
            Avanzar a «{next.label}» <ArrowRight aria-hidden />
          </Button>
        ) : (
          <Badge tone="success">Trabajo finalizado</Badge>
        )
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <StagesPanel wo={wo} />
          <Panel title="Detalle del trabajo">
            <KeyValueList
              items={[
                { label: "Pieza / mueble", value: wo.subject },
                { label: "Medidas", value: wo.dimensions },
                { label: "Materiales", value: wo.materials.join(", ") },
                { label: "Terminaciones", value: wo.finishes.join(", ") },
                { label: "Notas", value: wo.notes, wide: true },
              ]}
            />
            {wo.photos.length > 0 && (
              <>
                <p className="mt-4 mb-2 text-[12px] text-ink-soft">Fotos de la solicitud (el sistema no analiza imágenes)</p>
                <ul className="flex flex-wrap gap-2">
                  {wo.photos.map((m, i) => (
                    <li key={m + i}>
                      <MediaImage mediaRef={m} alt={`Foto ${i + 1} de ${wo.title}`} className="size-24 rounded-sm" />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>
          <ProgressPanel wo={wo} />
          <TasksPanel wo={wo} today={today} />
          <QualityPanel wo={wo} />
          {wo.kind === "tapiceria" && <LogisticsPanel wo={wo} today={today} />}
          <HistoryPanel wo={wo} />
        </div>
        <aside className="space-y-4" aria-label="Datos de la orden">
          <AssignmentPanel wo={wo} />
          <LinksPanel wo={wo} />
          <MaterialsPanel wo={wo} />
        </aside>
      </div>
    </AdminPage>
  );
}

function StagesPanel({ wo }: { wo: WorkOrder }) {
  const db = useDb();
  const staff = useActingStaff();
  const timeline = workTimeline(db, wo);
  const progress = Math.round(workProgress(db, wo) * 100);
  const [target, setTarget] = useState(wo.stage);
  const [synced, setSynced] = useState(wo.stage);
  if (synced !== wo.stage) {
    setSynced(wo.stage);
    setTarget(wo.stage);
  }
  const [note, setNote] = useState("");
  return (
    <Panel title="Flujo de etapas" description={`Flujo de ${WORK_KIND_LABELS[wo.kind].toLowerCase()} (configurable en Configuración). El cliente ve la descripción de cada etapa.`}>
      <div className="mb-4 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-linen" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de la orden">
          <div className="h-full rounded-full bg-olive-deep transition-[width]" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-sm tabular-nums">{progress} %</span>
      </div>
      <ol className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {timeline.map((s, i) => (
          <li key={s.id} className="flex items-start gap-2.5 py-1">
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] tabular-nums",
                s.state === "done" ? "border-olive-deep bg-olive-deep text-white" : s.state === "current" ? "border-terracotta-deep bg-terracotta-soft text-terracotta-deep" : "border-line-strong text-ink-faint",
              )}
            >
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-[13px]", s.state === "pending" ? "text-ink-soft" : "font-medium", s.state === "current" && "text-terracotta-deep")}>
                {s.label}
                {s.state === "current" && <span className="sr-only"> (etapa actual)</span>}
              </span>
              {s.at && s.state !== "pending" && <span className="block text-[11.5px] text-ink-faint">{formatDateTime(s.at)}</span>}
            </span>
          </li>
        ))}
      </ol>
      <form
        className="mt-4 grid gap-2 border-t border-line pt-4 sm:grid-cols-[14rem_minmax(0,1fr)_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (target === wo.stage) return;
          const r = moveToStage(wo.id, target, note.trim() || undefined, staff.name);
          setNote("");
          toast({ title: `Etapa: «${r.stageLabel}»`, description: [r.orderMessage, r.reservationConsumed ? "Se descontó la tela reservada del inventario." : undefined].filter(Boolean).join(" ") || undefined });
        }}
      >
        <div>
          <Label htmlFor="wo-stage">Mover a etapa</Label>
          <Select id="wo-stage" value={target} onChange={(e) => setTarget(e.target.value)}>
            {timeline.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
                {s.id === wo.stage ? " (actual)" : ""}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="wo-stage-note" optional>
            Nota del cambio
          </Label>
          <Input id="wo-stage-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: Cliente confirmó retiro" />
        </div>
        <Button type="submit" variant="secondary" disabled={target === wo.stage}>
          Mover
        </Button>
      </form>
    </Panel>
  );
}

function ProgressPanel({ wo }: { wo: WorkOrder }) {
  const db = useDb();
  const stages = stagesFor(db, wo.kind);
  const [caption, setCaption] = useState("");
  const [stage, setStage] = useState(wo.stage);
  const [photos, setPhotos] = useState<PhotoRef[]>([]);
  const [error, setError] = useState<string>();
  const entries = [...wo.progress].sort((a, b) => b.at.localeCompare(a.at));
  const fabricHex = wo.fabricVariantId ? db.fabrics.find((f) => f.id === wo.fabricId)?.variants.find((v) => v.id === wo.fabricVariantId)?.hex : undefined;
  return (
    <Panel title="Notas de avance" description="Visibles para el cliente en el seguimiento de su trabajo.">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (caption.trim().length < 4) return setError("Describe el avance (al menos 4 caracteres).");
          addProgress(wo.id, { caption: caption.trim(), stage, media: photos[0]?.mediaId, hex: fabricHex });
          setCaption("");
          setPhotos([]);
          setError(undefined);
          toast({ title: "Avance registrado" });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <Field label="Descripción del avance" error={error}>
            {(p) => <Textarea {...p} rows={2} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Ej.: Estructura reforzada y espumas nuevas instaladas." />}
          </Field>
          <Field label="Etapa">
            {(p) => (
              <Select {...p} value={stage} onChange={(e) => setStage(e.target.value)}>
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <PhotoUploader value={photos} onChange={setPhotos} slots={[{ id: "avance", label: "Foto del avance" }]} maxExtra={0} label="Foto (opcional)" />
        <Button type="submit" size="sm" variant="secondary">
          <Plus aria-hidden /> Registrar avance
        </Button>
      </form>
      {entries.length > 0 ? (
        <ul className="mt-5 space-y-4 border-t border-line pt-4">
          {entries.map((p) => (
            <li key={p.id} className="flex gap-3">
              {p.media ? (
                <MediaImage mediaRef={p.media} alt={p.caption} className="size-16 shrink-0 rounded-sm" />
              ) : (
                <span className="size-16 shrink-0 rounded-sm border border-line" style={{ background: p.hex ?? "var(--brand-linen)" }} aria-hidden />
              )}
              <div className="min-w-0">
                <p className="text-sm">{p.caption}</p>
                <p className="text-[12px] text-ink-soft">
                  {stages.find((s) => s.id === p.stage)?.label ?? p.stage} · {formatDateTime(p.at)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[13px] text-ink-soft">Aún no hay avances registrados.</p>
      )}
    </Panel>
  );
}

function TasksPanel({ wo, today }: { wo: WorkOrder; today: string | null }) {
  const db = useDb();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<ProductionTask["kind"]>(wo.kind === "tapiceria" ? "tapizado" : wo.kind === "instalacion" ? "instalacion" : "confeccion");
  const [date, setDate] = useState("");
  const [hours, setHours] = useState(2);
  const [assignee, setAssignee] = useState<string | undefined>(wo.assigneeId);
  const [error, setError] = useState<string>();
  const tasks = [...wo.tasks].sort((a, b) => a.date.localeCompare(b.date));
  const done = tasks.filter((t) => t.done).length;
  return (
    <Panel title="Tareas" description={tasks.length ? `${done} de ${tasks.length} completadas` : "Planifica corte, confección, tapizado, retiro o entrega."}>
      {tasks.length > 0 && (
        <ul className="mb-4 divide-y divide-line">
          {tasks.map((t) => {
            const overdue = !t.done && !!today && t.date < today;
            return (
              <li key={t.id} className="flex items-start gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <Checkbox
                    checked={t.done}
                    onCheckedChange={() => toggleTask(wo.id, t.id)}
                    label={<span className={cn(t.done && "text-ink-soft line-through")}>{t.title}</span>}
                    description={
                      <span className={cn(overdue && "text-danger")}>
                        {TASK_KIND_LABELS[t.kind]} · {formatDay(t.date)} · {t.hours} h · {staffName(db, t.assigneeId)}
                        {overdue && " · vencida"}
                      </span>
                    }
                  />
                </div>
                <IconButton label={`Eliminar tarea ${t.title}`} size="sm" onClick={() => removeTask(wo.id, t.id)}>
                  <Trash2 />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
      <form
        className="grid gap-3 sm:grid-cols-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim().length < 3) return setError("Escribe la tarea.");
          if (!date) return setError("Elige la fecha.");
          addTask(wo.id, { title: title.trim(), kind, date, hours, assigneeId: assignee });
          setTitle("");
          setError(undefined);
          toast({ title: "Tarea agregada", description: "Aparece en el calendario de producción." });
        }}
      >
        <Field label="Nueva tarea" error={error} className="sm:col-span-3">
          {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej.: Cortar paños" />}
        </Field>
        <Field label="Tipo" className="sm:col-span-3">
          {(p) => (
            <Select {...p} value={kind} onChange={(e) => setKind(e.target.value as ProductionTask["kind"])}>
              {Object.entries(TASK_KIND_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Fecha" className="sm:col-span-2">
          {(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <Field label="Horas" className="sm:col-span-1">
          {(p) => <NumInput {...p} value={hours} min={0} max={80} onChange={setHours} />}
        </Field>
        <div className="sm:col-span-3">
          <Label htmlFor={`task-as-${wo.id}`}>Responsable</Label>
          <StaffSelect id={`task-as-${wo.id}`} value={assignee} onChange={setAssignee} roles={["produccion", "logistica"]} />
        </div>
        <div className="sm:col-span-6">
          <Button type="submit" size="sm" variant="secondary">
            <Plus aria-hidden /> Agregar tarea
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function QualityPanel({ wo }: { wo: WorkOrder }) {
  const [label, setLabel] = useState("");
  const done = wo.quality.filter((q) => q.done).length;
  return (
    <Panel title="Control de calidad" description={`${done} de ${wo.quality.length} verificaciones`}>
      <ul className="space-y-2">
        {wo.quality.map((q) => (
          <li key={q.id}>
            <Checkbox checked={q.done} onCheckedChange={() => toggleQuality(wo.id, q.id)} label={q.label} />
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim()) return;
          updateWorkOrder(wo.id, { quality: [...wo.quality, { id: uid("qc"), label: label.trim(), done: false }] });
          setLabel("");
        }}
      >
        <Input aria-label="Nueva verificación de calidad" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Agregar verificación (ej.: Simetría del capitoné)" className="h-9" />
        <Button type="submit" size="sm" variant="secondary" disabled={!label.trim()}>
          Agregar
        </Button>
      </form>
      {wo.quality.length > 0 && done === wo.quality.length && <p className="mt-3 text-[13px] text-success">Control de calidad completo.</p>}
    </Panel>
  );
}

function LogisticsPanel({ wo, today }: { wo: WorkOrder; today: string | null }) {
  const db = useDb();
  const [dialog, setDialog] = useState<"retiro" | "entrega" | null>(null);
  const quote = wo.quoteId ? db.quotes.find((q) => q.id === wo.quoteId) : undefined;
  const prefs = quote?.request.logistics ?? [];
  const appointments = db.appointments.filter((a) => a.workOrderId === wo.id || (!!wo.quoteId && a.quoteId === wo.quoteId)).sort((a, b) => a.date.localeCompare(b.date));
  const pickup = appointments.find((a) => a.kind === "retiro" && a.status !== "cancelada");
  const delivery = appointments.find((a) => a.kind === "entrega" && a.status !== "cancelada");
  const customer = db.customers.find((c) => c.id === wo.customerId);
  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-2">
          <Truck className="size-4" aria-hidden /> Logística de retiro y devolución
        </span>
      }
      description="Coordinación del mueble entre el domicilio del cliente y el taller."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[12px] text-ink-soft">Preferencia del cliente</p>
          {prefs.length ? (
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {prefs.map((p) => (
                <li key={p}>
                  <Badge tone="olive">{LOGISTICS_OPTIONS.find((o) => o.value === p)?.label ?? p}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm">Sin preferencia registrada</p>
          )}
        </div>
        <div>
          <p className="text-[12px] text-ink-soft">Dirección</p>
          <p className="mt-1 text-sm">{quote ? [quote.request.contact.address, quote.request.contact.comuna].filter(Boolean).join(", ") || "—" : "—"}</p>
        </div>
      </div>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {appointments.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span>
              <span className="font-medium">{APPOINTMENT_KIND[a.kind].label}</span> · {formatDay(a.date)}, {a.slot} · {staffName(db, a.assigneeId)}
            </span>
            <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
          </li>
        ))}
        {!appointments.length && <li className="py-3 text-[13px] text-ink-soft">Sin citas de retiro o entrega vinculadas.</li>}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {!pickup && (
          <Button size="sm" variant="secondary" onClick={() => setDialog("retiro")}>
            <CalendarPlus aria-hidden /> Programar retiro
          </Button>
        )}
        {!delivery && (
          <Button size="sm" variant="secondary" onClick={() => setDialog("entrega")}>
            <CalendarPlus aria-hidden /> Programar devolución
          </Button>
        )}
        <Button asChild size="sm" variant="ghost">
          <Link href="/admin/agenda">Ver agenda</Link>
        </Button>
      </div>
      <AppointmentDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        lockCustomer
        today={today}
        initial={{
          kind: dialog ?? "retiro",
          customerId: wo.customerId,
          title: `${dialog === "entrega" ? "Devolución" : "Retiro"} ${wo.subject.toLowerCase()} · ${wo.number}`,
          workOrderId: wo.id,
          quoteId: wo.quoteId,
          orderId: wo.orderId,
          assigneeId: db.staff.find((s) => s.role === "logistica")?.id,
          address: quote?.request.contact.address,
          comuna: quote?.request.contact.comuna ?? customer?.addresses[0]?.comuna,
        }}
      />
    </Panel>
  );
}

function HistoryPanel({ wo }: { wo: WorkOrder }) {
  const db = useDb();
  const stages = stagesFor(db, wo.kind);
  const history = [...wo.stageHistory].reverse();
  return (
    <Panel title="Línea de tiempo">
      <ol className="relative space-y-3 border-l border-line pl-5">
        {history.map((h, i) => (
          <li key={`${h.stage}-${h.at}-${i}`} className="relative">
            <span aria-hidden className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-surface bg-olive-deep" />
            <p className="text-sm">
              <span className="font-medium">{stages.find((s) => s.id === h.stage)?.label ?? h.stage}</span>
              {h.note && <span className="text-ink-soft"> · {h.note}</span>}
            </p>
            <p className="text-[12px] text-ink-soft">
              {formatDateTime(h.at)}
              {h.by ? ` · ${h.by}` : ""}
            </p>
          </li>
        ))}
        <li className="relative">
          <span aria-hidden className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-surface bg-ink-faint" />
          <p className="text-sm">Orden creada</p>
          <p className="text-[12px] text-ink-soft">{formatDateTime(wo.createdAt)}</p>
        </li>
      </ol>
    </Panel>
  );
}

function AssignmentPanel({ wo }: { wo: WorkOrder }) {
  return (
    <Panel title="Asignación y plazos">
      <div className="space-y-4">
        <div>
          <Label htmlFor="wo-assignee">Responsable</Label>
          <StaffSelect
            id="wo-assignee"
            value={wo.assigneeId}
            roles={["produccion", "logistica"]}
            onChange={(v) => {
              updateWorkOrder(wo.id, { assigneeId: v });
              toast({ title: v ? "Responsable actualizado" : "Orden sin responsable" });
            }}
          />
        </div>
        <div>
          <Label htmlFor="wo-due">Fecha comprometida</Label>
          <Input
            id="wo-due"
            type="date"
            value={wo.dueDate}
            min={wo.startDate}
            onChange={(e) => {
              if (!e.target.value) return;
              updateWorkOrder(wo.id, { dueDate: e.target.value });
              toast({ title: "Fecha comprometida actualizada", description: formatDay(e.target.value) });
            }}
          />
          <p className="mt-1 text-[12px] text-ink-soft">Inicio: {formatDay(wo.startDate)}</p>
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium">Prioridad</p>
          <Segmented
            label="Prioridad"
            value={wo.priority}
            onChange={(p) => updateWorkOrder(wo.id, { priority: p as WorkOrder["priority"] })}
            options={[
              { value: "normal", label: "Normal" },
              { value: "alta", label: "Alta" },
            ]}
          />
        </div>
      </div>
    </Panel>
  );
}

function LinksPanel({ wo }: { wo: WorkOrder }) {
  const db = useDb();
  const order = wo.orderId ? db.orders.find((o) => o.id === wo.orderId) : undefined;
  const quote = wo.quoteId ? db.quotes.find((q) => q.id === wo.quoteId) : undefined;
  const link = "underline decoration-line-strong underline-offset-4 hover:decoration-ink";
  return (
    <Panel title="Pedido, cotización y cliente">
      <KeyValueList
        columns={1}
        items={[
          { label: "Cliente", value: <Link className={link} href={`/admin/clientes/${wo.customerId}`}>{customerName(db, wo)}</Link> },
          {
            label: "Pedido",
            value: order ? (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <Link className={link} href={`/admin/pedidos/${order.id}`}>
                  {order.number}
                </Link>
                <StatusBadge map={ORDER_STATUS} value={order.status} />
              </span>
            ) : (
              "Sin pedido vinculado"
            ),
          },
          { label: "Cotización", value: quote ? <Link className={link} href={`/admin/cotizaciones/${quote.id}`}>{quote.number}</Link> : "—" },
          { label: "Valor del trabajo", value: wo.total ? formatCLP(wo.total) : "—" },
          { label: "Saldo pendiente", value: wo.balanceDue ? formatCLP(wo.balanceDue) : order ? formatCLP(order.payment.balanceDue) : "—" },
        ]}
      />
    </Panel>
  );
}

function MaterialsPanel({ wo }: { wo: WorkOrder }) {
  const db = useDb();
  const staff = useActingStaff();
  const fabric = wo.fabricId ? db.fabrics.find((f) => f.id === wo.fabricId) : undefined;
  const variant = fabric?.variants.find((v) => v.id === wo.fabricVariantId);
  const reservations = db.reservations.filter((r) => r.workOrderId === wo.id);
  const stock = variant ? variantStock(db, variant.id) : undefined;
  const [meters, setMeters] = useState(wo.fabricMeters ?? 0);
  return (
    <Panel title="Materiales y reservas" description="Telas en metros; se descuentan de los rollos al cortar o tapizar.">
      {fabric && variant ? (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-sm">
            <span className="size-5 shrink-0 rounded-full border border-ink/15" style={{ background: variant.hex }} aria-hidden />
            <span>
              {fabric.code} · {fabric.name} · {variant.name}
              {wo.fabricMeters ? <span className="block text-[12px] text-ink-soft">Consumo estimado: {formatMeters(wo.fabricMeters)}</span> : null}
            </span>
          </p>
          {stock && (
            <p className="text-[12px] text-ink-soft">
              Inventario del color: {formatMeters(stock.total)} en {stock.rolls} rollo(s) y {stock.remnants} retazo(s) · {formatMeters(stock.reserved)} reservados · <strong className="text-ink">{formatMeters(stock.available)} disponibles</strong>
            </p>
          )}
          {reservations.length ? (
            <ul className="space-y-2">
              {reservations.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 rounded-sm bg-linen/60 px-2.5 py-2 text-[13px]">
                  <span>
                    Reservados <strong>{formatMeters(r.meters)}</strong>
                    <span className="block text-[12px] text-ink-soft">{formatDate(r.createdAt)}</span>
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const res = releaseReservation(r.id, `Liberada desde ${wo.number}`, staff.name);
                      if (res.ok) toast({ title: "Reserva liberada", description: `${formatMeters(r.meters)} vuelven a estar disponibles.` });
                      else toast.error("No se pudo liberar", res.error);
                    }}
                  >
                    Liberar
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const res = reserveFabric({ fabricId: fabric.id, variantId: variant.id, meters, workOrderId: wo.id }, staff.name);
                if (res.ok) toast({ title: "Tela reservada", description: `${formatMeters(meters)} para ${wo.number}.` });
                else toast.error("No se pudo reservar", res.error);
              }}
            >
              <Notice tone="info">Sin reserva activa (puede haberse consumido al pasar a corte/tapicería).</Notice>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Label htmlFor="wo-reserve">Metros a reservar</Label>
                  <NumInput id="wo-reserve" value={meters} min={0} suffix="m" onChange={setMeters} />
                </div>
                <Button type="submit" size="sm" variant="secondary" className="h-10" disabled={!(meters > 0)}>
                  Reservar
                </Button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <p className="text-[13px] text-ink-soft">Sin tela del catálogo asociada a esta orden.</p>
      )}
      {wo.materials.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[12px] text-ink-soft">Otros materiales</p>
          <ul className="mt-1 list-disc pl-4 text-[13px]">
            {wo.materials.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[12px]">
        <Link href="/admin/inventario?tab=reservas" className="text-olive-deep underline underline-offset-4">
          Ver todas las reservas
        </Link>
      </p>
    </Panel>
  );
}
