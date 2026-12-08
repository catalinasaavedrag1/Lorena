"use client";

import { useState } from "react";
import type { MeasurementData } from "@/domain";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { saveMeasurement } from "@/services/customers";

/** Guarda las medidas actuales en el perfil del cliente (Mi cuenta → Medidas). */
export function SaveMeasurementDialog({ open, onOpenChange, customerId, data, defaultName, defaultRoom }: { open: boolean; onOpenChange: (o: boolean) => void; customerId: string; data: MeasurementData | null; defaultName: string; defaultRoom: string }) {
  const [name, setName] = useState(defaultName);
  const [room, setRoom] = useState(defaultRoom);
  const [error, setError] = useState<string>();
  const save = () => {
    if (!data) return;
    if (name.trim().length < 2) {
      setError("Ponle un nombre para reconocerlas.");
      document.getElementById("msr-name")?.focus();
      return;
    }
    saveMeasurement({ customerId, name: name.trim(), room: room.trim() || "Sin ambiente", data });
    toast({ title: "Medidas guardadas", description: `${name.trim()} quedó en Mi cuenta.`, action: { label: "Ver mis medidas", href: "/mi-cuenta/medidas" } });
    onOpenChange(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Guardar medidas"
      description="Podrás reutilizarlas en otros configuradores o al solicitar una visita."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={!data}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <Field label="Nombre" error={error} id="msr-name">
          {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Ventana del living" />}
        </Field>
        <Field label="Ambiente" optional id="msr-room">
          {(p) => <Input {...p} value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Ej.: Living" />}
        </Field>
      </div>
    </Dialog>
  );
}
