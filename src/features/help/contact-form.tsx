"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { DemoNotice, Notice } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { simulateLatency } from "@/lib/delay";

export const CONTACT_TOPICS = ["Compras y pedidos", "Despachos", "Confección a medida", "Tapicería", "Muestras de telas", "Empresas", "Otro"] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Ingresa tu nombre").max(80, "Máximo 80 caracteres"),
  email: z.string().trim().min(1, "Ingresa tu correo").pipe(z.email("Ingresa un correo válido")),
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\+?[\d\s()-]{8,16}$/.test(v), "Ingresa un teléfono válido (ej.: +56 9 1234 5678)"),
  topic: z.enum(CONTACT_TOPICS, { error: "Elige un tema" }),
  order: z.string().trim().max(20, "Máximo 20 caracteres"),
  message: z.string().trim().min(10, "Cuéntanos un poco más (mínimo 10 caracteres)").max(1000, "Máximo 1.000 caracteres"),
});
export type ContactValues = z.infer<typeof contactSchema>;

/** Formulario de contacto: valida y SIMULA el envío (no se envía a ningún servicio). */
export function ContactForm() {
  // n cambia en cada envío para volver a enfocar el aviso aunque el nombre se repita.
  const [sent, setSent] = useState<{ name: string; n: number } | null>(null);
  const sentRef = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof contactSchema>, unknown, ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", phone: "", topic: "Compras y pedidos", order: "", message: "" },
  });
  const messageLength = (useWatch({ control, name: "message" }) ?? "").length;

  const onSubmit = async (values: ContactValues) => {
    await simulateLatency("normal");
    setSent((prev) => ({ name: values.name.split(" ")[0] || values.name, n: (prev?.n ?? 0) + 1 }));
    toast({ title: "Mensaje registrado (demo)", description: "Demo: no se envió a ningún servicio.", tone: "info" });
    reset();
  };

  useEffect(() => {
    if (!sent) return;
    const el = sentRef.current;
    el?.scrollIntoView?.({ block: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
  }, [sent]);

  return (
    <div>
      <div ref={sentRef} tabIndex={-1} className="focus:outline-none">
        {sent && (
          <Notice tone="success" title={`Gracias, ${sent.name}. Registramos tu mensaje.`} className="mb-6">
            Esto es una demostración (demo, no se envió a ningún servicio): el mensaje no salió de tu navegador.
          </Notice>
        )}
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2" aria-label="Formulario de contacto">
        <Field label="Nombre" error={errors.name?.message}>
          {(a) => <Input {...a} autoComplete="name" {...register("name")} />}
        </Field>
        <Field label="Correo electrónico" error={errors.email?.message}>
          {(a) => <Input {...a} type="email" autoComplete="email" {...register("email")} />}
        </Field>
        <Field label="Teléfono" optional error={errors.phone?.message}>
          {(a) => <Input {...a} type="tel" autoComplete="tel" placeholder="+56 9 1234 5678" {...register("phone")} />}
        </Field>
        <Field label="Tema" error={errors.topic?.message}>
          {(a) => (
            <Select {...a} {...register("topic")}>
              {CONTACT_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="N° de pedido o cotización" optional error={errors.order?.message} help="Si tu consulta es sobre una compra, nos ayuda a ubicarla." className="sm:col-span-2">
          {(a) => <Input {...a} {...register("order")} />}
        </Field>
        <Field label="Mensaje" error={errors.message?.message} help={`${messageLength}/1.000 caracteres`} className="sm:col-span-2">
          {(a) => <Textarea {...a} rows={6} {...register("message")} />}
        </Field>
        <div className="flex flex-col gap-4 sm:col-span-2">
          <DemoNotice>El envío es simulado: no se envía a ningún servicio ni se contactará a nadie. No incluyas datos sensibles.</DemoNotice>
          <Button type="submit" size="lg" loading={isSubmitting} className="self-start">
            <Send aria-hidden /> Enviar mensaje
          </Button>
        </div>
      </form>
    </div>
  );
}
