"use client";

import Link from "next/link";
import { LayoutGrid, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { InspirationBoard } from "@/domain";
import { PageHeader } from "@/components/layout/page-header";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState, Notice, Skeleton } from "@/components/ui/feedback";
import { Menu } from "@/components/ui/overlay";
import { toast } from "@/components/ui/toast";
import { useDb } from "@/hooks/use-store";
import { formatDate, plural } from "@/lib/format";
import { adoptGuestBoards } from "@/services/account";
import { createBoard, deleteBoard, renameBoard } from "@/services/boards";
import { BoardFormDialog } from "./board-dialogs";
import { BoardItemTile } from "./board-item-tile";
import { useMyBoards } from "./use-boards";

export function BoardsPage() {
  const db = useDb();
  const { boards, guestBoards, customerId, hydrated } = useMyBoards();
  const [form, setForm] = useState<InspirationBoard | "new" | null>(null);
  const [removing, setRemoving] = useState<InspirationBoard | null>(null);

  return (
    <div className="container-page pb-20">
      <PageHeader
        eyebrow="Inspiración"
        title="Mis tableros"
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Tableros" }]}
        description="Reúne productos, telas, ambientes, colores y notas para planificar cada espacio. Verás un subtotal referencial y podrás pasar los productos al carro."
        actions={
          <Button onClick={() => setForm("new")}>
            <Plus aria-hidden /> Nuevo tablero
          </Button>
        }
      />
      {!hydrated ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/3] w-full" />
          ))}
        </div>
      ) : (
        <>
          {!customerId && (
            <Notice tone="info" className="mb-6">
              Estás usando tableros de invitado: se guardan solo en este navegador.{" "}
              <Link href="/mi-cuenta" className="text-olive-deep underline underline-offset-4">
                Ingresa (simulado)
              </Link>{" "}
              para asociarlos a tu cuenta.
            </Notice>
          )}
          {customerId && guestBoards.length > 0 && (
            <Notice
              tone="info"
              className="mb-6"
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const n = adoptGuestBoards(customerId);
                    toast({ title: `${plural(n, "tablero")} ${n === 1 ? "asociado" : "asociados"} a tu cuenta` });
                  }}
                >
                  Pasar a mi cuenta
                </Button>
              }
            >
              Tienes {plural(guestBoards.length, "tablero")} creados como invitado en este navegador.
            </Notice>
          )}
          {boards.length === 0 ? (
            <EmptyState
              icon={<LayoutGrid />}
              title="Crea tu primer tablero"
              description="Guarda ideas desde las fichas de producto, telas y ambientes con el botón «Guardar en tablero», o crea uno vacío y agrega colores y notas."
              action={
                <>
                  <Button onClick={() => setForm("new")}>Crear tablero</Button>
                  <Link href="/ambientes" className="inline-flex h-10 items-center px-4 text-sm text-olive-deep underline underline-offset-4">
                    Explorar ambientes
                  </Link>
                </>
              }
            />
          ) : (
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {boards.map((b) => (
                <li key={b.id} className="group relative">
                  <Link href={`/tableros/${b.id}`} className="block" aria-label={`Abrir tablero ${b.name}`}>
                    <div className="grid aspect-[4/3] grid-cols-3 grid-rows-2 gap-1 overflow-hidden rounded-md bg-linen">
                      {b.items.length === 0 ? (
                        <div className="col-span-3 row-span-2 flex items-center justify-center text-sm text-ink-soft">Tablero vacío</div>
                      ) : (
                        b.items.slice(0, 4).map((item, i) => <BoardItemTile key={item.id} db={db} item={item} compact={i > 0} className={i === 0 ? "col-span-2 row-span-2 h-full w-full" : "h-full w-full"} />)
                      )}
                    </div>
                  </Link>
                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/tableros/${b.id}`} className="font-serif text-lg text-ink hover:text-olive-deep">
                        {b.name}
                      </Link>
                      {b.description && <p className="truncate text-[13px] text-ink-soft">{b.description}</p>}
                      <p className="mt-0.5 text-[12.5px] text-ink-faint">
                        {plural(b.items.length, "elemento")} · actualizado el {formatDate(b.updatedAt)}
                      </p>
                    </div>
                    <Menu
                      label={`Acciones de ${b.name}`}
                      trigger={
                        <IconButton label={`Acciones de ${b.name}`} size="sm">
                          <MoreHorizontal />
                        </IconButton>
                      }
                      items={[
                        { label: "Renombrar", icon: <Pencil />, onSelect: () => setForm(b) },
                        { label: "Eliminar", icon: <Trash2 />, danger: true, onSelect: () => setRemoving(b) },
                      ]}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <BoardFormDialog
        open={form != null}
        onOpenChange={(o) => !o && setForm(null)}
        board={form && form !== "new" ? form : undefined}
        onSubmit={(v) => {
          if (form && form !== "new") {
            renameBoard(form.id, v.name, v.description);
            toast({ title: "Tablero actualizado", description: v.name });
          } else {
            const b = createBoard({ name: v.name, description: v.description, customerId });
            toast({ title: "Tablero creado", description: b.name, action: { label: "Abrir tablero", href: `/tableros/${b.id}` } });
          }
          setForm(null);
        }}
      />
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="¿Eliminar el tablero?"
        description={removing ? `«${removing.name}» y sus ${plural(removing.items.length, "elemento")} se eliminarán de este navegador.` : undefined}
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={() => {
          if (removing) {
            deleteBoard(removing.id);
            toast.info("Tablero eliminado", removing.name);
          }
        }}
      />
    </div>
  );
}
