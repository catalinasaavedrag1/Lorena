"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Building2, KeyRound, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/disclosure";
import { Notice } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { formatRut } from "@/lib/rut";
import { customerByEmail, signInDemo, signInWithEmail, signUp } from "@/services/customers";
import { getDb } from "@/store/db-store";
import { emailSchema, nameSchema, optionalRutSchema, phoneSchema } from "./schemas";

export const SIMULATED_LOGIN_NOTICE = "Ingreso simulado: no se solicitan ni almacenan contraseñas.";

const emailForm = z.object({ email: emailSchema });
const signUpForm = z.object({ name: nameSchema, email: emailSchema, phone: phoneSchema, rut: optionalRutSchema });

/** Panel de ingreso simulado: cuenta demo, ingreso por correo (sin contraseña) y registro. */
export function SignInPanel({ title = "Ingresa a tu cuenta", description, onSignedIn }: { title?: string; description?: string; onSignedIn?: () => void }) {
  const [tab, setTab] = useState("ingresar");
  return (
    <section className="mx-auto grid max-w-5xl gap-10 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-16 md:py-14" aria-labelledby="signin-title">
      <div>
        <p className="eyebrow mb-2">Mi cuenta</p>
        <h1 id="signin-title" className="text-title">
          {title}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
          {description ?? "Revisa tus pedidos, responde cotizaciones, sigue la confección de tus encargos y guarda medidas para tus próximos proyectos."}
        </p>
        <Notice tone="demo" title={SIMULATED_LOGIN_NOTICE} className="mt-6">
          Esta tienda es una demostración. La sesión se guarda solo en este navegador y no existe autenticación real.
        </Notice>
        <div className="mt-6 rounded-md bg-linen/70 p-5">
          <p className="text-sm font-medium text-ink">¿Quieres recorrer la cuenta con datos de ejemplo?</p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">Ingresa como Valentina: tiene pedidos, cotizaciones por responder, citas y medidas guardadas.</p>
          <Button
            className="mt-4"
            onClick={() => {
              signInDemo();
              toast({ title: "Ingresaste con la cuenta demo", description: "Valentina Rojas (datos de ejemplo)." });
              onSignedIn?.();
            }}
          >
            <UserRound aria-hidden /> Entrar como cliente demo
          </Button>
        </div>
        <p className="mt-6 flex items-center gap-2 text-[13px] text-ink-soft">
          <Building2 className="size-4" aria-hidden />
          ¿Compras para una empresa?{" "}
          <Link href="/empresas/portal" className="text-olive-deep underline underline-offset-4">
            Portal empresas
          </Link>
        </p>
      </div>
      <div className="md:pt-2">
        <Tabs
          value={tab}
          onValueChange={setTab}
          tabs={[
            { id: "ingresar", label: "Ingresar con correo", content: <EmailSignIn onSignedIn={onSignedIn} onCreate={() => setTab("registro")} /> },
            { id: "registro", label: "Crear cuenta", content: <SignUpForm onSignedIn={onSignedIn} /> },
          ]}
        />
      </div>
    </section>
  );
}

function EmailSignIn({ onSignedIn, onCreate }: { onSignedIn?: () => void; onCreate: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.input<typeof emailForm>, unknown, z.output<typeof emailForm>>({ resolver: zodResolver(emailForm), defaultValues: { email: "" } });
  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ email }) => {
        const r = signInWithEmail(email);
        if (!r.ok) {
          setProblem(r.message ?? "No pudimos ingresar.");
          return;
        }
        setProblem(null);
        toast({ title: "Ingresaste a tu cuenta" });
        onSignedIn?.();
      })}
      className="space-y-4"
    >
      <p className="text-sm text-ink-soft">
        <KeyRound className="mr-1.5 inline size-4 align-[-3px]" aria-hidden />
        Sin contraseña: basta con el correo de una cuenta existente en los datos de la demostración.
      </p>
      <Field label="Correo electrónico" error={formState.errors.email?.message}>
        {(a) => <Input {...a} type="email" autoComplete="email" placeholder="valentina.rojas@ejemplo.cl" {...register("email")} />}
      </Field>
      {problem && (
        <Notice tone="warning" action={<Button size="sm" variant="secondary" onClick={onCreate}>Crear cuenta</Button>}>
          {problem}
        </Notice>
      )}
      <Button type="submit" block>
        Ingresar
      </Button>
    </form>
  );
}

function SignUpForm({ onSignedIn }: { onSignedIn?: () => void }) {
  const { register, handleSubmit, formState, setError, setValue } = useForm<z.input<typeof signUpForm>, unknown, z.output<typeof signUpForm>>({
    resolver: zodResolver(signUpForm),
    defaultValues: { name: "", email: "", phone: "", rut: "" },
  });
  const e = formState.errors;
  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) => {
        if (customerByEmail(getDb(), v.email)) {
          setError("email", { message: "Ya existe una cuenta con este correo. Usa «Ingresar con correo»." });
          return;
        }
        const c = signUp({ name: v.name, email: v.email, phone: v.phone, rut: v.rut ? formatRut(v.rut) : undefined });
        toast({ title: `Bienvenida/o, ${c.name.split(" ")[0]}`, description: "Tu cuenta demostrativa quedó creada en este navegador." });
        onSignedIn?.();
      })}
      className="grid gap-4 sm:grid-cols-2"
    >
      <Field label="Nombre y apellido" error={e.name?.message} className="sm:col-span-2">
        {(a) => <Input {...a} autoComplete="name" {...register("name")} />}
      </Field>
      <Field label="Correo electrónico" error={e.email?.message}>
        {(a) => <Input {...a} type="email" autoComplete="email" {...register("email")} />}
      </Field>
      <Field label="Teléfono" error={e.phone?.message}>
        {(a) => <Input {...a} type="tel" autoComplete="tel" placeholder="+56 9 1234 5678" {...register("phone")} />}
      </Field>
      <Field label="RUT" optional error={e.rut?.message} help="Solo si necesitas factura o boleta con RUT." className="sm:col-span-2">
        {(a) => (
          <Input
            {...a}
            placeholder="12.345.678-5"
            {...register("rut", {
              onBlur: (ev: { target: { value: string } }) => {
                if (ev.target.value) setValue("rut", formatRut(ev.target.value));
              },
            })}
          />
        )}
      </Field>
      <p className="text-[12.5px] leading-relaxed text-ink-soft sm:col-span-2">{SIMULATED_LOGIN_NOTICE} Tus datos quedan guardados solo en este navegador.</p>
      <Button type="submit" block className="sm:col-span-2">
        Crear cuenta
      </Button>
    </form>
  );
}
