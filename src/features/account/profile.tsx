"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Customer } from "@/domain";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { Notice } from "@/components/ui/feedback";
import { Field, Input, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { STYLE_OPTIONS } from "@/data/vocabulary";
import { useCurrentCustomer, useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatRut } from "@/lib/rut";
import { customerByEmail, updateCustomer } from "@/services/customers";
import { getDb } from "@/store/db-store";
import { emailSchema, nameSchema, optionalRutSchema, phoneSchema } from "./schemas";
import { AccountPageHeader, Section } from "./ui";

const schema = z.object({ name: nameSchema, email: emailSchema, phone: phoneSchema, rut: optionalRutSchema, notes: z.string().max(400, "Máximo 400 caracteres.").optional() });

export function ProfilePage() {
  const customer = useCurrentCustomer();
  if (!customer) return null;
  return <ProfileForm key={customer.id} customer={customer} />;
}

function Chip({ on, onClick, children, hex }: { on: boolean; onClick: () => void; children: string; hex?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition-colors", on ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:border-ink")}>
      {hex && <span className="size-3 rounded-full border border-ink/15" style={{ background: hex }} aria-hidden />}
      {on && !hex && <Check className="size-3.5" aria-hidden />}
      {children}
    </button>
  );
}

function ProfileForm({ customer }: { customer: Customer }) {
  const colors = useQuery((db) => db.attributes.find((a) => a.id === "color")?.values ?? [], []);
  const [styles, setStyles] = useState<string[]>(customer.preferences.styles);
  const [favColors, setFavColors] = useState<string[]>(customer.preferences.colors);
  const [newsletter, setNewsletter] = useState(customer.preferences.newsletter);
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, formState, setError, setValue } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: customer.name, email: customer.email, phone: customer.phone, rut: customer.rut ?? "", notes: customer.preferences.notes },
  });
  const e = formState.errors;
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <div>
      <AccountPageHeader title="Mis datos" description="Tus datos de contacto y preferencias de estilo. Usamos tus preferencias para sugerirte productos y en el asesor demostrativo." />
      <form
        noValidate
        onSubmit={handleSubmit(async (v) => {
          const other = customerByEmail(getDb(), v.email);
          if (other && other.id !== customer.id) {
            setError("email", { message: "Ese correo ya pertenece a otra cuenta de la demostración." });
            return;
          }
          setBusy(true);
          await new Promise((r) => setTimeout(r, 250));
          updateCustomer(customer.id, {
            name: v.name,
            email: v.email.toLowerCase(),
            phone: v.phone,
            rut: v.rut ? formatRut(v.rut) : undefined,
            preferences: { styles, colors: favColors, notes: v.notes ?? "", newsletter },
          });
          setBusy(false);
          toast({ title: "Datos actualizados" });
        })}
      >
        <Section title="Datos de contacto" id="contacto">
          <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
            <Field label="Nombre y apellido" error={e.name?.message} className="sm:col-span-2">
              {(a) => <Input {...a} autoComplete="name" {...register("name")} />}
            </Field>
            <Field label="Correo electrónico" error={e.email?.message}>
              {(a) => <Input {...a} type="email" autoComplete="email" {...register("email")} />}
            </Field>
            <Field label="Teléfono" error={e.phone?.message}>
              {(a) => <Input {...a} type="tel" autoComplete="tel" {...register("phone")} />}
            </Field>
            <Field label="RUT" optional error={e.rut?.message} help="Para boletas o facturas.">
              {(a) => <Input {...a} {...register("rut", { onBlur: (ev: { target: { value: string } }) => ev.target.value && setValue("rut", formatRut(ev.target.value)) })} />}
            </Field>
          </div>
          {customer.kind === "empresa" && <p className="mt-3 text-[13px] text-ink-soft">Cuenta asociada a una empresa. Los datos de la empresa se gestionan en el portal empresas.</p>}
        </Section>

        <Section title="Preferencias de estilo" id="estilo">
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-ink">Estilos que te gustan</legend>
            <div className="flex flex-wrap gap-2">
              {STYLE_OPTIONS.map((s) => (
                <Chip key={s} on={styles.includes(s)} onClick={() => toggle(styles, setStyles, s)}>
                  {s}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className="mb-2 text-[13px] font-medium text-ink">Colores favoritos</legend>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <Chip key={c.id} hex={c.hex} on={favColors.includes(c.label)} onClick={() => toggle(favColors, setFavColors, c.label)}>
                  {c.label}
                </Chip>
              ))}
            </div>
          </fieldset>
          <Field label="Notas para el equipo" optional error={e.notes?.message} className="mt-5 max-w-2xl" help="Por ejemplo: tengo mascotas, prefiero fibras naturales.">
            {(a) => <Textarea {...a} rows={3} {...register("notes")} />}
          </Field>
        </Section>

        <Section title="Comunicaciones" id="comunicaciones">
          <div className="max-w-2xl">
            <Switch checked={newsletter} onCheckedChange={setNewsletter} label="Recibir novedades y lanzamientos" description="Simulado: no se envían correos reales desde esta demostración." />
          </div>
        </Section>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button type="submit" loading={busy}>
            Guardar cambios
          </Button>
        </div>
        <Notice tone="demo" className="mt-6 max-w-2xl" title="Datos solo en este navegador">
          No se solicitan ni almacenan contraseñas. Puedes borrar todo restableciendo la demostración.
        </Notice>
      </form>
    </div>
  );
}
