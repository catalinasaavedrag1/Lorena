"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CreditCard, Landmark, Lock, ShoppingBag, Store, Truck, UserRound } from "lucide-react";
import type { Address, DeliveryMethod, DocumentType, PaymentMethod } from "@/domain";
import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonClass } from "@/components/ui/button";
import { Checkbox, ChoiceCards } from "@/components/ui/choice";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { REGIONS, comunasOf } from "@/data/geo";
import { CartLine } from "@/features/cart/cart-line";
import { OrderSummary } from "@/features/cart/order-summary";
import { useCurrentCustomer, useDb, useHydrated, useSession } from "@/hooks/use-store";
import { addBusinessDays, isoDay } from "@/lib/dates";
import { formatCLP, formatDate, formatDays } from "@/lib/format";
import { isValidRut } from "@/lib/rut";
import { cartIssues, cartLeadTime, cartTotals, needsShipping, shippingQuote } from "@/services/cart";
import { signInDemo, signOut } from "@/services/customers";
import { placeOrder } from "@/services/orders";

const rutField = z.string().trim().optional().refine((v) => !v || isValidRut(v), "RUT inválido (ej. 12.345.678-5)");

const schema = z
  .object({
    name: z.string().trim().min(3, "Ingresa tu nombre y apellido"),
    email: z.email("Ingresa un correo válido"),
    phone: z.string().trim().regex(/^\+?[\d\s]{8,15}$/, "Ingresa un teléfono válido (ej. +56 9 1234 5678)"),
    rut: rutField,
    method: z.enum(["despacho", "retiro"]),
    addressId: z.string().optional(),
    street: z.string().trim().optional(),
    number: z.string().trim().optional(),
    apartment: z.string().trim().optional(),
    region: z.string().optional(),
    comuna: z.string().optional(),
    notes: z.string().trim().max(200).optional(),
    saveAddress: z.boolean().optional(),
    date: z.string().optional(),
    document: z.enum(["boleta", "factura"]),
    companyRut: z.string().trim().optional(),
    businessName: z.string().trim().optional(),
    businessActivity: z.string().trim().optional(),
    payment: z.enum(["credito", "debito", "transferencia"]),
    accept: z.literal(true, { error: "Debes aceptar las condiciones para continuar" }),
  })
  .superRefine((v, ctx) => {
    if (v.method === "despacho" && !v.addressId) {
      if (!v.street) ctx.addIssue({ code: "custom", path: ["street"], message: "Ingresa la calle" });
      if (!v.number) ctx.addIssue({ code: "custom", path: ["number"], message: "Ingresa el número" });
      if (!v.region) ctx.addIssue({ code: "custom", path: ["region"], message: "Selecciona la región" });
      if (!v.comuna) ctx.addIssue({ code: "custom", path: ["comuna"], message: "Selecciona la comuna" });
    }
    if (v.document === "factura") {
      if (!v.companyRut || !isValidRut(v.companyRut)) ctx.addIssue({ code: "custom", path: ["companyRut"], message: "Ingresa un RUT de empresa válido" });
      if (!v.businessName) ctx.addIssue({ code: "custom", path: ["businessName"], message: "Ingresa la razón social" });
      if (!v.businessActivity) ctx.addIssue({ code: "custom", path: ["businessActivity"], message: "Ingresa el giro" });
    }
  });
type FormValues = z.input<typeof schema>;

function Section({ n, title, children, aside }: { n: number; title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="border-t border-line py-8 first:border-t-0 first:pt-0" aria-labelledby={`paso-${n}`}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id={`paso-${n}`} className="flex items-center gap-3 text-heading">
          <span className="grid size-8 place-items-center rounded-full border border-ink/25 font-sans text-sm" aria-hidden>
            {n}
          </span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Checkout demostrativo. No se solicitan ni almacenan datos de pago. */
export function CheckoutView() {
  const hydrated = useHydrated();
  const cart = useSession((s) => s.cart);
  if (!hydrated) return <PageSkeleton />;
  if (!cart.length)
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={<ShoppingBag />}
          title="No hay nada que pagar"
          description="Tu carro está vacío. Si acabas de comprar, revisa tus pedidos en Mi cuenta."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/buscar" className={buttonClass("primary")}>
                Ver catálogo
              </Link>
              <Link href="/mi-cuenta/pedidos" className={buttonClass("secondary")}>
                Mis pedidos
              </Link>
            </div>
          }
        />
      </div>
    );
  return <CheckoutForm />;
}

function CheckoutForm() {
  const db = useDb();
  const router = useRouter();
  const customer = useCurrentCustomer();
  const { cart, couponCode } = useSession((s) => ({ cart: s.cart, couponCode: s.couponCode }));
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dates, setDates] = useState<string[]>([]);
  const shippingNeeded = needsShipping(cart);
  const lead = cartLeadTime(cart);
  const defaultAddress = customer?.addresses.find((a) => a.isDefault) ?? customer?.addresses[0];

  const { register, handleSubmit, control, setValue, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: customer?.name ?? "",
      email: customer?.email ?? "",
      phone: customer?.phone ?? "",
      rut: customer?.rut ?? "",
      method: shippingNeeded ? "despacho" : "retiro",
      addressId: defaultAddress?.id,
      region: "Región Metropolitana",
      comuna: "",
      document: "boleta",
      payment: "credito",
      saveAddress: true,
    },
  });
  const { errors, isSubmitting } = formState;
  const values = useWatch({ control });

  // Al iniciar sesión (demo) se completan los datos de contacto.
  useEffect(() => {
    if (!customer) return;
    const addr = customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0];
    reset((prev) => ({ ...prev, name: customer.name, email: customer.email, phone: customer.phone, rut: customer.rut ?? "", addressId: addr?.id }));
  }, [customer, reset]);

  // Fechas disponibles (se calculan en el navegador, no durante el render).
  useEffect(() => {
    const start = Math.max(lead.max, values.method === "retiro" ? 1 : 3);
    setDates(Array.from({ length: 8 }, (_, i) => isoDay(addBusinessDays(new Date(), start + i))));
  }, [lead.max, values.method]);

  const address = values.addressId ? customer?.addresses.find((a) => a.id === values.addressId) : undefined;
  const region = address?.region ?? values.region;
  const shipping = useMemo(() => shippingQuote(cart, db.settings, (values.method ?? "despacho") as DeliveryMethod, region), [cart, db.settings, values.method, region]);
  const totals = useMemo(() => cartTotals(cart, db.settings, { couponCode, shipping: shipping.cost }), [cart, db.settings, couponCode, shipping.cost]);
  const issues = cartIssues(db, cart);

  const onSubmit = handleSubmit(async (v) => {
    setSubmitError(null);
    let addr: Omit<Address, "id"> | undefined;
    if (v.method === "despacho") {
      if (address) {
        const { id: _id, ...rest } = address;
        addr = rest;
      } else addr = { label: "Despacho", recipient: v.name, phone: v.phone, street: v.street!, number: v.number!, apartment: v.apartment, region: v.region!, comuna: v.comuna!, notes: v.notes };
    }
    const result = await placeOrder({
      customer: { name: v.name, email: v.email, phone: v.phone, rut: v.rut || undefined },
      delivery: { method: v.method, address: addr, region: addr?.region, comuna: addr?.comuna, date: v.date || undefined },
      document: { type: v.document as DocumentType, rut: v.companyRut, businessName: v.businessName, businessActivity: v.businessActivity },
      payment: { method: v.payment as PaymentMethod },
      saveAddress: !!customer && !address && v.method === "despacho" && v.saveAddress,
    });
    if (!result.ok) {
      setSubmitError(result.error);
      toast({ title: "No pudimos confirmar tu pedido", description: result.error, tone: "error" });
      return;
    }
    router.push(`/checkout/confirmacion?pedido=${result.order.id}`);
  });

  const comunas = comunasOf(values.region ?? "");

  return (
    <div className="container-page pb-10">
      <PageHeader breadcrumbs={[{ label: "Carro", href: "/carrito" }, { label: "Pago" }]} title="Finalizar compra" />
      <Notice tone="demo" className="mb-8">
        Checkout de demostración: no se realiza ningún cobro, no se solicitan datos de tarjeta y el pago se simula al confirmar.
      </Notice>
      <form onSubmit={onSubmit} noValidate className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Section
            n={1}
            title="Tus datos"
            aside={
              customer ? (
                <button type="button" onClick={() => signOut()} className="cursor-pointer text-sm underline underline-offset-2">
                  No soy {customer.name.split(" ")[0]}
                </button>
              ) : (
                <Button type="button" variant="secondary" size="sm" onClick={() => signInDemo()}>
                  <UserRound className="size-4" aria-hidden /> Ingresar (demo)
                </Button>
              )
            }
          >
            {!customer && <p className="mb-4 text-sm text-ink-soft">Compra como invitado o ingresa con la cuenta demostrativa. Con tu correo crearemos tu historial de pedidos.</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre y apellido" error={errors.name?.message} className="sm:col-span-2">
                {(p) => <Input {...p} {...register("name")} autoComplete="name" />}
              </Field>
              <Field label="Correo electrónico" error={errors.email?.message}>
                {(p) => <Input {...p} {...register("email")} type="email" autoComplete="email" />}
              </Field>
              <Field label="Teléfono" error={errors.phone?.message}>
                {(p) => <Input {...p} {...register("phone")} type="tel" autoComplete="tel" placeholder="+56 9 1234 5678" />}
              </Field>
              <Field label="RUT" optional error={errors.rut?.message} help="Para tu boleta">
                {(p) => <Input {...p} {...register("rut")} placeholder="12.345.678-5" />}
              </Field>
            </div>
          </Section>

          {shippingNeeded && (
            <Section n={2} title="Entrega">
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <ChoiceCards
                    label="Método de entrega"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    columns={2}
                    options={[
                      { value: "despacho", label: "Despacho a domicilio", description: "Costo según comuna", media: <Truck className="size-5" aria-hidden /> },
                      { value: "retiro", label: "Retiro en taller", description: "Sin costo", media: <Store className="size-5" aria-hidden /> },
                    ]}
                  />
                )}
              />
              {values.method === "despacho" ? (
                <div className="mt-6 space-y-4">
                  {customer && customer.addresses.length > 0 && (
                    <Field label="Dirección guardada">
                      {(p) => (
                        <Select {...p} {...register("addressId")}>
                          {customer.addresses.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.label}: {a.street} {a.number}, {a.comuna}
                            </option>
                          ))}
                          <option value="">Usar otra dirección</option>
                        </Select>
                      )}
                    </Field>
                  )}
                  {!address && (
                    <div className="grid gap-4 sm:grid-cols-6">
                      <Field label="Calle" error={errors.street?.message} className="sm:col-span-4">
                        {(p) => <Input {...p} {...register("street")} autoComplete="address-line1" />}
                      </Field>
                      <Field label="Número" error={errors.number?.message} className="sm:col-span-2">
                        {(p) => <Input {...p} {...register("number")} inputMode="numeric" />}
                      </Field>
                      <Field label="Depto. / casa" optional className="sm:col-span-2">
                        {(p) => <Input {...p} {...register("apartment")} autoComplete="address-line2" />}
                      </Field>
                      <Field label="Región" error={errors.region?.message} className="sm:col-span-4">
                        {(p) => (
                          <Select
                            {...p}
                            {...register("region", { onChange: () => setValue("comuna", "") })}
                          >
                            <option value="">Selecciona</option>
                            {REGIONS.map((r) => (
                              <option key={r.id} value={r.name}>
                                {r.name}
                              </option>
                            ))}
                          </Select>
                        )}
                      </Field>
                      <Field label="Comuna" error={errors.comuna?.message} className="sm:col-span-3">
                        {(p) => (
                          <Select {...p} {...register("comuna")} disabled={!comunas.length}>
                            <option value="">Selecciona</option>
                            {comunas.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </Select>
                        )}
                      </Field>
                      <Field label="Indicaciones" optional className="sm:col-span-3">
                        {(p) => <Input {...p} {...register("notes")} placeholder="Ej. conserjería" />}
                      </Field>
                      {customer && (
                        <Controller control={control} name="saveAddress" render={({ field }) => <Checkbox className="sm:col-span-6" checked={!!field.value} onCheckedChange={field.onChange} label="Guardar esta dirección en mi cuenta" />} />
                      )}
                    </div>
                  )}
                  <p className="text-sm text-ink-soft" aria-live="polite">
                    {shipping.label}: <span className="font-medium text-ink">{shipping.cost === 0 ? "sin costo" : formatCLP(shipping.cost)}</span> · {formatDays(shipping.days)} tras la preparación.
                    {!region && " Selecciona la región para calcular."}
                  </p>
                </div>
              ) : (
                <p className="mt-5 text-sm text-ink-soft">
                  Retira en <span className="text-ink">{db.settings.shipping.pickupAddress}</span>. Te avisaremos cuando tu pedido esté listo.
                </p>
              )}
              <Field label={values.method === "retiro" ? "Fecha preferida de retiro" : "Fecha preferida de entrega"} optional help={`Plazo del pedido: ${formatDays(lead)}. Las confecciones a medida pueden requerir más tiempo.`} className="mt-5 max-w-sm">
                {(p) => (
                  <Select {...p} {...register("date")}>
                    <option value="">Lo antes posible</option>
                    {dates.map((d) => (
                      <option key={d} value={d}>
                        {formatDate(d)}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </Section>
          )}

          <Section n={shippingNeeded ? 3 : 2} title="Documento tributario">
            <Controller
              control={control}
              name="document"
              render={({ field }) => (
                <ChoiceCards
                  label="Tipo de documento"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  columns={2}
                  options={[
                    { value: "boleta", label: "Boleta", description: "Persona natural" },
                    { value: "factura", label: "Factura", description: "Empresa" },
                  ]}
                />
              )}
            />
            {values.document === "factura" && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="RUT empresa" error={errors.companyRut?.message}>
                  {(p) => <Input {...p} {...register("companyRut")} placeholder="76.123.456-7" />}
                </Field>
                <Field label="Razón social" error={errors.businessName?.message}>
                  {(p) => <Input {...p} {...register("businessName")} />}
                </Field>
                <Field label="Giro" error={errors.businessActivity?.message} className="sm:col-span-2">
                  {(p) => <Input {...p} {...register("businessActivity")} />}
                </Field>
              </div>
            )}
          </Section>

          <Section n={shippingNeeded ? 4 : 3} title="Pago (simulado)">
            <Controller
              control={control}
              name="payment"
              render={({ field }) => (
                <ChoiceCards
                  label="Medio de pago"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  columns={3}
                  options={[
                    { value: "credito", label: "Tarjeta de crédito", media: <CreditCard className="size-5" aria-hidden /> },
                    { value: "debito", label: "Tarjeta de débito", media: <CreditCard className="size-5" aria-hidden /> },
                    { value: "transferencia", label: "Transferencia", media: <Landmark className="size-5" aria-hidden /> },
                  ]}
                />
              )}
            />
            <p className="mt-4 text-sm text-ink-soft">Al confirmar se simula un pago aprobado con un número de referencia de prueba. No se conecta ninguna pasarela ni se piden datos de tarjeta.</p>
            <Controller
              control={control}
              name="accept"
              render={({ field }) => (
                <div className="mt-5">
                  <Checkbox
                    checked={field.value === true}
                    onCheckedChange={(c) => field.onChange(c ? true : undefined)}
                    label={
                      <span>
                        Acepto las{" "}
                        <Link href="/ayuda/politicas-comerciales" className="underline underline-offset-2" target="_blank">
                          políticas comerciales
                        </Link>{" "}
                        de esta tienda demostrativa.
                      </span>
                    }
                  />
                  {errors.accept && (
                    <p className="mt-1.5 text-[13px] text-danger" role="alert">
                      {errors.accept.message}
                    </p>
                  )}
                </div>
              )}
            />
          </Section>
        </div>

        <aside className="lg:col-span-5" aria-label="Resumen del pedido">
          <div className="rounded-md bg-surface p-5 shadow-soft sm:p-6 lg:sticky lg:top-40">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-heading">Tu pedido</h2>
              <Link href="/carrito" className="text-sm underline underline-offset-2">
                Editar
              </Link>
            </div>
            <ul className="max-h-72 divide-y divide-line overflow-y-auto pr-1">
              {cart.map((i) => (
                <li key={i.id}>
                  <CartLine item={i} compact />
                </li>
              ))}
            </ul>
            <OrderSummary className="mt-4 border-t border-line pt-4" totals={totals} shippingLabel={shippingNeeded ? shipping.label : "Despacho"} couponCode={couponCode} />
            {(submitError || issues.length > 0) && (
              <Notice tone="danger" className="mt-4">
                {submitError ?? issues[0]!.message}
              </Notice>
            )}
            {Object.keys(errors).length > 0 && (
              <p className="mt-4 text-[13px] text-danger" role="alert">
                Revisa los campos marcados en el formulario.
              </p>
            )}
            <Button type="submit" size="lg" block className="mt-5" loading={isSubmitting} disabled={issues.length > 0}>
              <Lock className="size-4" aria-hidden /> {isSubmitting ? "Procesando pago simulado…" : `Pagar ${formatCLP(totals.payNow)} (simulado)`}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
