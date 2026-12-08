"use client";

import { Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";

/**
 * Botón de eliminar con confirmación.
 * - `itemName`: nombre de lo que se elimina (aparece en el título).
 * - `onConfirm`: acción a ejecutar al confirmar.
 * - `variant`: "icon" (botón de icono, por defecto), "button" o "link".
 * - `description`: consecuencias (p. ej. "Los productos quedarán sin categoría").
 * - `disabled` + `disabledReason`: impide eliminar y explica por qué.
 */
export function ConfirmDelete({
  itemName,
  onConfirm,
  variant = "icon",
  label = "Eliminar",
  description,
  confirmLabel = "Eliminar",
  disabled,
  disabledReason,
  size = "sm",
}: {
  itemName: string;
  onConfirm: () => void;
  variant?: "icon" | "button" | "link";
  label?: string;
  description?: ReactNode;
  confirmLabel?: string;
  disabled?: boolean;
  disabledReason?: string;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const trigger =
    variant === "icon" ? (
      <IconButton label={disabled && disabledReason ? disabledReason : `${label} ${itemName}`} size={size} onClick={() => setOpen(true)} disabled={disabled} className="text-ink-soft hover:text-danger">
        <Trash2 />
      </IconButton>
    ) : variant === "link" ? (
      <button type="button" onClick={() => setOpen(true)} disabled={disabled} title={disabled ? disabledReason : undefined} className="cursor-pointer text-[13px] text-danger underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50">
        {label}
      </button>
    ) : (
      <Button variant="secondary" size={size} onClick={() => setOpen(true)} disabled={disabled} title={disabled ? disabledReason : undefined} className="text-danger hover:border-danger">
        <Trash2 /> {label}
      </Button>
    );
  return (
    <>
      {trigger}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`¿Eliminar ${itemName}?`}
        description={description ?? "Esta acción no se puede deshacer (los datos demostrativos se pueden restablecer desde Configuración)."}
        confirmLabel={confirmLabel}
        tone="danger"
        onConfirm={onConfirm}
      />
    </>
  );
}
