"use client";

import { useState } from "react";
import type { InspirationBoard } from "@/domain";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";

/** Crear o renombrar un tablero. */
export function BoardFormDialog({ open, onOpenChange, board, onSubmit }: { open: boolean; onOpenChange: (o: boolean) => void; board?: InspirationBoard; onSubmit: (v: { name: string; description: string }) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={board ? "Renombrar tablero" : "Nuevo tablero"} size="sm">
      {open && <BoardForm key={board?.id ?? "new"} board={board} onCancel={() => onOpenChange(false)} onSubmit={onSubmit} />}
    </Dialog>
  );
}

function BoardForm({ board, onCancel, onSubmit }: { board?: InspirationBoard; onCancel: () => void; onSubmit: (v: { name: string; description: string }) => void }) {
  const [name, setName] = useState(board?.name ?? "");
  const [description, setDescription] = useState(board?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length < 2) return setError("Ponle un nombre de al menos 2 caracteres.");
        onSubmit({ name: name.trim(), description: description.trim() });
      }}
    >
      <Field label="Nombre" error={error ?? undefined}>
        {(a) => <Input {...a} autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Dormitorio principal" />}
      </Field>
      <Field label="Descripción" optional>
        {(a) => <Textarea {...a} rows={2} maxLength={160} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ej.: Lino, terracota y luz filtrada." />}
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">{board ? "Guardar" : "Crear tablero"}</Button>
      </div>
    </form>
  );
}
