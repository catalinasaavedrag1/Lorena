"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Palette, Pencil, Printer, Share2, ShoppingBag, StickyNote, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useState, type FormEvent } from "react";
import type { BoardItem, Db } from "@/domain";
import { PageHeader } from "@/components/layout/page-header";
import { Button, IconButton, buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { DemoNotice, EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { Field, Input, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useDb, useHydrated, useSession } from "@/hooks/use-store";
import { useDisclosure } from "@/hooks/use-disclosure";
import { formatCLP, plural } from "@/lib/format";
import { addProductToCart } from "@/services/cart";
import { displayPrice, productById, productVariantAvailability } from "@/services/catalog";
import { fabricById } from "@/services/fabrics";
import { addToBoard, boardById, boardSubtotal, deleteBoard, moveBoardItem, removeFromBoard, renameBoard } from "@/services/boards";
import { PrintStyles } from "@/features/account/print-styles";
import { BoardFormDialog } from "./board-dialogs";
import { BoardItemTile, describeBoardItem } from "./board-item-tile";
import { normalizeHex } from "./color";

function itemPrice(db: Db, item: BoardItem): string | null {
  if (item.kind === "product") {
    const p = productById(db, item.refId);
    if (!p) return null;
    const v = p.variants.find((x) => x.id === item.variantId);
    if (v && p.priceMode === "fixed") return formatCLP(v.price);
    const d = displayPrice(p);
    return d.amount ? `${d.prefix ? `${d.prefix} ` : ""}${formatCLP(d.amount)}${d.note ? ` · ${d.note.toLowerCase()}` : ""}` : d.note;
  }
  if (item.kind === "fabric") {
    const f = fabricById(db, item.refId);
    return f ? `${formatCLP(f.pricePerMeter)} / m` : null;
  }
  return null;
}

/** Productos del tablero que se pueden agregar directo al carro (precio fijo, compra directa). */
export function boardCartCandidates(db: Db, items: BoardItem[]) {
  return items.flatMap((item) => {
    if (item.kind !== "product") return [];
    const p = productById(db, item.refId);
    if (!p || !p.active || p.commerceMode !== "direct" || p.priceMode !== "fixed") return [];
    const v = p.variants.find((x) => x.id === item.variantId) ?? p.variants.find((x) => productVariantAvailability(p, x) !== "out_of_stock") ?? p.variants[0];
    return v ? [{ item, product: p, variantId: v.id }] : [];
  });
}

/** Agrega al carro los productos con precio fijo de un tablero. */
export function addBoardProductsToCart(db: Db, items: BoardItem[]) {
  const added: string[] = [];
  const failed: string[] = [];
  for (const c of boardCartCandidates(db, items)) {
    const r = addProductToCart(c.product.id, c.variantId, 1);
    if (r.ok) added.push(c.product.name);
    else failed.push(`${c.product.name}: ${r.error}`);
  }
  return { added, failed };
}

export function BoardView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const db = useDb();
  const hydrated = useHydrated();
  const router = useRouter();
  const customerId = useSession((s) => s.customerId);
  const board = boardById(db, id);
  const rename = useDisclosure();
  const remove = useDisclosure();
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [color, setColor] = useState({ hex: "#B5654A", label: "" });
  const [colorError, setColorError] = useState<string | null>(null);

  if (!hydrated) return <PageSkeleton rows={1} />;
  if (!board || (board.customerId && board.customerId !== customerId))
    return (
      <div className="container-page">
        <EmptyState
          title={board ? "Este tablero pertenece a otra cuenta" : "No encontramos este tablero"}
          description={board ? "Ingresa con la cuenta que lo creó. (Restricción visual de la demo, no es seguridad real.)" : "Puede que se haya eliminado o que los datos de la demostración se hayan restablecido."}
          action={
            <Link href="/tableros" className={buttonClass("secondary")}>
              Ver mis tableros
            </Link>
          }
        />
      </div>
    );

  const subtotal = boardSubtotal(db, board);
  const candidates = boardCartCandidates(db, board.items);
  const colors = board.items.filter((i) => i.kind === "color" && i.hex);
  const fabrics = board.items.filter((i) => i.kind === "fabric").length;

  const move = (item: BoardItem, index: number, dir: -1 | 1) => {
    moveBoardItem(board.id, item.id, dir);
    setStatus(`${describeBoardItem(db, item).title} movido a la posición ${index + 1 + dir} de ${board.items.length}.`);
  };

  const addNote = (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    addToBoard(board.id, { kind: "note", text: note.trim() });
    setNote("");
    toast({ title: "Nota agregada" });
  };

  const addColor = (e: FormEvent) => {
    e.preventDefault();
    const hex = normalizeHex(color.hex);
    if (!hex) return setColorError("Usa un código como #B5654A.");
    setColorError(null);
    const ok = addToBoard(board.id, { kind: "color", hex, label: color.label.trim() || hex });
    if (ok) toast({ title: "Color agregado", description: color.label.trim() || hex });
    else toast.info("Ese color ya está en el tablero");
    setColor((c) => ({ ...c, label: "" }));
  };

  return (
    <div className="container-page pb-20" data-print-root>
      <PrintStyles />
      <PageHeader
        eyebrow="Tablero de inspiración"
        title={board.name}
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Tableros", href: "/tableros" }, { label: board.name }]}
        description={board.description || undefined}
        actions={
          <div className="flex flex-wrap gap-1 print:hidden">
            <Button variant="ghost" size="sm" onClick={rename.onOpen}>
              <Pencil aria-hidden /> Renombrar
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                const url = window.location.href;
                try {
                  await navigator.clipboard?.writeText(url);
                  toast({ title: "Enlace copiado (simulado)", description: "El tablero vive en este navegador: quien abra el enlace en otro equipo no lo verá." });
                } catch {
                  toast.info("Compartir es simulado", "Los tableros se guardan solo en este navegador.");
                }
              }}
            >
              <Share2 aria-hidden /> Compartir
            </Button>
            <Button variant="ghost" size="sm" onClick={() => window.print()}>
              <Printer aria-hidden /> Imprimir
            </Button>
            <Button variant="ghost" size="sm" className="text-danger" onClick={remove.onOpen}>
              <Trash2 aria-hidden /> Eliminar
            </Button>
          </div>
        }
      />
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          {board.items.length === 0 ? (
            <EmptyState
              title="Tu tablero está vacío"
              description="Guarda productos, telas y ambientes con el botón «Guardar en tablero», o agrega colores y notas desde el panel."
              action={
                <>
                  <Link href="/ambientes" className={buttonClass("secondary")}>
                    Ver ambientes
                  </Link>
                  <Link href="/telas" className={buttonClass("secondary")}>
                    Ver telas
                  </Link>
                </>
              }
            />
          ) : (
            <ol className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4 print:grid-cols-4" aria-label={`Elementos del tablero ${board.name}`}>
              {board.items.map((item, i) => {
                const info = describeBoardItem(db, item);
                const price = itemPrice(db, item);
                return (
                  <li key={item.id} className="group flex flex-col">
                    <div className="relative">
                      <BoardItemTile db={db} item={item} className="aspect-square w-full rounded-sm" />
                      <IconButton label={`Quitar ${info.title} del tablero`} size="sm" tone="solid" className="absolute top-2 right-2 size-8 rounded-full print:hidden" onClick={() => {
                        removeFromBoard(board.id, item.id);
                        toast.info("Quitado del tablero", info.title);
                      }}>
                        <X />
                      </IconButton>
                    </div>
                    <p className="mt-2 text-[11px] tracking-wider text-ink-soft uppercase">{info.kindLabel}</p>
                    {item.kind === "note" ? null : info.href ? (
                      <Link href={info.href} className="text-sm leading-snug text-ink hover:text-olive-deep">
                        {info.title}
                      </Link>
                    ) : (
                      <p className="text-sm leading-snug text-ink">{info.title}</p>
                    )}
                    {price && <p className="mt-0.5 text-[13px] text-ink-soft tabular-nums">{price}</p>}
                    <div className="mt-auto flex items-center gap-1 pt-2 print:hidden" role="group" aria-label={`Ordenar ${info.title}`}>
                      <IconButton label={`Mover ${info.title} antes`} size="sm" tone="outline" disabled={i === 0} onClick={() => move(item, i, -1)}>
                        <ArrowLeft />
                      </IconButton>
                      <IconButton label={`Mover ${info.title} después`} size="sm" tone="outline" disabled={i === board.items.length - 1} onClick={() => move(item, i, 1)}>
                        <ArrowRight />
                      </IconButton>
                      <span className="ml-1 text-[12px] text-ink-faint tabular-nums">{i + 1}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <aside className="space-y-8 lg:sticky lg:top-40 lg:self-start">
          <section aria-labelledby="subtotal-title" className="rounded-md bg-linen/60 p-4">
            <h2 id="subtotal-title" className="font-serif text-lg">
              Subtotal referencial
            </h2>
            <p className="mt-2 font-serif text-3xl text-ink tabular-nums">{formatCLP(subtotal.total)}</p>
            <p className="mt-1 text-[13px] leading-snug text-ink-soft">
              Suma {plural(subtotal.priced, "elemento")} con precio.{fabrics > 0 && " Las telas se suman por 1 metro."} Productos a medida y servicios por cotización no se incluyen.
            </p>
            <Button
              className="mt-4 print:hidden"
              block
              disabled={candidates.length === 0}
              onClick={() => {
                const r = addBoardProductsToCart(db, board.items);
                if (r.added.length)
                  toast({
                    title: `${plural(r.added.length, "producto")} al carro`,
                    description: r.failed.length ? `No se agregaron: ${r.failed.join("; ")}` : r.added.join(", "),
                    action: { label: "Ver carro", href: "/carrito" },
                  });
                else toast.error("No pudimos agregar productos", r.failed.join("; "));
              }}
            >
              <ShoppingBag aria-hidden /> Agregar productos al carro
            </Button>
            <p className="mt-2 text-[12px] text-ink-soft">{candidates.length ? `${plural(candidates.length, "producto")} con precio fijo, 1 unidad de cada uno.` : "No hay productos de compra directa en este tablero."}</p>
          </section>

          {colors.length > 0 && (
            <section aria-labelledby="paleta-title">
              <h2 id="paleta-title" className="mb-2 text-[13px] font-medium text-ink">
                Paleta del tablero
              </h2>
              <div className="flex h-10 overflow-hidden rounded-sm">
                {colors.map((c) => (
                  <span key={c.id} className="flex-1" style={{ background: c.hex }} title={c.label} />
                ))}
              </div>
            </section>
          )}

          <section aria-labelledby="nota-title" className="print:hidden">
            <h2 id="nota-title" className="mb-2 flex items-center gap-2 text-[13px] font-medium text-ink">
              <StickyNote className="size-4" aria-hidden /> Agregar nota
            </h2>
            <form onSubmit={addNote} className="space-y-2">
              <Field label="Texto de la nota" className="[&>label]:sr-only">
                {(a) => <Textarea {...a} rows={2} maxLength={280} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: medir de nuevo la ventana" />}
              </Field>
              <Button type="submit" variant="secondary" size="sm" disabled={!note.trim()}>
                Agregar nota
              </Button>
            </form>
          </section>

          <section aria-labelledby="color-title" className="print:hidden">
            <h2 id="color-title" className="mb-2 flex items-center gap-2 text-[13px] font-medium text-ink">
              <Palette className="size-4" aria-hidden /> Agregar color
            </h2>
            <form onSubmit={addColor} className="space-y-2">
              <div className="flex items-end gap-2">
                <label className="relative size-10 shrink-0 cursor-pointer overflow-hidden rounded-sm border border-line-strong" style={{ background: normalizeHex(color.hex) ?? "transparent" }}>
                  <span className="sr-only">Elegir color</span>
                  <input type="color" value={normalizeHex(color.hex) ?? "#B5654A"} onChange={(e) => setColor((c) => ({ ...c, hex: e.target.value.toUpperCase() }))} className="absolute inset-0 cursor-pointer opacity-0" />
                </label>
                <Field label="Código" error={colorError ?? undefined} className="w-28">
                  {(a) => <Input {...a} value={color.hex} onChange={(e) => setColor((c) => ({ ...c, hex: e.target.value }))} className="h-10 text-sm" />}
                </Field>
                <Field label="Nombre" optional className="min-w-0 flex-1">
                  {(a) => <Input {...a} value={color.label} maxLength={30} onChange={(e) => setColor((c) => ({ ...c, label: e.target.value }))} placeholder="Terracota" className="h-10 text-sm" />}
                </Field>
              </div>
              <Button type="submit" variant="secondary" size="sm">
                Agregar color
              </Button>
            </form>
          </section>
          <DemoNotice className="print:hidden">Los tableros se guardan en este navegador. Compartir e imprimir son simulados: no se publica nada en internet.</DemoNotice>
        </aside>
      </div>

      <BoardFormDialog
        open={rename.open}
        onOpenChange={rename.setOpen}
        board={board}
        onSubmit={(v) => {
          renameBoard(board.id, v.name, v.description);
          rename.onClose();
          toast({ title: "Tablero actualizado" });
        }}
      />
      <ConfirmDialog
        open={remove.open}
        onOpenChange={remove.setOpen}
        title="¿Eliminar el tablero?"
        description={`«${board.name}» se eliminará de este navegador.`}
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={() => {
          deleteBoard(board.id);
          toast.info("Tablero eliminado", board.name);
          router.push("/tableros");
        }}
      />
    </div>
  );
}
