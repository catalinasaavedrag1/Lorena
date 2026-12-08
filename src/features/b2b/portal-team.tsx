"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Customer } from "@/domain";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Badge, Notice } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-store";
import { initials } from "@/lib/text";
import { addCompanyMember, companyMembers, removeCompanyMember } from "@/services/b2b";
import { emailSchema, nameSchema, phoneSchema } from "@/features/account/schemas";
import { AccountPageHeader, Section } from "@/features/account/ui";
import { ACCESS_NOTICE, useCompanyAccount } from "./portal-shell";

const memberSchema = z.object({ name: nameSchema, email: emailSchema, phone: phoneSchema });
type MemberInput = z.input<typeof memberSchema>;
type MemberOutput = z.output<typeof memberSchema>;

export function PortalTeam() {
  const { company, customer } = useCompanyAccount();
  const members = useQuery((db) => (company ? companyMembers(db, company) : []), [company]);
  const [removing, setRemoving] = useState<Customer | null>(null);
  if (!company || !customer) return null;
  return (
    <div>
      <AccountPageHeader title="Equipo" description="Personas de tu empresa que pueden ingresar al portal, revisar cotizaciones y seguir pedidos." />
      <Notice tone="demo" className="mb-8" title="Permisos demostrativos">
        Todas las personas del equipo ven las mismas cotizaciones y pedidos. {ACCESS_NOTICE}
      </Notice>

      <Section title={`Integrantes (${members.length})`}>
        <ul className="divide-y divide-line border-b border-line">
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-4 py-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-sm font-medium text-ink" aria-hidden>
                {initials(m.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                  {m.name}
                  {m.name === company.contactName && <Badge tone="olive">Contacto principal</Badge>}
                  {m.id === customer.id && <Badge>Tú</Badge>}
                </p>
                <p className="truncate text-[13px] text-ink-soft">
                  {m.email} · {m.phone}
                </p>
              </div>
              {m.id !== customer.id && members.length > 1 && (
                <Button variant="ghost" size="sm" onClick={() => setRemoving(m)} aria-label={`Quitar a ${m.name} del equipo`}>
                  <UserMinus aria-hidden /> Quitar
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Agregar integrante" className="mt-10">
        <AddMemberForm companyId={company.id} />
      </Section>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="¿Quitar del equipo?"
        description={removing ? `${removing.name} dejará de ver las cotizaciones y pedidos de ${company.name} en este navegador.` : undefined}
        confirmLabel="Quitar"
        tone="danger"
        onConfirm={() => {
          if (!removing) return;
          const r = removeCompanyMember(company.id, removing.id);
          if (r.ok) toast.info("Integrante quitado", removing.name);
          else toast.error("No se pudo quitar", r.error);
        }}
      />
    </div>
  );
}

function AddMemberForm({ companyId }: { companyId: string }) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<MemberInput, unknown, MemberOutput>({ resolver: zodResolver(memberSchema), defaultValues: { name: "", email: "", phone: "" } });
  return (
    <form
      noValidate
      className="grid max-w-2xl gap-4 sm:grid-cols-2"
      onSubmit={handleSubmit((v) => {
        const r = addCompanyMember(companyId, v);
        if (!r.ok) return setError("email", { message: r.error });
        toast({ title: "Integrante agregado (demo)", description: `${r.customer.name} ya puede ingresar al portal con ingreso simulado.` });
        reset();
      })}
    >
      <Field label="Nombre" error={errors.name?.message} className="sm:col-span-2">
        {(a) => <Input {...a} {...register("name")} autoComplete="off" />}
      </Field>
      <Field label="Correo" error={errors.email?.message}>
        {(a) => <Input {...a} {...register("email")} type="email" autoComplete="off" />}
      </Field>
      <Field label="Teléfono" error={errors.phone?.message}>
        {(a) => <Input {...a} {...register("phone")} type="tel" autoComplete="off" placeholder="+56 9 1234 5678" />}
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" variant="secondary">
          <UserPlus aria-hidden /> Agregar al equipo
        </Button>
        <p className="mt-2 text-[12.5px] text-ink-soft">No se envían invitaciones ni correos: la persona queda registrada solo en este navegador.</p>
      </div>
    </form>
  );
}
