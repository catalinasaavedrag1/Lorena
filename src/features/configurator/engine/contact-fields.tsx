"use client";

import { z } from "zod";
import type { Customer, QuoteContact } from "@/domain";
import { Field, Input, Select } from "@/components/ui/field";
import { REGIONS, comunasOf } from "@/data/geo";

export const contactSchema = z.object({
  name: z.string().trim().min(3, "Ingresa tu nombre y apellido."),
  email: z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Ingresa un correo válido."),
  phone: z.string().trim().regex(/^\+?[\d\s()-]{8,}$/, "Ingresa un teléfono válido (ej.: +56 9 1234 5678)."),
  region: z.string().min(1, "Elige una región."),
  comuna: z.string().min(1, "Elige una comuna."),
  address: z.string().optional(),
});

export type ContactErrors = Partial<Record<keyof QuoteContact, string>>;

export const emptyContact = (): QuoteContact => ({ name: "", email: "", phone: "", region: "Región Metropolitana", comuna: "", address: "" });

/** Datos de contacto desde el cliente con sesión (si existe). */
export function contactFromCustomer(customer: Customer | undefined): QuoteContact {
  if (!customer) return emptyContact();
  const address = customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0];
  return {
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    region: address?.region ?? "Región Metropolitana",
    comuna: address?.comuna ?? "",
    address: address ? `${address.street} ${address.number}`.trim() : "",
  };
}

export function validateContact(contact: QuoteContact): ContactErrors {
  const res = contactSchema.safeParse(contact);
  if (res.success) return {};
  const errors: ContactErrors = {};
  for (const issue of res.error.issues) {
    const key = issue.path[0] as keyof QuoteContact;
    errors[key] ??= issue.message;
  }
  return errors;
}

export const contactOrder: Array<keyof QuoteContact> = ["name", "email", "phone", "region", "comuna", "address"];

/** Campos de contacto (nombre, correo, teléfono, región, comuna, dirección). */
export function ContactFields({ value, onChange, errors = {}, idPrefix = "contact", showAddress = true }: { value: QuoteContact; onChange: (v: QuoteContact) => void; errors?: ContactErrors; idPrefix?: string; showAddress?: boolean }) {
  const set = (patch: Partial<QuoteContact>) => onChange({ ...value, ...patch });
  const comunas = comunasOf(value.region);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nombre y apellido" error={errors.name} id={`${idPrefix}-name`} className="sm:col-span-2">
        {(p) => <Input {...p} value={value.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" />}
      </Field>
      <Field label="Correo electrónico" error={errors.email} id={`${idPrefix}-email`}>
        {(p) => <Input {...p} type="email" value={value.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" />}
      </Field>
      <Field label="Teléfono" error={errors.phone} id={`${idPrefix}-phone`} help="Te contactaremos para coordinar.">
        {(p) => <Input {...p} type="tel" value={value.phone} onChange={(e) => set({ phone: e.target.value })} autoComplete="tel" placeholder="+56 9 1234 5678" />}
      </Field>
      <Field label="Región" error={errors.region} id={`${idPrefix}-region`}>
        {(p) => (
          <Select {...p} value={value.region} onChange={(e) => set({ region: e.target.value, comuna: "" })}>
            <option value="">Elige una región</option>
            {REGIONS.map((r) => (
              <option key={r.id} value={r.name}>
                {r.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Comuna" error={errors.comuna} id={`${idPrefix}-comuna`}>
        {(p) => (
          <Select {...p} value={value.comuna} onChange={(e) => set({ comuna: e.target.value })} disabled={!comunas.length}>
            <option value="">Elige una comuna</option>
            {comunas.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {showAddress && (
        <Field label="Dirección" optional id={`${idPrefix}-address`} className="sm:col-span-2" help="Para retiro o visita. No la compartimos con terceros.">
          {(p) => <Input {...p} value={value.address ?? ""} onChange={(e) => set({ address: e.target.value })} autoComplete="street-address" />}
        </Field>
      )}
    </div>
  );
}
