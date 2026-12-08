"use client";

import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface BaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** Oculta visualmente el título (sigue disponible para lectores de pantalla). */
  hideTitle?: boolean;
}

export function Dialog({ open, onOpenChange, title, description, children, footer, className, hideTitle, size = "md" }: BaseProps & { size?: "sm" | "md" | "lg" | "xl" }) {
  const width = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink/40 animate-fade-in" />
        <D.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-md bg-surface shadow-lift animate-rise focus:outline-none",
            width,
            className,
          )}
        >
          <div className={cn("flex items-start justify-between gap-4 border-b border-line px-5 py-4", hideTitle && "sr-only")}>
            <div>
              <D.Title className="text-heading">{title}</D.Title>
              {description ? <D.Description className="mt-1 text-sm text-ink-soft">{description}</D.Description> : <D.Description className="sr-only">{typeof title === "string" ? title : "Diálogo"}</D.Description>}
            </div>
            <D.Close className="-mt-1 -mr-2 rounded-sm p-2 text-ink-soft hover:bg-linen hover:text-ink" aria-label="Cerrar">
              <X className="size-[18px]" />
            </D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** Panel lateral o inferior (cajón). */
export function Sheet({ open, onOpenChange, title, description, children, footer, className, side = "right", hideTitle }: BaseProps & { side?: "right" | "left" | "bottom" }) {
  const pos = {
    right: "inset-y-0 right-0 h-dvh w-[min(26rem,100vw)] animate-slide-in-right",
    left: "inset-y-0 left-0 h-dvh w-[min(22rem,92vw)] animate-slide-in-left",
    bottom: "inset-x-0 bottom-0 max-h-[88dvh] w-full rounded-t-lg animate-slide-in-bottom",
  }[side];
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink/40 animate-fade-in" />
        <D.Content className={cn("fixed z-50 flex flex-col bg-surface shadow-lift focus:outline-none", pos, className)}>
          <div className={cn("flex items-center justify-between gap-4 border-b border-line px-5 py-3.5", hideTitle && "sr-only")}>
            <D.Title className="font-serif text-lg">{title}</D.Title>
            {description ? <D.Description className="sr-only">{description}</D.Description> : <D.Description className="sr-only">{typeof title === "string" ? title : "Panel"}</D.Description>}
            <D.Close className="-mr-2 rounded-sm p-2 text-ink-soft hover:bg-linen hover:text-ink" aria-label="Cerrar">
              <X className="size-[18px]" />
            </D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="border-t border-line px-5 py-3">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** Confirmación simple para acciones destructivas o importantes. */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = "Confirmar", tone = "primary", onConfirm, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: ReactNode; confirmLabel?: string; tone?: "primary" | "danger"; onConfirm: () => void; children?: ReactNode }) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="h-10 cursor-pointer rounded-sm px-4 text-sm text-ink hover:bg-linen" onClick={() => onOpenChange(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className={cn("h-10 cursor-pointer rounded-sm px-4 text-sm font-medium text-white", tone === "danger" ? "bg-danger hover:bg-ink" : "bg-olive-deep hover:bg-ink")}
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      {description && <p className="text-sm text-ink-soft">{description}</p>}
      {children}
    </Dialog>
  );
}
