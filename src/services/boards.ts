/** Tableros de inspiración (moodboards) con subtotal estimado. */
import type { BoardItem, Db, InspirationBoard } from "@/domain";
import { uid } from "@/lib/ids";
import { entity, getDb, upsertEntity } from "@/store/db-store";
import { minPrice, productById, productVisual } from "./catalog";
import { fabricById } from "./fabrics";

export const boardsOf = (db: Db, customerId: string | undefined) => db.boards.filter((b) => b.customerId === customerId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
export const boardById = (db: Db, id: string | undefined) => db.boards.find((b) => b.id === id);

/** Subtotal referencial: productos a su precio y telas por 1 m. */
export function boardSubtotal(db: Db, board: InspirationBoard) {
  let total = 0;
  let priced = 0;
  for (const item of board.items) {
    if (item.kind === "product") {
      const p = productById(db, item.refId);
      const v = p?.variants.find((x) => x.id === item.variantId);
      if (p && p.priceMode !== "quote") {
        total += v?.price ?? minPrice(p);
        priced++;
      }
    } else if (item.kind === "fabric") {
      const f = fabricById(db, item.refId);
      if (f) {
        total += f.pricePerMeter;
        priced++;
      }
    }
  }
  return { total, priced };
}

/** Visual para miniaturas de ítems de un tablero. */
export function boardItemVisual(db: Db, item: BoardItem) {
  if (item.kind === "product") {
    const p = productById(db, item.refId);
    if (p) return { title: p.name, href: `/producto/${p.slug}`, visual: productVisual(db, p, p.variants.find((v) => v.id === item.variantId)) };
  }
  if (item.kind === "fabric") {
    const f = fabricById(db, item.refId);
    const v = f?.variants.find((x) => x.id === item.variantId) ?? f?.variants[0];
    if (f && v) return { title: `${f.name} · ${v.name}`, href: `/telas/${f.slug}`, visual: { render: "fabric-bolt" as const, hex: v.hex, accentHex: v.accentHex, pattern: f.pattern, texture: f.texture } };
  }
  if (item.kind === "room") {
    const r = db.rooms.find((x) => x.id === item.refId);
    if (r) return { title: r.name, href: `/ambientes/${r.slug}`, room: r };
  }
  return { title: item.label ?? item.text ?? "Nota", href: undefined };
}

export function createBoard(input: { name: string; description?: string; customerId?: string; items?: BoardItem[] }) {
  const now = new Date().toISOString();
  const board: InspirationBoard = { id: uid("brd"), customerId: input.customerId, name: input.name.trim() || "Mi tablero", description: input.description ?? "", items: input.items ?? [], createdAt: now, updatedAt: now };
  upsertEntity("boards", board);
  return board;
}

export function addToBoard(boardId: string, item: Omit<BoardItem, "id" | "addedAt">) {
  const board = boardById(getDb(), boardId);
  if (!board) return false;
  const duplicate = board.items.some((i) => i.kind === item.kind && i.refId && i.refId === item.refId && i.variantId === item.variantId && i.hex === item.hex);
  if (duplicate) return false;
  entity("boards").update(boardId, (b) => ({ items: [...b.items, { ...item, id: uid("bi"), addedAt: new Date().toISOString() }], updatedAt: new Date().toISOString() }));
  return true;
}

export function removeFromBoard(boardId: string, itemId: string) {
  entity("boards").update(boardId, (b) => ({ items: b.items.filter((i) => i.id !== itemId), updatedAt: new Date().toISOString() }));
}

export function moveBoardItem(boardId: string, itemId: string, direction: -1 | 1) {
  entity("boards").update(boardId, (b) => {
    const items = [...b.items];
    const i = items.findIndex((x) => x.id === itemId);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= items.length) return {};
    [items[i], items[j]] = [items[j]!, items[i]!];
    return { items, updatedAt: new Date().toISOString() };
  });
}

export function renameBoard(boardId: string, name: string, description?: string) {
  entity("boards").patch(boardId, { name, ...(description != null ? { description } : {}), updatedAt: new Date().toISOString() });
}

export function deleteBoard(boardId: string) {
  entity("boards").remove(boardId);
}
