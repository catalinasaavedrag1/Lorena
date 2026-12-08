"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import type { Address } from "@/domain";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/choice";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { REGIONS, comunasOf } from "@/data/geo";
import { useCurrentCustomer } from "@/hooks/use-store";
import { deleteAddress, saveAddress } from "@/services/customers";
import { nameSchema, phoneSchema } from "./schemas";
import { AccountPageHeader } from "./ui";

const schema = z
  .object({
    label: z.string().trim().min(2, "Ej.: Casa, Oficina.").max(30),
    recipient: nameSchema,
    phone: phoneSchema,
    street: z.string().trim().min(3, "Ingresa la calle."),
    number: z.string().trim().min(1, "Ingresa el número (o «s/n»)."),
    apartment: z.string().trim().max(30).optional(),
    region: z.string().min(1, "Elige una región."),
    comuna: z.string().min(1, "Elige una comuna."),
    notes: z.string().trim().max(160).optional(),
    isDefault: z.boolean(),
  })
  .refine((v) => comunasOf(v.region).includes(v.comuna), { path: ["comuna"], message: "La comuna no corresponde a la región." });

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

function AddressForm({ customerId, address, formId, onDone, fallback }: { customerId: string; address?: Address; formId: string; onDone: () => void; fallback: { name: string; phone: string } }) {
  const { register, handleSubmit, control, formState, setValue } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      label: address?.label ?? "",
      recipient: address?.recipient ?? fallback.name,
      phone: address?.phone ?? fallback.phone,
      street: address?.street ?? "",
      number: address?.number ?? "",
      apartment: address?.apartment ?? "",
      region: address?.region ?? "Región Metropolitana",
      comuna: address?.comuna ?? "",
      notes: address?.notes ?? "",
      isDefault: address?.isDefault ?? false,
    },
  });
  const region = useWatch({ control, name: "region" });
  const e = formState.errors;
  return (
    <form
      id={formId}
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={handleSubmit((v) => {
        saveAddress(customerId, { id: address?.id, ...v, apartment: v.apartment || undefined, notes: v.notes || undefined });
        toast({ title: address ? "Dirección actualizada" : "Dirección agregada", description: `${v.street} ${v.number}, ${v.comuna}` });
        onDone();
      })}
    >
      <Field label="Nombre de la dirección" error={e.label?.message}>
        {(a) => <Input {...a} placeholder="Casa" {...register("label")} />}
      </Field>
      <Field label="Quién recibe" error={e.recipient?.message}>
        {(a) => <Input {...a} autoComplete="name" {...register("recipient")} />}
      </Field>
      <Field label="Teléfono de contacto" error={e.phone?.message} className="sm:col-span-2">
        {(a) => <Input {...a} type="tel" autoComplete="tel" {...register("phone")} />}
      </Field>
      <Field label="Calle" error={e.street?.message}>
        {(a) => <Input {...a} autoComplete="address-line1" {...register("street")} />}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Número" error={e.number?.message}>
          {(a) => <Input {...a} {...register("number")} />}
        </Field>
        <Field label="Depto." optional>
          {(a) => <Input {...a} {...register("apartment")} />}
        </Field>
      </div>
      <Field label="Región" error={e.region?.message}>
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
      <Field label="Comuna" error={e.comuna?.message}>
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
      <Field label="Indicaciones" optional className="sm:col-span-2">
        {(a) => <Input {...a} placeholder="Ej.: conserjería, timbre 2" {...register("notes")} />}
      </Field>
      <Controller control={control} name="isDefault" render={({ field }) => <Checkbox className="sm:col-span-2" checked={field.value} onCheckedChange={field.onChange} label="Usar como dirección principal" />} />
    </form>
  );
}

export function AddressesPage() {
  const customer = useCurrentCustomer();
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [removing, setRemoving] = useState<Address | null>(null);
  if (!customer) return null;
  const formId = "address-form";
  return (
    <div>
      <AccountPageHeader
        title="Direcciones"
        description="Direcciones para despachos, retiros de muebles y visitas técnicas."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus aria-hidden /> Agregar dirección
          </Button>
        }
      />
      {customer.addresses.length === 0 ? (
        <EmptyState icon={<MapPin />} title="No tienes direcciones guardadas" description="Agrega una dirección para agilizar tus próximas compras y visitas." action={<Button onClick={() => setEditing("new")}>Agregar dirección</Button>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {customer.addresses.map((a) => (
            <li key={a.id} className="flex flex-col rounded-md border border-line bg-surface p-4">
              <div className="flex items-center gap-2">
                <p className="font-medium text-ink">{a.label}</p>
                {a.isDefault && <Badge tone="olive">Principal</Badge>}
              </div>
              <address className="mt-1.5 text-sm leading-relaxed text-ink-soft not-italic">
                {a.recipient} · {a.phone}
                <br />
                {a.street} {a.number}
                {a.apartment ? `, ${a.apartment}` : ""}
                <br />
                {a.comuna}, {a.region}
                {a.notes && (
                  <>
                    <br />
                    {a.notes}
                  </>
                )}
              </address>
              <div className="mt-3 flex flex-wrap gap-1 border-t border-line pt-2.5">
                <Button variant="ghost" size="sm" onClick={() => setEditing(a)}>
                  <Pencil aria-hidden /> Editar
                </Button>
                {!a.isDefault && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      saveAddress(customer.id, { ...a, isDefault: true });
                      toast({ title: "Dirección principal actualizada" });
                    }}
                  >
                    Hacer principal
                  </Button>
                )}
                <Button variant="ghost" size="sm" className="ml-auto text-danger" onClick={() => setRemoving(a)} aria-label={`Eliminar ${a.label}`}>
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog
        open={editing != null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Nueva dirección" : "Editar dirección"}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button type="submit" form={formId}>
              Guardar dirección
            </Button>
          </>
        }
      >
        {editing != null && <AddressForm key={editing === "new" ? "new" : editing.id} formId={formId} customerId={customer.id} address={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} fallback={{ name: customer.name, phone: customer.phone }} />}
      </Dialog>
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="¿Eliminar esta dirección?"
        description={removing ? `${removing.label}: ${removing.street} ${removing.number}, ${removing.comuna}.` : undefined}
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={() => {
          if (removing) {
            deleteAddress(customer.id, removing.id);
            toast.info("Dirección eliminada");
          }
        }}
      />
    </div>
  );
}
