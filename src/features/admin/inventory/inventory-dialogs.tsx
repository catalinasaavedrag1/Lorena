"use client";

import { useState } from "react";
import type { FabricRoll } from "@/domain";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { Dialog, Sheet } from "@/components/ui/dialog";
import { Badge, Notice } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useDb } from "@/hooks/use-store";
import { formatDate, formatMeters } from "@/lib/format";
import { variantLabel } from "@/services/catalog";
import { variantStock } from "@/services/inventory";
import { addFabricRoll, adjustProductStock, adjustRoll, markAsRemnant, registerRemnant, releaseReservation, removeEmptyRoll, setReorderPoint } from "@/services/admin/inventory";
import { useActingStaff } from "../production/staff";
import { NumInput } from "../quotes/fields";

const REASONS = ["Conteo físico", "Ingreso de mercadería", "Merma o daño", "Devolución de cliente", "Corrección de registro", "Otro"];

/** Ajuste de stock (unidades) de una variante de producto. */
export function ProductStockDialog({ target, onClose }: { target: { productId: string; variantId: string } | null; onClose: () => void }) {
  const db = useDb();
  const product = target ? db.products.find((p) => p.id === target.productId) : undefined;
  const variant = product?.variants.find((v) => v.id === target?.variantId);
  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()} title="Ajustar stock (unidades)" description={product && variant ? `${product.name}${variantLabel(db, product, variant) ? ` · ${variantLabel(db, product, variant)}` : ""} · SKU ${variant.sku}` : undefined}>
      {product && variant && <ProductStockForm key={variant.id} productId={product.id} variantId={variant.id} stock={variant.stock} reorderPoint={variant.reorderPoint} madeToOrder={!!variant.madeToOrder} onDone={onClose} />}
    </Dialog>
  );
}

export function ProductStockForm({ productId, variantId, stock, reorderPoint, madeToOrder, onDone }: { productId: string; variantId: string; stock: number; reorderPoint: number; madeToOrder: boolean; onDone: () => void }) {
  const staff = useActingStaff();
  const [mode, setMode] = useState<"set" | "delta">("delta");
  const [value, setValue] = useState(0);
  const [reason, setReason] = useState(REASONS[0]!);
  const [detail, setDetail] = useState("");
  const [reorder, setReorder] = useState(reorderPoint);
  const [error, setError] = useState<string>();
  const next = mode === "set" ? value : stock + value;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (reorder !== reorderPoint) {
          const r = setReorderPoint(productId, variantId, reorder);
          if (!r.ok) return setError(r.error);
        }
        if (next !== stock) {
          const r = adjustProductStock(productId, variantId, next, `${reason}${detail.trim() ? `: ${detail.trim()}` : ""}`, staff.name);
          if (!r.ok) return setError(r.error);
        }
        toast({ title: "Inventario actualizado", description: next !== stock ? `Stock: ${stock} → ${next} un` : "Punto de reorden actualizado." });
        onDone();
      }}
    >
      {madeToOrder && <Notice tone="info">Esta variante se fabrica bajo pedido: el stock no limita la venta.</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          Stock actual: <strong className="tabular-nums">{stock} un</strong>
        </p>
        <Segmented
          label="Tipo de ajuste"
          value={mode}
          onChange={(m) => {
            setMode(m as "set" | "delta");
            setValue(m === "set" ? stock : 0);
          }}
          options={[
            { value: "delta", label: "Sumar / restar" },
            { value: "set", label: "Fijar cantidad" },
          ]}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={mode === "set" ? "Nuevo stock (un)" : "Cambio (un, negativo para restar)"} error={error && next < 0 ? "El stock no puede quedar negativo." : undefined}>
          {(p) => <NumInput {...p} value={value} onChange={(n) => setValue(Math.round(n))} suffix="un" />}
        </Field>
        <Field label="Punto de reorden (un)" help="Bajo este número se genera una alerta.">
          {(p) => <NumInput {...p} value={reorder} min={0} onChange={(n) => setReorder(Math.round(n))} suffix="un" />}
        </Field>
        <Field label="Motivo">
          {(p) => (
            <Select {...p} value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Detalle" optional>
          {(p) => <Input {...p} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Ej.: guía 4512, 2 unidades con defecto" />}
        </Field>
      </div>
      <p className="text-sm" aria-live="polite">
        Resultado: <strong className="tabular-nums">{stock} → {next} un</strong>
      </p>
      {error && (
        <p className="text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-line pt-3">
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={next === stock && reorder === reorderPoint}>
          Guardar ajuste
        </Button>
      </div>
    </form>
  );
}

/** Rollos, retazos y reservas de un color de tela (metros). */
export function FabricStockSheet({ target, onClose }: { target: { fabricId: string; variantId: string } | null; onClose: () => void }) {
  const db = useDb();
  const fabric = target ? db.fabrics.find((f) => f.id === target.fabricId) : undefined;
  const variant = fabric?.variants.find((v) => v.id === target?.variantId);
  return (
    <Sheet open={!!target} onOpenChange={(o) => !o && onClose()} title={fabric && variant ? `${fabric.name} · ${variant.name}` : "Tela"} description="Rollos, retazos y reservas (metros)" className="sm:w-[32rem]">
      {fabric && variant && <FabricStockPanel key={variant.id} fabricId={fabric.id} variantId={variant.id} />}
    </Sheet>
  );
}

function FabricStockPanel({ fabricId, variantId }: { fabricId: string; variantId: string }) {
  const db = useDb();
  const staff = useActingStaff();
  const fabric = db.fabrics.find((f) => f.id === fabricId)!;
  const stock = variantStock(db, variantId);
  const rolls = db.fabricRolls.filter((r) => r.variantId === variantId).sort((a, b) => Number(a.isRemnant) - Number(b.isRemnant) || b.remainingM - a.remainingM);
  const reservations = db.reservations.filter((r) => r.variantId === variantId);
  const [mode, setMode] = useState<"rollo" | "retazo">("rollo");
  const [length, setLength] = useState(30);
  const [lot, setLot] = useState("");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();

  return (
    <div className="space-y-6 px-5 py-4">
      <dl className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-sm bg-linen/60 p-2">
          <dt className="text-[11.5px] text-ink-soft">Físico</dt>
          <dd className="text-[15px] font-medium tabular-nums">{formatMeters(stock.total)}</dd>
        </div>
        <div className="rounded-sm bg-linen/60 p-2">
          <dt className="text-[11.5px] text-ink-soft">Reservado</dt>
          <dd className="text-[15px] font-medium tabular-nums">{formatMeters(stock.reserved)}</dd>
        </div>
        <div className="rounded-sm bg-olive-soft/60 p-2">
          <dt className="text-[11.5px] text-ink-soft">Disponible</dt>
          <dd className="text-[15px] font-medium tabular-nums">{formatMeters(stock.available)}</dd>
        </div>
      </dl>
      {stock.reserved > stock.total && (
        <Notice tone="warning" title="Reservas sobre el stock físico">
          Faltan {formatMeters(Math.round((stock.reserved - stock.total) * 10) / 10)} para cubrir las reservas. Ingresa un rollo o revisa las reservas.
        </Notice>
      )}
      <p className="text-[12.5px] text-ink-soft">
        Disponible = metros en rollos y retazos − metros reservados. Punto de reorden: {formatMeters(fabric.reorderPointM)}. Ancho de rollo: {fabric.rollWidthCm} cm.
      </p>

      <section aria-labelledby="rolls-title">
        <h3 id="rolls-title" className="mb-2 font-sans text-[13.5px] font-semibold">
          Rollos y retazos ({rolls.length})
        </h3>
        {rolls.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {rolls.map((r) => (
              <RollRow key={r.id} roll={r} staffName={staff.name} />
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-ink-soft">No hay rollos de este color.</p>
        )}
      </section>

      <section aria-labelledby="add-roll" className="rounded-md border border-line p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 id="add-roll" className="font-sans text-[13.5px] font-semibold">
            Ingresar
          </h3>
          <Segmented
            label="Tipo de ingreso"
            value={mode}
            onChange={(m) => {
              setMode(m as "rollo" | "retazo");
              setLength(m === "rollo" ? 30 : 1.5);
              setError(undefined);
            }}
            options={[
              { value: "rollo", label: "Rollo" },
              { value: "retazo", label: "Retazo" },
            ]}
          />
        </div>
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const input = { fabricId, variantId, lengthM: length, lot, location };
            const r = mode === "rollo" ? addFabricRoll(input, staff.name) : registerRemnant({ ...input, note }, staff.name);
            if (!r.ok) return setError(r.error);
            setError(undefined);
            setLot("");
            setNote("");
            toast({ title: mode === "rollo" ? "Rollo ingresado" : "Retazo registrado", description: `${formatMeters(length)} de ${fabric.name}.` });
          }}
        >
          <Field label="Largo (m)" error={error}>
            {(p) => <NumInput {...p} value={length} min={0} onChange={setLength} suffix="m" />}
          </Field>
          {mode === "rollo" ? (
            <Field label="Lote" optional>
              {(p) => <Input {...p} value={lot} onChange={(e) => setLot(e.target.value)} placeholder="Ej.: L-2412" />}
            </Field>
          ) : (
            <Field label="Nota" optional>
              {(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: sobrante de OT-0458" />}
            </Field>
          )}
          <Field label="Ubicación" optional className="sm:col-span-2">
            {(p) => <Input {...p} value={location} onChange={(e) => setLocation(e.target.value)} placeholder={mode === "rollo" ? "Bodega · estante B2" : "Estante de retazos"} />}
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" size="sm">
              {mode === "rollo" ? "Agregar rollo" : "Registrar retazo"}
            </Button>
          </div>
        </form>
      </section>

      <section aria-labelledby="res-title">
        <h3 id="res-title" className="mb-2 font-sans text-[13.5px] font-semibold">
          Reservas ({reservations.length})
        </h3>
        {reservations.length ? (
          <ul className="space-y-1.5 text-[13px]">
            {reservations.map((r) => (
              <li key={r.id} className="flex justify-between gap-2">
                <span>{r.note}</span>
                <span className="tabular-nums">{formatMeters(r.meters)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-ink-soft">Sin reservas para este color.</p>
        )}
      </section>
    </div>
  );
}

function RollRow({ roll, staffName }: { roll: FabricRoll; staffName: string }) {
  const [editing, setEditing] = useState(false);
  const [meters, setMeters] = useState(roll.remainingM);
  const [reason, setReason] = useState(REASONS[0]!);
  const [error, setError] = useState<string>();
  const pct = roll.lengthM ? Math.min(100, Math.round((roll.remainingM / roll.lengthM) * 100)) : 0;
  return (
    <li className="py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium">
            {roll.isRemnant ? "Retazo" : `Rollo ${roll.lot}`}
            {roll.isRemnant && <Badge tone="olive">Retazo</Badge>}
            {roll.remainingM === 0 && <Badge tone="danger">Agotado</Badge>}
          </p>
          <p className="text-[12px] text-ink-soft">
            {roll.location} · ingresó {formatDate(roll.receivedAt)}
          </p>
          <div className="mt-1 flex items-center gap-2 text-[12px] tabular-nums">
            <span className="h-1.5 w-24 overflow-hidden rounded-full bg-linen" aria-hidden>
              <span className="block h-full bg-olive-deep" style={{ width: `${pct}%` }} />
            </span>
            {formatMeters(roll.remainingM)} de {formatMeters(roll.lengthM)}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
            Ajustar
          </Button>
          {!roll.isRemnant && roll.remainingM > 0 && roll.remainingM < 5 && (
            <Button size="sm" variant="ghost" onClick={() => markAsRemnant(roll.id, staffName)}>
              Pasar a retazo
            </Button>
          )}
          {roll.remainingM === 0 && (
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => removeEmptyRoll(roll.id)}>
              Retirar
            </Button>
          )}
        </div>
      </div>
      {editing && (
        <form
          className="mt-2 grid gap-2 rounded-sm bg-linen/50 p-2.5 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const r = adjustRoll(roll.id, meters, reason, staffName);
            if (!r.ok) return setError(r.error);
            setEditing(false);
            setError(undefined);
            toast({ title: "Metros ajustados", description: `${formatMeters(roll.remainingM)} → ${formatMeters(meters)}` });
          }}
        >
          <Field label="Metros restantes" error={error}>
            {(p) => <NumInput {...p} value={meters} min={0} onChange={setMeters} suffix="m" />}
          </Field>
          <Field label="Motivo">
            {(p) => (
              <Select {...p} value={reason} onChange={(e) => setReason(e.target.value)}>
                {REASONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" size="sm" className="h-10">
            Guardar
          </Button>
        </form>
      )}
    </li>
  );
}

/** Liberar una reserva con motivo. */
export function ReleaseReservationDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const db = useDb();
  const staff = useActingStaff();
  const [reason, setReason] = useState("");
  const res = id ? db.reservations.find((r) => r.id === id) : undefined;
  const fabric = res ? db.fabrics.find((f) => f.id === res.fabricId) : undefined;
  return (
    <Dialog
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      title="Liberar reserva"
      size="sm"
      description={res ? `${formatMeters(res.meters)} de ${fabric?.name ?? "tela"} volverán a estar disponibles.` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (!id) return;
              const r = releaseReservation(id, reason, staff.name);
              if (r.ok) toast({ title: "Reserva liberada" });
              else toast.error("No se pudo liberar", r.error);
              setReason("");
              onClose();
            }}
          >
            Liberar reserva
          </Button>
        </>
      }
    >
      <Field label="Motivo" optional>
        {(p) => <Input {...p} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej.: cliente cambió de tela" />}
      </Field>
    </Dialog>
  );
}
