"use client";

import { BookmarkCheck, BookmarkPlus, Check, Plus } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import type { BoardItem, BoardItemKind } from "@/domain";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Popover } from "@/components/ui/overlay";
import { toast } from "@/components/ui/toast";
import { useDisclosure } from "@/hooks/use-disclosure";
import { cn } from "@/lib/cn";
import { addToBoard, createBoard } from "@/services/boards";
import { useMyBoards } from "./use-boards";

/** Ítem a guardar en un tablero (mismo contrato que `BoardItem`, sin id ni fecha). */
export type BoardItemInput = Omit<BoardItem, "id" | "addedAt"> & { kind: BoardItemKind };

const KIND_NOUN: Record<BoardItemKind, string> = {
  product: "producto",
  fabric: "tela",
  room: "ambiente",
  color: "color",
  note: "nota",
  configuration: "configuración",
  photo: "foto",
};

const sameItem = (a: Omit<BoardItem, "id" | "addedAt">, b: BoardItemInput) =>
  a.kind === b.kind && (b.refId ? a.refId === b.refId && (a.variantId ?? undefined) === (b.variantId ?? undefined) : b.hex ? a.hex === b.hex : a.text === b.text);

/**
 * Guarda un producto, tela, ambiente, color o nota en un tablero de inspiración.
 * Abre un selector con los tableros del cliente (o de invitado) y permite crear uno nuevo.
 *
 * API estable:
 * `<AddToBoardButton item={{ kind, refId?, variantId?, hex?, label?, text? }} className? variant?="icon" | "inline" />`
 */
export function AddToBoardButton({ item, className, variant = "icon", label }: { item: BoardItemInput; className?: string; variant?: "icon" | "inline"; label?: string }) {
  const { open, setOpen, onClose } = useDisclosure();
  const { boards, customerId, hydrated } = useMyBoards();
  const [name, setName] = useState("");
  const inputId = useId();
  const name_ = label ?? item.label ?? KIND_NOUN[item.kind];
  const savedIn = hydrated ? boards.filter((b) => b.items.some((i) => sameItem(i, item))) : [];
  const saved = savedIn.length > 0;

  const notify = (boardId: string, boardName: string, ok: boolean) => {
    if (ok) toast({ title: `Guardado en «${boardName}»`, description: item.label ?? item.text ?? undefined, action: { label: "Ver tablero", href: `/tableros/${boardId}` } });
    else toast({ title: `Ya estaba en «${boardName}»`, tone: "info", action: { label: "Ver tablero", href: `/tableros/${boardId}` } });
  };

  const addTo = (boardId: string, boardName: string) => {
    const ok = addToBoard(boardId, item);
    notify(boardId, boardName, ok);
    onClose();
  };

  const create = (e: FormEvent) => {
    e.preventDefault();
    const board = createBoard({ name: name.trim() || "Mi tablero", customerId });
    const ok = addToBoard(board.id, item);
    notify(board.id, board.name, ok);
    setName("");
    onClose();
  };

  const trigger =
    variant === "icon" ? (
      <button
        type="button"
        onClick={(e) => e.stopPropagation()}
        aria-label={saved ? `${name_}: guardado en tablero. Guardar en otro tablero` : `Guardar ${name_} en un tablero`}
        title={saved ? "Guardado en tablero" : "Guardar en tablero"}
        className={cn("inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-surface/90 text-ink shadow-soft backdrop-blur transition-colors hover:bg-white", className)}
      >
        {saved ? <BookmarkCheck className="size-[17px] text-olive-deep" aria-hidden /> : <BookmarkPlus className="size-[17px]" aria-hidden />}
      </button>
    ) : (
      <button
        type="button"
        onClick={(e) => e.stopPropagation()}
        className={cn("inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-sm border border-line-strong bg-surface px-3.5 text-sm text-ink transition-colors hover:border-ink", className)}
      >
        {saved ? <BookmarkCheck className="size-4 text-olive-deep" aria-hidden /> : <BookmarkPlus className="size-4" aria-hidden />}
        <span>{saved ? "Guardado en tablero" : "Guardar en tablero"}</span>
      </button>
    );

  return (
    <Popover open={open} onOpenChange={setOpen} trigger={trigger} align="end" className="w-[min(20rem,calc(100vw-2rem))] p-0">
      <div onClick={(e) => e.stopPropagation()}>
        <div className="border-b border-line px-4 py-3">
          <p className="text-sm font-medium text-ink">Guardar en tablero</p>
          <p className="mt-0.5 text-[12.5px] text-ink-soft">{customerId ? "Tus tableros de inspiración." : "Sin sesión: se guarda como invitado en este navegador."}</p>
        </div>
        {boards.length > 0 && (
          <ul className="max-h-56 overflow-y-auto py-1" aria-label="Tableros">
            {boards.map((b) => {
              const here = savedIn.some((s) => s.id === b.id);
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => addTo(b.id, b.name)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-linen focus-visible:bg-linen focus-visible:outline-none"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-ink">{b.name}</span>
                      <span className="block text-[12px] text-ink-soft">
                        {b.items.length} {b.items.length === 1 ? "elemento" : "elementos"}
                      </span>
                    </span>
                    {here ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-olive-deep">
                        <Check className="size-3.5" aria-hidden /> Guardado
                      </span>
                    ) : (
                      <Plus className="size-4 shrink-0 text-ink-soft" aria-hidden />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <form onSubmit={create} className="border-t border-line px-4 py-3">
          <label htmlFor={inputId} className="mb-1.5 block text-[13px] font-medium text-ink">
            {boards.length ? "O crea un tablero nuevo" : "Crea tu primer tablero"}
          </label>
          <div className="flex gap-2">
            <Input id={inputId} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Living nuevo" maxLength={60} className="h-9 text-sm" />
            <Button type="submit" size="sm" className="h-9">
              Crear
            </Button>
          </div>
        </form>
      </div>
    </Popover>
  );
}
