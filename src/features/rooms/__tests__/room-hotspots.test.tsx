/**
 * Compra por ambiente: los hotspots son botones accesibles (nombre, foco y
 * teclado), abren un popover con el producto y permiten agregarlo al carro.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Room } from "@/domain";
import { buildSeedDb } from "@/data/seed";
import { formatCLP } from "@/lib/format";
import { activeRooms, roomSpots } from "@/services/rooms";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { getSession, resetSession, useSessionStore } from "@/store/session-store";
import { roomLook, spotAction } from "../lib";
import { RoomHotspotScene } from "../room-hotspots";
import { RoomDetail } from "../room-view";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/ambientes",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
});

/** Un ambiente con al menos un hotspot de compra directa y su índice. */
function roomWithDirectSpot() {
  const db = getDb();
  for (const room of activeRooms(db)) {
    const spots = roomSpots(db, room);
    const index = spots.findIndex((s) => spotAction(db, s).kind === "cart");
    if (index >= 0) {
      const spot = spots[index]!;
      const action = spotAction(db, spot);
      if (action.kind !== "cart") continue;
      return { room, spot, action, index, total: spots.length };
    }
  }
  throw new Error("sin ambientes con productos de compra directa");
}

function hotspotName(index: number, label: string, name: string) {
  return `${index + 1}. ${label}: ${name}. Ver detalles`;
}

describe("hotspots de ambientes", () => {
  it("cada hotspot es un botón con nombre accesible, posicionado por x/y %", () => {
    const { room, total } = roomWithDirectSpot();
    render(<RoomHotspotScene room={room} />);
    const list = screen.getByRole("list", { name: `Piezas del ambiente ${room.name}` });
    const buttons = within(list).getAllByRole("button");
    expect(buttons).toHaveLength(total);
    const spots = roomSpots(getDb(), room);
    spots.forEach((s, i) => {
      const name = s.product?.name ?? s.fabric?.name ?? s.label;
      const button = within(list).getByRole("button", { name: hotspotName(i, s.label, name) });
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button.parentElement).toHaveStyle({ left: `${s.hotspot.x}%`, top: `${s.hotspot.y}%` });
    });
  });

  it("se abre con el teclado y agrega el producto al carro desde el popover", async () => {
    const user = userEvent.setup();
    const { room, spot, action, index } = roomWithDirectSpot();
    render(<RoomHotspotScene room={room} />);

    const trigger = screen.getByRole("button", { name: hotspotName(index, spot.label, action.product.name) });
    trigger.focus();
    expect(trigger).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const pop = await screen.findByRole("dialog");
    expect(within(pop).getByText(action.product.name)).toBeInTheDocument();
    expect(within(pop).getByText(formatCLP(action.price))).toBeInTheDocument();
    expect(within(pop).getByRole("link", { name: "Ver producto" })).toHaveAttribute("href", spot.href);

    await user.click(within(pop).getByRole("button", { name: `Agregar al carro: ${action.product.name}` }));
    const cart = getSession().cart;
    expect(cart).toHaveLength(1);
    expect(cart[0]).toMatchObject({ kind: "product", productId: action.product.id, variantId: action.variant.id, quantity: 1 });

    // Escape cierra el popover y devuelve el foco al hotspot.
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it("los productos a medida ofrecen configurar o cotizar en vez de agregar", async () => {
    const user = userEvent.setup();
    const db = getDb();
    let target: { room: Room; index: number; label: string; name: string; href: string; text: string } | undefined;
    for (const room of activeRooms(db)) {
      const spots = roomSpots(db, room);
      const i = spots.findIndex((s) => ["configure", "quote"].includes(spotAction(db, s).kind));
      if (i >= 0) {
        const s = spots[i]!;
        const a = spotAction(db, s);
        if (a.kind === "configure" || a.kind === "quote") target = { room, index: i, label: s.label, name: s.product!.name, href: a.href, text: a.label };
        break;
      }
    }
    if (!target) throw new Error("sin productos a medida en ambientes");
    render(<RoomHotspotScene room={target.room} />);
    await user.click(screen.getByRole("button", { name: hotspotName(target.index, target.label, target.name) }));
    const pop = await screen.findByRole("dialog");
    expect(within(pop).queryByRole("button", { name: /al carro/ })).not.toBeInTheDocument();
    expect(within(pop).getByRole("link", { name: target.text })).toHaveAttribute("href", target.href);
  });

  it("«Compra el look» suma el subtotal y agrega todo lo disponible", async () => {
    const user = userEvent.setup();
    const { room } = roomWithDirectSpot();
    const look = roomLook(getDb(), room);
    render(<RoomDetail room={room} />);
    expect(screen.getByText(`Subtotal compra directa (${look.buyable.length})`).nextElementSibling).toHaveTextContent(formatCLP(look.subtotal));
    await user.click(screen.getByRole("button", { name: /Agregar todo lo disponible al carro/ }));
    await waitFor(() => expect(getSession().cart).toHaveLength(look.buyable.length));
  });
});
