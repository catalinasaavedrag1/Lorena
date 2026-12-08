"use client";

import { Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Db, Settings, ShippingZone } from "@/domain";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/choice";
import { Notice } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { Panel, adminInputClass } from "@/features/admin/ui";
import { cn } from "@/lib/cn";
import { formatCLP } from "@/lib/format";
import { uid } from "@/lib/ids";
import { updateBusiness, updateRates, updateShipping } from "@/services/admin/settings";

/** Panel con formulario, Descartar y Guardar. */
function FormPanel({ title, description, dirty, saving, onReset, onSave, children, error }: { title: string; description?: ReactNode; dirty: boolean; saving: boolean; onReset: () => void; onSave: () => void; children: ReactNode; error?: string }) {
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      <Panel
        title={title}
        description={description}
        actions={
          <>
            <Button variant="ghost" size="sm" disabled={!dirty || saving} onClick={onReset}>
              Descartar
            </Button>
            <Button type="submit" size="sm" loading={saving} disabled={!dirty}>
              Guardar
            </Button>
          </>
        }
      >
        {children}
        {error && (
          <p role="alert" className="mt-3 text-[12.5px] text-danger">
            {error}
          </p>
        )}
      </Panel>
    </form>
  );
}

function useDraft<T>(saved: T) {
  const [v, setV] = useState<T>(() => structuredClone(saved));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) => {
    setSaving(true);
    const res = await fn();
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setError(undefined);
    toast({ title: ok });
  };
  const reset = () => {
    setV(structuredClone(saved));
    setError(undefined);
  };
  return { v, setV, saving, error, dirty, run, reset };
}

/** Pestaña "Negocio": datos de contacto, horarios y redes. */
export function BusinessSettings({ db }: { db: Db }) {
  const d = useDraft<Settings["business"]>(db.settings.business);
  const { v, setV } = d;
  const set = <K extends keyof Settings["business"]>(k: K, value: Settings["business"][K]) => setV((s) => ({ ...s, [k]: value }));
  return (
    <FormPanel
      title="Datos del negocio"
      description="Datos de contacto demostrativos que se muestran en la tienda, el pie de página y los documentos."
      dirty={d.dirty}
      saving={d.saving}
      error={d.error}
      onReset={d.reset}
      onSave={() => void d.run(() => updateBusiness(v), "Datos del negocio guardados")}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Teléfono">{(a) => <Input {...a} type="tel" className="h-9 text-sm" value={v.phone} onChange={(e) => set("phone", e.target.value)} />}</Field>
        <Field label="WhatsApp">{(a) => <Input {...a} type="tel" className="h-9 text-sm" value={v.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />}</Field>
        <Field label="Correo">{(a) => <Input {...a} type="email" className="h-9 text-sm" value={v.email} onChange={(e) => set("email", e.target.value)} />}</Field>
        <div className="sm:col-span-2">
          <Field label="Dirección del taller">{(a) => <Input {...a} className="h-9 text-sm" value={v.address} onChange={(e) => set("address", e.target.value)} />}</Field>
        </div>
        <Field label="Ciudad">{(a) => <Input {...a} className="h-9 text-sm" value={v.city} onChange={(e) => set("city", e.target.value)} />}</Field>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-ink">Horario de atención</legend>
          <ul className="space-y-1.5">
            {v.hours.map((h, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <input aria-label={`Días ${i + 1}`} className={adminInputClass} value={h.days} placeholder="Lunes a viernes" onChange={(e) => set("hours", v.hours.map((x, k) => (k === i ? { ...x, days: e.target.value } : x)))} />
                <input aria-label={`Horario ${i + 1}`} className={cn(adminInputClass, "w-40")} value={h.hours} placeholder="10:00 – 19:00" onChange={(e) => set("hours", v.hours.map((x, k) => (k === i ? { ...x, hours: e.target.value } : x)))} />
                <IconButton size="sm" label={`Quitar horario ${i + 1}`} onClick={() => set("hours", v.hours.filter((_, k) => k !== i))}>
                  <X />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button size="sm" variant="secondary" className="mt-2" onClick={() => set("hours", [...v.hours, { days: "", hours: "" }])}>
            <Plus /> Agregar horario
          </Button>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-ink">Redes sociales</legend>
          <ul className="space-y-1.5">
            {v.social.map((s, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <select aria-label={`Red ${i + 1}`} className={cn(adminInputClass, "w-36")} value={s.network} onChange={(e) => set("social", v.social.map((x, k) => (k === i ? { ...x, network: e.target.value as typeof s.network } : x)))}>
                  <option value="instagram">Instagram</option>
                  <option value="pinterest">Pinterest</option>
                  <option value="facebook">Facebook</option>
                </select>
                <input aria-label={`Usuario ${i + 1}`} className={adminInputClass} value={s.handle} placeholder="@usuario" onChange={(e) => set("social", v.social.map((x, k) => (k === i ? { ...x, handle: e.target.value } : x)))} />
                <IconButton size="sm" label={`Quitar red ${i + 1}`} onClick={() => set("social", v.social.filter((_, k) => k !== i))}>
                  <X />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button size="sm" variant="secondary" className="mt-2" onClick={() => set("social", [...v.social, { network: "instagram", handle: "" }])}>
            <Plus /> Agregar red
          </Button>
        </fieldset>
      </div>
    </FormPanel>
  );
}

/** Pestaña "Despacho": zonas, costos, plazos, retiro y envío gratis. */
export function ShippingSettings({ db }: { db: Db }) {
  const d = useDraft<Settings["shipping"]>(db.settings.shipping);
  const { v, setV } = d;
  const setZone = (id: string, p: Partial<ShippingZone>) => setV((s) => ({ ...s, zones: s.zones.map((z) => (z.id === id ? { ...z, ...p } : z)) }));
  return (
    <FormPanel
      title="Despacho y retiro"
      description="Zonas y tarifas usadas en el checkout simulado. Los montos incluyen IVA."
      dirty={d.dirty}
      saving={d.saving}
      error={d.error}
      onReset={d.reset}
      onSave={() => void d.run(() => updateShipping(v), "Despacho actualizado")}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Envío gratis desde" help={v.freeThreshold > 0 ? `Compras sobre ${formatCLP(v.freeThreshold)}.` : "0 = sin envío gratis."}>
          {(a) => <Input {...a} type="number" min={0} className="h-9 text-sm" suffix="$" value={v.freeThreshold} onChange={(e) => setV((s) => ({ ...s, freeThreshold: Number(e.target.value) || 0 }))} />}
        </Field>
        <Field label="Dirección de retiro en taller">{(a) => <Input {...a} className="h-9 text-sm" value={v.pickupAddress} onChange={(e) => setV((s) => ({ ...s, pickupAddress: e.target.value }))} />}</Field>
      </div>
      <div className="mt-4 overflow-x-auto rounded-sm border border-line">
        <table className="w-full min-w-[44rem] text-[13px]">
          <caption className="sr-only">Zonas de despacho</caption>
          <thead className="bg-linen/50 text-left text-[12px] text-ink-soft">
            <tr>
              <th scope="col" className="px-2 py-1.5 font-medium">Zona</th>
              <th scope="col" className="px-2 py-1.5 font-medium">Regiones (separadas por coma)</th>
              <th scope="col" className="px-2 py-1.5 text-right font-medium">Costo</th>
              <th scope="col" className="px-2 py-1.5 text-right font-medium">Días hábiles</th>
              <th scope="col" className="px-2 py-1.5 font-medium">Instalación</th>
              <th scope="col" className="px-2 py-1.5"><span className="sr-only">Quitar</span></th>
            </tr>
          </thead>
          <tbody>
            {v.zones.map((z) => (
              <tr key={z.id} className="border-t border-line">
                <td className="px-2 py-1"><input aria-label="Nombre de la zona" className={cn(adminInputClass, "h-8")} value={z.name} onChange={(e) => setZone(z.id, { name: e.target.value })} /></td>
                <td className="px-2 py-1"><input aria-label={`Regiones de ${z.name}`} className={cn(adminInputClass, "h-8")} value={z.regions.join(", ")} onChange={(e) => setZone(z.id, { regions: e.target.value.split(",").map((r) => r.trim()).filter(Boolean) })} /></td>
                <td className="px-2 py-1 text-right"><input aria-label={`Costo de ${z.name}`} type="number" min={0} className={cn(adminInputClass, "h-8 w-24 text-right")} value={z.cost} onChange={(e) => setZone(z.id, { cost: Number(e.target.value) || 0 })} /></td>
                <td className="px-2 py-1">
                  <span className="flex items-center justify-end gap-1">
                    <input aria-label={`Días mínimos de ${z.name}`} type="number" min={0} className={cn(adminInputClass, "h-8 w-14 text-right")} value={z.days.min} onChange={(e) => setZone(z.id, { days: { ...z.days, min: Number(e.target.value) || 0 } })} />
                    <span aria-hidden>–</span>
                    <input aria-label={`Días máximos de ${z.name}`} type="number" min={0} className={cn(adminInputClass, "h-8 w-14 text-right")} value={z.days.max} onChange={(e) => setZone(z.id, { days: { ...z.days, max: Number(e.target.value) || 0 } })} />
                  </span>
                </td>
                <td className="px-2 py-1"><Checkbox label={<span className="sr-only">Instalación disponible en {z.name}</span>} checked={z.installation} onCheckedChange={(installation) => setZone(z.id, { installation })} /></td>
                <td className="px-2 py-1 text-right">
                  <IconButton size="sm" label={`Quitar zona ${z.name}`} onClick={() => setV((s) => ({ ...s, zones: s.zones.filter((x) => x.id !== z.id) }))}>
                    <X />
                  </IconButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button size="sm" variant="secondary" className="mt-2" onClick={() => setV((s) => ({ ...s, zones: [...s.zones, { id: uid("zone"), name: "Nueva zona", regions: [], cost: 0, days: { min: 3, max: 6 }, installation: false }] }))}>
        <Plus /> Agregar zona
      </Button>
    </FormPanel>
  );
}

/** Pestaña "Pagos e impuestos": IVA y abono (sincronizados con Precios). */
export function RatesSettings({ db }: { db: Db }) {
  const saved = { tax: String(Math.round(db.settings.taxRate * 1000) / 10), deposit: String(Math.round(db.settings.payments.depositPct * 1000) / 10) };
  const d = useDraft(saved);
  const { v, setV } = d;
  const tax = Number(v.tax);
  const deposit = Number(v.deposit);
  const taxErr = v.tax.trim() === "" || !Number.isFinite(tax) || tax < 0 || tax > 50 ? "Entre 0 y 50 %." : undefined;
  const depErr = v.deposit.trim() === "" || !Number.isFinite(deposit) || deposit < 0 || deposit > 100 ? "Entre 0 y 100 %." : undefined;
  return (
    <div className="space-y-4">
      <FormPanel
        title="Pagos e impuestos"
        description="Valores sincronizados con Precios › Generales. Afectan los cálculos nuevos; los pedidos y cotizaciones existentes conservan sus montos."
        dirty={d.dirty}
        saving={d.saving}
        error={d.error}
        onReset={d.reset}
        onSave={() => {
          if (taxErr || depErr) return;
          void d.run(() => updateRates({ taxRate: tax / 100, depositPct: deposit / 100 }), "Pagos e impuestos actualizados");
        }}
      >
        <div className="grid max-w-xl gap-3 sm:grid-cols-2">
          <Field label="IVA" error={taxErr}>
            {(a) => <Input {...a} type="number" min={0} max={50} step="0.1" suffix="%" className="h-9 text-sm" value={v.tax} onChange={(e) => setV((s) => ({ ...s, tax: e.target.value }))} />}
          </Field>
          <Field label="Abono para trabajos personalizados" error={depErr} help="Se cobra al aprobar cotizaciones y en confección a medida.">
            {(a) => <Input {...a} type="number" min={0} max={100} step="1" suffix="%" className="h-9 text-sm" value={v.deposit} onChange={(e) => setV((s) => ({ ...s, deposit: e.target.value }))} />}
          </Field>
        </div>
      </FormPanel>
      <Notice tone="demo" title="Pagos simulados">
        La demostración no procesa pagos ni guarda datos de tarjetas: el checkout simula la confirmación. Los medios de pago mostrados (crédito, débito, transferencia) son referenciales.
      </Notice>
    </div>
  );
}
