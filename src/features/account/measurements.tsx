"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Pencil, Plus, Ruler, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import type { FurnitureType, MeasurementData, MeasurementKind, MeasurementProfile } from "@/domain";
import { Button, buttonClass } from "@/components/ui/button";
import { ChoiceCards } from "@/components/ui/choice";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { formatDate, formatDims } from "@/lib/format";
import { MEASUREMENT_KIND_LABELS, measurementConfiguratorHref } from "@/services/account";
import { deleteMeasurement, measurementsOf, saveMeasurement } from "@/services/customers";
import { MeasurementDiagram } from "./measurement-diagram";
import { AccountPageHeader } from "./ui";

export const FURNITURE_LABELS: Record<FurnitureType, string> = {
  "sofa-2": "Sofá 2 cuerpos",
  "sofa-3": "Sofá 3 cuerpos",
  "sofa-4": "Sofá 4 cuerpos",
  "seccional-l": "Seccional en L",
  "sofa-u": "Sofá en U",
  "chaise-longue": "Chaise longue",
  sillon: "Sillón individual",
  sitial: "Sitial",
  silla: "Silla",
  "respaldo-cama": "Respaldo de cama",
  banqueta: "Banqueta",
  otro: "Otro mueble",
};

const BED_PRESETS = [
  { value: "plaza", label: "1 plaza (90 × 190)", w: 90, l: 190 },
  { value: "plaza-y-media", label: "1½ plaza (105 × 200)", w: 105, l: 200 },
  { value: "dos-plazas", label: "2 plazas (150 × 200)", w: 150, l: 200 },
  { value: "queen", label: "Queen (160 × 200)", w: 160, l: 200 },
  { value: "king", label: "King (180 × 200)", w: 180, l: 200 },
  { value: "super-king", label: "Super King (200 × 200)", w: 200, l: 200 },
  { value: "personalizada", label: "Medida personalizada", w: 0, l: 0 },
];

const TABLE_SHAPES = { rectangular: "Rectangular", cuadrada: "Cuadrada", redonda: "Redonda", ovalada: "Ovalada" } as const;

const CONFIG_LABEL: Record<MeasurementKind, string> = { window: "cortinas", table: "manteles", bed: "sábanas", furniture: "fundas" };

/** Resumen de las medidas principales de un perfil. */
export function measurementSummary(d: MeasurementData): string {
  switch (d.kind) {
    case "window":
      return `Riel ${formatDims(d.railWidth)} · alto ${formatDims(d.railToFloor)} · ${d.panels} ${d.panels === 1 ? "paño" : "paños"} · a ${d.mount}`;
    case "table":
      return `${TABLE_SHAPES[d.shape]} · ${d.shape === "redonda" ? `Ø ${formatDims(d.diameter ?? d.length)}` : d.shape === "cuadrada" ? formatDims(d.length) : formatDims(d.length, d.width)} · alto ${formatDims(d.height)}${d.seats ? ` · ${d.seats} puestos` : ""}`;
    case "bed":
      return `Colchón ${formatDims(d.mattressWidth, d.mattressLength, d.mattressHeight)}`;
    case "furniture":
      return `${FURNITURE_LABELS[d.furnitureType]} · ${formatDims(d.totalWidth, d.totalHeight, d.depth)}`;
  }
}

// ——— Formulario

const num = z.preprocess((v) => (v === "" || v == null || Number.isNaN(v) ? undefined : Number(v)), z.number().positive("Debe ser mayor que 0.").max(2000, "Revisa la medida (máximo 2.000 cm).").optional());

const schema = z
  .object({
    kind: z.enum(["window", "table", "bed", "furniture"]),
    name: z.string().trim().min(2, "Ponle un nombre, por ejemplo «Ventana living».").max(60),
    room: z.string().trim().min(2, "Indica el ambiente.").max(40),
    windowWidth: num,
    railWidth: num,
    railToFloor: num,
    railToSill: num,
    panels: z.enum(["1", "2"]),
    mount: z.enum(["muro", "cielo"]),
    shape: z.enum(["rectangular", "cuadrada", "redonda", "ovalada"]),
    length: num,
    width: num,
    diameter: num,
    height: num,
    seats: num,
    preset: z.string(),
    mattressWidth: num,
    mattressLength: num,
    mattressHeight: num,
    furnitureType: z.string(),
    totalWidth: num,
    totalHeight: num,
    depth: num,
    seatWidth: num,
    seatDepth: num,
    backHeight: num,
    armHeight: num,
    cushions: num,
  })
  .superRefine((v, ctx) => {
    const need = (keys: Array<keyof typeof v>) => {
      for (const k of keys) if (v[k] == null) ctx.addIssue({ code: "custom", path: [k], message: "Ingresa esta medida en centímetros." });
    };
    if (v.kind === "window") {
      need(["windowWidth", "railWidth", "railToFloor"]);
      if (v.railWidth != null && v.windowWidth != null && v.railWidth < v.windowWidth) ctx.addIssue({ code: "custom", path: ["railWidth"], message: "El riel suele ser más ancho que la ventana (sobrepaso a cada lado)." });
    }
    if (v.kind === "table") {
      need(["height"]);
      if (v.shape === "redonda") need(["diameter"]);
      else if (v.shape === "cuadrada") need(["length"]);
      else need(["length", "width"]);
    }
    if (v.kind === "bed") need(["mattressWidth", "mattressLength", "mattressHeight"]);
    if (v.kind === "furniture") need(["totalWidth", "totalHeight", "depth"]);
  });

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

function toData(v: FormOut): MeasurementData {
  switch (v.kind) {
    case "window":
      return { kind: "window", windowWidth: v.windowWidth!, railWidth: v.railWidth!, railToFloor: v.railToFloor!, ...(v.railToSill ? { railToSill: v.railToSill } : {}), panels: Number(v.panels), mount: v.mount };
    case "table":
      return { kind: "table", shape: v.shape, ...(v.shape === "redonda" ? { diameter: v.diameter } : { length: v.length, ...(v.shape !== "cuadrada" ? { width: v.width } : {}) }), height: v.height!, ...(v.seats ? { seats: Math.round(v.seats) } : {}) };
    case "bed":
      return { kind: "bed", preset: v.preset, mattressWidth: v.mattressWidth!, mattressLength: v.mattressLength!, mattressHeight: v.mattressHeight! };
    case "furniture":
      return {
        kind: "furniture",
        furnitureType: v.furnitureType as FurnitureType,
        totalWidth: v.totalWidth!,
        totalHeight: v.totalHeight!,
        depth: v.depth!,
        ...(v.seatWidth ? { seatWidth: v.seatWidth } : {}),
        ...(v.seatDepth ? { seatDepth: v.seatDepth } : {}),
        ...(v.backHeight ? { backHeight: v.backHeight } : {}),
        ...(v.armHeight ? { armHeight: v.armHeight } : {}),
        ...(v.cushions ? { cushions: Math.round(v.cushions) } : {}),
      };
  }
}

function defaults(p?: MeasurementProfile): FormIn {
  const d = p?.data;
  const base: FormIn = {
    kind: d?.kind ?? "window",
    name: p?.name ?? "",
    room: p?.room ?? "",
    windowWidth: "",
    railWidth: "",
    railToFloor: "",
    railToSill: "",
    panels: "2",
    mount: "muro",
    shape: "rectangular",
    length: "",
    width: "",
    diameter: "",
    height: "",
    seats: "",
    preset: "dos-plazas",
    mattressWidth: "",
    mattressLength: "",
    mattressHeight: "",
    furnitureType: "sofa-3",
    totalWidth: "",
    totalHeight: "",
    depth: "",
    seatWidth: "",
    seatDepth: "",
    backHeight: "",
    armHeight: "",
    cushions: "",
  };
  if (!d) return base;
  if (d.kind === "window") return { ...base, windowWidth: d.windowWidth, railWidth: d.railWidth, railToFloor: d.railToFloor, railToSill: d.railToSill ?? "", panels: d.panels === 1 ? "1" : "2", mount: d.mount };
  if (d.kind === "table") return { ...base, shape: d.shape, length: d.length ?? "", width: d.width ?? "", diameter: d.diameter ?? "", height: d.height, seats: d.seats ?? "" };
  if (d.kind === "bed") return { ...base, preset: d.preset || "personalizada", mattressWidth: d.mattressWidth, mattressLength: d.mattressLength, mattressHeight: d.mattressHeight };
  return { ...base, furnitureType: d.furnitureType, totalWidth: d.totalWidth, totalHeight: d.totalHeight, depth: d.depth, seatWidth: d.seatWidth ?? "", seatDepth: d.seatDepth ?? "", backHeight: d.backHeight ?? "", armHeight: d.armHeight ?? "", cushions: d.cushions ?? "" };
}

export function MeasurementForm({ customerId, profile, onDone, formId }: { customerId: string; profile?: MeasurementProfile; onDone: (p: MeasurementProfile) => void; formId: string }) {
  const { register, handleSubmit, control, setValue, formState } = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(schema), defaultValues: defaults(profile) });
  const kind = useWatch({ control, name: "kind" });
  const shape = useWatch({ control, name: "shape" });
  const e = formState.errors;
  const cm = (name: keyof FormIn, label: string, opts: { optional?: boolean; help?: string; unit?: string } = {}) => (
    <Field label={label} optional={opts.optional} help={opts.help} error={e[name]?.message as string | undefined}>
      {(a) => <Input {...a} type="number" inputMode="decimal" step="0.5" min={0} suffix={opts.unit ?? "cm"} {...register(name)} />}
    </Field>
  );
  return (
    <form
      id={formId}
      noValidate
      onSubmit={handleSubmit((v) => {
        const saved = saveMeasurement({ id: profile?.id, customerId, name: v.name, room: v.room, data: toData(v) });
        toast({ title: profile ? "Medidas actualizadas" : "Medidas guardadas", description: saved.name });
        onDone(saved);
      })}
      className="space-y-5"
    >
      {!profile && (
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">¿Qué quieres medir?</p>
          <ChoiceCards
            label="Tipo de medida"
            value={kind}
            onChange={(v) => setValue("kind", v as MeasurementKind, { shouldValidate: false })}
            columns={4}
            size="sm"
            options={(Object.keys(MEASUREMENT_KIND_LABELS) as MeasurementKind[]).map((k) => ({ value: k, label: MEASUREMENT_KIND_LABELS[k], description: `Para ${CONFIG_LABEL[k]}` }))}
          />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" error={e.name?.message}>
          {(a) => <Input {...a} placeholder="Ej.: Ventana dormitorio" {...register("name")} />}
        </Field>
        <Field label="Ambiente" error={e.room?.message}>
          {(a) => <Input {...a} placeholder="Ej.: Living" list="ambientes-sugeridos" {...register("room")} />}
        </Field>
        <datalist id="ambientes-sugeridos">
          {["Living", "Comedor", "Dormitorio", "Dormitorio niños", "Terraza", "Oficina"].map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
      </div>
      {kind === "window" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {cm("windowWidth", "Ancho de la ventana")}
          {cm("railWidth", "Ancho del riel o barra", { help: "Idealmente 15 a 20 cm más por lado que la ventana." })}
          {cm("railToFloor", "Altura del riel al piso")}
          {cm("railToSill", "Altura del riel al alféizar", { optional: true })}
          <Field label="Paños">
            {(a) => (
              <Select {...a} {...register("panels")}>
                <option value="1">1 paño</option>
                <option value="2">2 paños</option>
              </Select>
            )}
          </Field>
          <Field label="Instalación">
            {(a) => (
              <Select {...a} {...register("mount")}>
                <option value="muro">A muro</option>
                <option value="cielo">A cielo</option>
              </Select>
            )}
          </Field>
        </div>
      )}
      {kind === "table" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Forma de la mesa" className="sm:col-span-2">
            {(a) => (
              <Select {...a} {...register("shape")}>
                {Object.entries(TABLE_SHAPES).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {shape === "redonda" ? cm("diameter", "Diámetro") : cm("length", shape === "cuadrada" ? "Lado" : "Largo")}
          {(shape === "rectangular" || shape === "ovalada") && cm("width", "Ancho")}
          {cm("height", "Alto de la mesa", { help: "Del piso a la cubierta." })}
          {cm("seats", "Puestos", { optional: true, unit: "un." })}
        </div>
      )}
      {kind === "bed" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tamaño" className="sm:col-span-2">
            {(a) => (
              <Select
                {...a}
                {...register("preset", {
                  onChange: (ev: { target: { value: string } }) => {
                    const p = BED_PRESETS.find((x) => x.value === ev.target.value);
                    if (p && p.w) {
                      setValue("mattressWidth", p.w);
                      setValue("mattressLength", p.l);
                    }
                  },
                })}
              >
                {BED_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {cm("mattressWidth", "Ancho del colchón")}
          {cm("mattressLength", "Largo del colchón")}
          {cm("mattressHeight", "Alto del colchón", { help: "Incluye el plumón o topper si lo usas." })}
        </div>
      )}
      {kind === "furniture" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de mueble" className="sm:col-span-2">
            {(a) => (
              <Select {...a} {...register("furnitureType")}>
                {Object.entries(FURNITURE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {cm("totalWidth", "Ancho total")}
          {cm("totalHeight", "Alto total")}
          {cm("depth", "Fondo")}
          {cm("seatWidth", "Ancho del asiento", { optional: true })}
          {cm("seatDepth", "Fondo del asiento", { optional: true })}
          {cm("backHeight", "Alto del respaldo", { optional: true })}
          {cm("armHeight", "Alto del brazo", { optional: true })}
          {cm("cushions", "Cojines de asiento", { optional: true, unit: "un." })}
        </div>
      )}
    </form>
  );
}

// ——— Página

export function MeasurementsPage() {
  const customer = useCurrentCustomer();
  const profiles = useQuery((db) => measurementsOf(db, customer?.id), [customer?.id]);
  const [editing, setEditing] = useState<MeasurementProfile | "new" | null>(null);
  const [removing, setRemoving] = useState<MeasurementProfile | null>(null);
  if (!customer) return null;
  const formId = "measurement-form";
  return (
    <div>
      <AccountPageHeader
        title="Medidas guardadas"
        description="Guarda las medidas de tus ventanas, mesas, camas y muebles para usarlas directamente en los configuradores."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus aria-hidden /> Nueva medida
          </Button>
        }
      />
      {profiles.length === 0 ? (
        <EmptyState
          icon={<Ruler />}
          title="Aún no guardas medidas"
          description="Mide una vez y reutiliza las medidas al configurar cortinas, manteles, sábanas o fundas."
          action={
            <>
              <Button onClick={() => setEditing("new")}>Agregar medidas</Button>
              <Link href="/guias" className={buttonClass("secondary")}>
                Guías para medir
              </Link>
            </>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => (
            <li key={p.id} className="flex flex-col rounded-md border border-line bg-surface">
              <div className="flex gap-4 p-4">
                <MeasurementDiagram data={p.data} className="h-24 w-32 shrink-0 rounded-sm bg-linen/60 p-1" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] tracking-wide text-ink-soft uppercase">
                    {MEASUREMENT_KIND_LABELS[p.kind]} · {p.room}
                  </p>
                  <p className="mt-0.5 font-medium text-ink">{p.name}</p>
                  <p className="mt-1 text-[13px] leading-snug text-ink-soft">{measurementSummary(p.data)}</p>
                  <p className="mt-1 text-[12px] text-ink-faint">Actualizada el {formatDate(p.updatedAt)}</p>
                </div>
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line px-4 py-2.5">
                <Link href={measurementConfiguratorHref(p)} className={buttonClass("primary", "sm")}>
                  Usar en configurador de {CONFIG_LABEL[p.kind]}
                </Link>
                {p.kind === "furniture" && (
                  <Link href="/tapiceria/cotizar" className={buttonClass("ghost", "sm")}>
                    Cotizar tapicería
                  </Link>
                )}
                <span className="ml-auto flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label={`Editar ${p.name}`}>
                    <Pencil aria-hidden /> Editar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setRemoving(p)} aria-label={`Eliminar ${p.name}`} className="text-danger">
                    <Trash2 aria-hidden />
                  </Button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-[12.5px] text-ink-soft">
        ¿Dudas al medir? Revisa nuestras <Link href="/guias" className="underline underline-offset-4">guías para medir</Link>. Las medidas se guardan solo en este navegador.
      </p>
      <Dialog
        open={editing != null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Nueva medida" : "Editar medida"}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button type="submit" form={formId}>
              Guardar medidas
            </Button>
          </>
        }
      >
        {editing != null && <MeasurementForm key={editing === "new" ? "new" : editing.id} formId={formId} customerId={customer.id} profile={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />}
      </Dialog>
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="¿Eliminar estas medidas?"
        description={removing ? `${removing.name} (${removing.room}). Las configuraciones que ya las usaron no cambian.` : undefined}
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={() => {
          if (removing) {
            deleteMeasurement(removing.id);
            toast.info("Medidas eliminadas", removing.name);
          }
        }}
      />
    </div>
  );
}
