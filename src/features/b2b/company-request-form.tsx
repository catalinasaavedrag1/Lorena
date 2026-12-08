"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import type { CompanyIndustry, Customer, Db, Fabric, PhotoRef, Project, Quote } from "@/domain";
import { Button, IconButton, buttonClass } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/choice";
import { Notice, PageSkeleton } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { PhotoUploader } from "@/components/ui/photo-uploader";
import { toast } from "@/components/ui/toast";
import { REGIONS, comunasOf } from "@/data/geo";
import { INDUSTRY_LABELS } from "@/data/vocabulary";
import { useCurrentCustomer, useDb, useHydrated } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { formatRut } from "@/lib/rut";
import { normalize } from "@/lib/text";
import { PROJECT_NEEDS, PROJECT_TIMELINES, PROJECT_TYPES, type ProjectNeed, companyOfCustomer, submitCompanyRequest } from "@/services/b2b";
import { emailSchema, nameSchema, phoneSchema, requiredRutSchema } from "@/features/account/schemas";

const NEED_VALUES = PROJECT_NEEDS.map((n) => n.value) as [ProjectNeed, ...ProjectNeed[]];
const TYPE_VALUES = PROJECT_TYPES.map((t) => t.value) as [(typeof PROJECT_TYPES)[number]["value"], ...Array<(typeof PROJECT_TYPES)[number]["value"]>];

const schema = z
  .object({
    companyName: z.string().trim().min(2, "Ingresa la razón social o nombre de la empresa.").max(100),
    rut: requiredRutSchema,
    industry: z.string().min(1, "Elige el rubro."),
    region: z.string().min(1, "Elige una región."),
    comuna: z.string().min(1, "Elige una comuna."),
    address: z.string().trim().max(120).optional(),
    contactName: nameSchema,
    role: z.string().trim().max(60).optional(),
    email: emailSchema,
    phone: phoneSchema,
    projectType: z.enum(TYPE_VALUES, { error: "Elige el tipo de proyecto." }),
    projectName: z.string().trim().min(3, "Ponle un nombre al proyecto.").max(80),
    timeline: z.string().min(1, "Indica el plazo."),
    startDate: z.string().optional(),
    budget: z.string().trim().max(60).optional(),
    rooms: z
      .array(
        z.object({
          space: z.string().trim().min(2, "Indica el espacio."),
          need: z.enum(NEED_VALUES),
          quantity: z.number({ error: "Indica la cantidad." }).int("Usa números enteros.").min(1, "Mínimo 1.").max(9999, "Máximo 9.999."),
          notes: z.string().trim().max(200).optional(),
        }),
      )
      .min(1, "Agrega al menos un espacio."),
    comments: z.string().trim().max(1000).optional(),
    accept: z.boolean().refine((v) => v, "Confirma que entiendes que es una solicitud demostrativa."),
  })
  .refine((v) => comunasOf(v.region).includes(v.comuna), { path: ["comuna"], message: "La comuna no corresponde a la región." });

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

/** Telas con atributos útiles para proyectos (antimanchas, alto tránsito, blackout, exterior). */
function technicalFabrics(db: Db): Array<{ fabric: Fabric; tags: string[] }> {
  return db.fabrics
    .filter((f) => f.active)
    .map((f) => ({
      fabric: f,
      tags: [f.stainResistant && "Antimanchas", f.abrasionCycles >= 30000 && `${Math.round(f.abrasionCycles / 1000)} mil ciclos Martindale`, f.transparency === "blackout" && "Blackout", f.usage !== "interior" && "Exterior"].filter((t): t is string => !!t),
    }))
    .filter((x) => x.tags.length > 0)
    .sort((a, b) => b.tags.length - a.tags.length || a.fabric.name.localeCompare(b.fabric.name))
    .slice(0, 12);
}

function guessNeed(text: string): ProjectNeed {
  const t = normalize(text);
  if (/cortina|visillo|blackout/.test(t)) return "cortinas";
  if (/mantel|servillet/.test(t)) return "manteles";
  if (/sabana|set hotelero|plumon|ropa de cama|cama/.test(t)) return "sabanas";
  if (/retapiz|tapiz|sitial|silla/.test(t)) return "tapiceria";
  if (/funda/.test(t)) return "fundas";
  if (/cojin/.test(t)) return "cojines";
  return "otro";
}

function defaults(db: Db, customer: Customer | undefined, project: Project | undefined): FormIn {
  const company = companyOfCustomer(db, customer);
  const address = customer?.addresses.find((a) => a.isDefault) ?? customer?.addresses[0];
  const region = address?.region ?? "Región Metropolitana";
  const rooms =
    project && project.rooms.length
      ? project.rooms.map((r) => {
          const labels = r.items.map((i) => db.products.find((p) => p.id === i.refId)?.name ?? "").join(" ");
          return { space: r.name, need: guessNeed(labels), quantity: Math.max(1, ...r.items.map((i) => i.quantity)), notes: "" };
        })
      : [{ space: "", need: "cortinas" as ProjectNeed, quantity: 1, notes: "" }];
  return {
    companyName: company?.name ?? "",
    rut: company?.rut ?? "",
    industry: company?.industry ?? "",
    region,
    comuna: company && comunasOf(region).includes(company.comuna) ? company.comuna : (address?.comuna ?? ""),
    address: "",
    contactName: customer?.name ?? "",
    role: "",
    email: customer?.email ?? "",
    phone: customer?.phone ?? "",
    projectType: (PROJECT_TYPES.find((t) => t.industry === company?.industry)?.value ?? "hotel") as FormIn["projectType"],
    projectName: project?.name ?? "",
    timeline: "1-2",
    startDate: "",
    budget: "",
    rooms,
    comments: "",
    accept: false,
  };
}

/** Formulario de cotización para empresas (proyectos por espacios y cantidades). */
export function CompanyRequestForm() {
  const hydrated = useHydrated();
  const customer = useCurrentCustomer();
  const params = useSearchParams();
  const projectParam = params.get("proyecto") ?? undefined;
  const [sent, setSent] = useState<{ quote: Quote; createdCompany: boolean; needsVerification: boolean; companyName: string } | null>(null);
  if (!hydrated) return <PageSkeleton rows={4} />;
  if (sent) return <Success {...sent} onReset={() => setSent(null)} />;
  return <RequestForm key={`${customer?.id ?? "guest"}:${projectParam ?? ""}`} customer={customer} projectId={projectParam} onSent={setSent} />;
}

function RequestForm({ customer, projectId, onSent }: { customer?: Customer; projectId?: string; onSent: (v: { quote: Quote; createdCompany: boolean; needsVerification: boolean; companyName: string }) => void }) {
  const db = useDb();
  const project = projectId ? db.projects.find((p) => p.id === projectId && !!customer?.companyId && p.companyId === customer.companyId) : undefined;
  const [initial] = useState(() => defaults(db, customer, project));
  const [fabricOptions] = useState(() => technicalFabrics(db));
  const [fabricIds, setFabricIds] = useState<string[]>([]);
  const [photos, setPhotos] = useState<PhotoRef[]>([]);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(schema), defaultValues: initial });
  const { fields, append, remove } = useFieldArray({ control, name: "rooms" });
  const region = useWatch({ control, name: "region" });
  const rooms = useWatch({ control, name: "rooms" });
  const totalUnits = (rooms ?? []).reduce((s, r) => s + (Number.isFinite(r?.quantity) ? Number(r.quantity) : 0), 0);

  const onSubmit = handleSubmit(async (v) => {
    try {
      const r = await submitCompanyRequest({
        company: { name: v.companyName, rut: v.rut, industry: v.industry as CompanyIndustry, region: v.region, comuna: v.comuna, address: v.address },
        contact: { name: v.contactName, role: v.role, email: v.email, phone: v.phone },
        project: { type: v.projectType, name: v.projectName, timeline: v.timeline, startDate: v.startDate || undefined, budget: v.budget },
        rooms: v.rooms,
        fabricIds,
        photos,
        comments: v.comments,
        projectId: project?.id,
      });
      toast({ title: `Solicitud ${r.quote.number} enviada`, description: "Te responderemos con un presupuesto (simulado)." });
      onSent({ quote: r.quote, createdCompany: r.createdCompany, needsVerification: r.needsVerification, companyName: v.companyName });
    } catch {
      toast.error("No pudimos enviar la solicitud", "Inténtalo nuevamente.");
    }
  });

  const rowErr = errors.rooms;
  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-12">
        {project && (
          <Notice tone="info" title={`Vinculada al proyecto «${project.name}»`}>
            Precargamos los espacios del proyecto. La cotización aparecerá dentro del proyecto en el portal.
          </Notice>
        )}

        <FormSection n={1} title="Empresa">
          <Field label="Razón social o nombre" error={errors.companyName?.message} className="sm:col-span-2">
            {(a) => <Input {...a} autoComplete="organization" {...register("companyName")} />}
          </Field>
          <Field label="RUT de la empresa" error={errors.rut?.message} help="Ej.: 76.123.456-7">
            {(a) => <Input {...a} inputMode="text" {...register("rut", { onBlur: (ev: { target: { value: string } }) => ev.target.value && setValue("rut", formatRut(ev.target.value)) })} />}
          </Field>
          <Field label="Rubro" error={errors.industry?.message}>
            {(a) => (
              <Select {...a} {...register("industry")}>
                <option value="">Elige el rubro</option>
                {Object.entries(INDUSTRY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Región" error={errors.region?.message}>
            {(a) => (
              <Select {...a} {...register("region", { onChange: () => setValue("comuna", "") })}>
                {REGIONS.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Comuna" error={errors.comuna?.message}>
            {(a) => (
              <Select {...a} {...register("comuna")}>
                <option value="">Elige una comuna</option>
                {comunasOf(region).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Dirección del proyecto" optional className="sm:col-span-2">
            {(a) => <Input {...a} autoComplete="street-address" {...register("address")} />}
          </Field>
        </FormSection>

        <FormSection n={2} title="Contacto">
          <Field label="Nombre" error={errors.contactName?.message}>
            {(a) => <Input {...a} autoComplete="name" {...register("contactName")} />}
          </Field>
          <Field label="Cargo" optional>
            {(a) => <Input {...a} autoComplete="organization-title" {...register("role")} placeholder="Ej.: Jefa de compras" />}
          </Field>
          <Field label="Correo" error={errors.email?.message}>
            {(a) => <Input {...a} type="email" autoComplete="email" {...register("email")} />}
          </Field>
          <Field label="Teléfono" error={errors.phone?.message}>
            {(a) => <Input {...a} type="tel" autoComplete="tel" placeholder="+56 9 1234 5678" {...register("phone")} />}
          </Field>
        </FormSection>

        <FormSection n={3} title="Proyecto">
          <Field label="Tipo de proyecto" error={errors.projectType?.message}>
            {(a) => (
              <Select {...a} {...register("projectType")}>
                {PROJECT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Nombre del proyecto" error={errors.projectName?.message}>
            {(a) => <Input {...a} {...register("projectName")} placeholder="Ej.: Renovación habitaciones 2.º piso" />}
          </Field>
          <Field label="Plazo" error={errors.timeline?.message}>
            {(a) => (
              <Select {...a} {...register("timeline")}>
                {PROJECT_TIMELINES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Fecha objetivo (apertura o hito)" optional>
            {(a) => <Input {...a} type="date" {...register("startDate")} />}
          </Field>
          <Field label="Presupuesto referencial" optional help="Opcional; nos ayuda a proponer alternativas." className="sm:col-span-2">
            {(a) => <Input {...a} {...register("budget")} placeholder={`Ej.: ${formatCLP(5000000)} a ${formatCLP(8000000)}`} />}
          </Field>
        </FormSection>

        <section aria-labelledby="sec-rooms">
          <SectionTitle id="sec-rooms" n={4} title="Espacios y cantidades" />
          <p className="mb-4 text-sm text-ink-soft">Agrega una fila por espacio y tipo de trabajo. Ej.: «Habitaciones dobles · Cortinas · 24».</p>
          <ol className="space-y-4">
            {fields.map((f, i) => {
              const e = rowErr?.[i];
              return (
                <li key={f.id} className="grid gap-3 border-b border-line pb-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_6rem_auto] sm:items-start">
                  <Field label={`Espacio ${i + 1}`} error={e?.space?.message}>
                    {(a) => <Input {...a} {...register(`rooms.${i}.space`)} placeholder="Ej.: Lobby" />}
                  </Field>
                  <Field label="Necesidad" error={e?.need?.message}>
                    {(a) => (
                      <Select {...a} {...register(`rooms.${i}.need`)}>
                        {PROJECT_NEEDS.map((n) => (
                          <option key={n.value} value={n.value}>
                            {n.label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label="Cantidad" error={e?.quantity?.message}>
                    {(a) => <Input {...a} type="number" min={1} inputMode="numeric" {...register(`rooms.${i}.quantity`, { valueAsNumber: true })} />}
                  </Field>
                  <div className="sm:pt-7">
                    <IconButton label={`Quitar espacio ${i + 1}`} tone="outline" disabled={fields.length === 1} onClick={() => remove(i)}>
                      <Trash2 />
                    </IconButton>
                  </div>
                  <Field label="Detalle" optional className="sm:col-span-4">
                    {(a) => <Input {...a} {...register(`rooms.${i}.notes`)} placeholder="Medidas aproximadas, terminaciones, colores…" />}
                  </Field>
                </li>
              );
            })}
          </ol>
          {typeof rowErr?.message === "string" && <p className="mt-2 text-[13px] text-terracotta-deep">{rowErr.message}</p>}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" size="sm" onClick={() => append({ space: "", need: "cortinas", quantity: 1, notes: "" })} disabled={fields.length >= 20}>
              <Plus aria-hidden /> Agregar espacio
            </Button>
            <p className="text-[13px] text-ink-soft tabular-nums" aria-live="polite">
              {fields.length} {fields.length === 1 ? "espacio" : "espacios"} · {totalUnits} {totalUnits === 1 ? "unidad" : "unidades"}
            </p>
          </div>
        </section>

        <section aria-labelledby="sec-fabrics">
          <SectionTitle id="sec-fabrics" n={5} title="Telas de interés" optional />
          <p className="mb-4 text-sm text-ink-soft">Telas del catálogo con atributos útiles para uso intensivo. Datos técnicos según ficha de cada tela.</p>
          <ul className="flex flex-wrap gap-2">
            {fabricOptions.map(({ fabric, tags }) => {
              const on = fabricIds.includes(fabric.id);
              return (
                <li key={fabric.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFabricIds((s) => (on ? s.filter((x) => x !== fabric.id) : [...s, fabric.id]))}
                    className={cn("flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-left transition-colors", on ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink")}
                  >
                    <span className="size-6 shrink-0 rounded-sm ring-1 ring-black/10" style={{ background: fabric.variants[0]?.hex }} aria-hidden />
                    <span>
                      <span className="block text-[13px] font-medium">{fabric.name}</span>
                      <span className={cn("block text-[11.5px]", on ? "text-white/80" : "text-ink-soft")}>{tags.join(" · ")}</span>
                    </span>
                    {on && <Check className="size-3.5" aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[13px] text-ink-soft">
            ¿Quieres verlas en persona?{" "}
            <Link href="/telas/muestras" className="text-olive-deep underline underline-offset-4">
              Pide muestras de tela
            </Link>
            .
          </p>
        </section>

        <section aria-labelledby="sec-photos">
          <SectionTitle id="sec-photos" n={6} title="Fotos o planos" optional />
          <p className="mb-4 text-sm text-ink-soft">Sube fotos de los espacios o planos como imagen (JPG o PNG). Se guardan solo en este navegador.</p>
          <div className="max-w-lg">
            <PhotoUploader value={photos} onChange={setPhotos} maxExtra={6} label="Fotos o planos" />
          </div>
        </section>

        <section aria-labelledby="sec-comments" className="space-y-5">
          <SectionTitle id="sec-comments" n={7} title="Comentarios y envío" />
          <Field label="Comentarios" optional>
            {(a) => <Textarea {...a} rows={4} {...register("comments")} placeholder="Horarios de instalación, etapas, requisitos del proyecto…" />}
          </Field>
          <Controller
            control={control}
            name="accept"
            render={({ field }) => (
              <div>
                <Checkbox checked={!!field.value} onCheckedChange={field.onChange} label="Entiendo que es una solicitud demostrativa: no se envían correos ni se contacta a nadie." />
                {errors.accept?.message && <p className="mt-1 text-[13px] text-terracotta-deep">{errors.accept.message}</p>}
              </div>
            )}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="lg" loading={isSubmitting}>
              Enviar solicitud
            </Button>
            <p className="text-[12.5px] text-ink-soft">{customer ? `Se asociará a tu cuenta (${customer.email}).` : "Crearemos una cuenta simulada con tu correo para que sigas la solicitud. No pedimos contraseñas."}</p>
          </div>
          {Object.keys(errors).length > 0 && (
            <p role="alert" className="text-[13px] text-terracotta-deep">
              Revisa los campos marcados.
            </p>
          )}
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-40 lg:self-start">
        <div className="rounded-md bg-linen p-5">
          <h2 className="font-serif text-lg text-ink">Qué pasa después</h2>
          <ol className="mt-3 space-y-3 text-sm text-ink-soft">
            {["Revisamos la solicitud y, si hace falta, coordinamos una visita técnica.", "Te enviamos un presupuesto con alternativas por espacio.", "Apruebas en línea y pagas el abono para iniciar.", "Sigues la producción e instalación desde el portal."].map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface text-[12px] font-medium text-ink tabular-nums">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
        <Notice tone="demo">Formulario demostrativo: la solicitud se guarda solo en este navegador y la respuesta es simulada.</Notice>
      </aside>
    </form>
  );
}

function SectionTitle({ id, n, title, optional }: { id: string; n: number; title: string; optional?: boolean }) {
  return (
    <h2 id={id} className="mb-4 flex items-baseline gap-3 border-b border-line pb-2 font-serif text-xl text-ink">
      <span className="text-sm text-ink-faint tabular-nums">{n}</span>
      {title}
      {optional && <span className="font-sans text-[12.5px] text-ink-faint">(opcional)</span>}
    </h2>
  );
}

function FormSection({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  const id = `sec-${n}`;
  return (
    <section aria-labelledby={id}>
      <SectionTitle id={id} n={n} title={title} />
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Success({ quote, createdCompany, needsVerification, companyName, onReset }: { quote: Quote; createdCompany: boolean; needsVerification: boolean; companyName: string; onReset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl py-6 text-center" role="status">
      <CheckCircle2 className="mx-auto size-10 text-olive" aria-hidden />
      <h2 className="text-title mt-4 font-serif">Solicitud {quote.number} enviada</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
        Recibimos los espacios y cantidades de tu proyecto. Te enviaremos un presupuesto con alternativas para revisar y aprobar en línea (simulado).
      </p>
      {createdCompany && (
        <Notice tone="info" className="mt-6 text-left" title="Cuenta empresa en revisión">
          Registramos a {companyName} como cuenta nueva en revisión. Mientras tanto puedes seguir la solicitud desde el portal.
        </Notice>
      )}
      {needsVerification && (
        <Notice tone="warning" className="mt-6 text-left" title="Requiere verificación">
          El RUT corresponde a una empresa ya registrada en la que no figuras. Guardamos la solicitud a tu nombre y el equipo verificará el vínculo.
        </Notice>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Link href={`/mi-cuenta/cotizaciones/${quote.id}`} className={buttonClass("primary")}>
          Ver solicitud
        </Link>
        {!needsVerification && (
          <Link href="/empresas/portal" className={buttonClass("secondary")}>
            Ir al portal empresas
          </Link>
        )}
        <Button variant="ghost" onClick={onReset}>
          Enviar otra solicitud
        </Button>
      </div>
    </div>
  );
}
