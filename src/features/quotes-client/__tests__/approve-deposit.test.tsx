/**
 * Flujo crítico del cliente: aprobar una alternativa del presupuesto y pagar el
 * abono (agrega un ítem `quote_deposit` al carro y lleva al checkout). Una
 * cotización no aprobada no puede pagarse.
 */
import { Suspense } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { depositEligibility } from "@/services/account";
import { addQuoteDepositToCart } from "@/services/cart";
import { signInDemo } from "@/services/customers";
import { approveQuote, quoteById } from "@/services/quotes";
import { getDb, replaceDb } from "@/store/db-store";
import { getSession, resetSession } from "@/store/session-store";
import { QuoteView } from "../quote-view";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }), usePathname: () => "/mi-cuenta/cotizaciones/quo_0101", useSearchParams: () => new URLSearchParams() }));

const SENT = "quo_0101"; // enviada, tres alternativas (A/B/C)

beforeEach(() => {
  replaceDb(buildSeedDb(new Date().toISOString()), { save: false });
  resetSession();
  signInDemo();
  push.mockClear();
});

/** Promesa ya resuelta según el protocolo de `use()` (evita suspender en jsdom). */
function resolvedParams(id: string) {
  const p = Promise.resolve({ id }) as Promise<{ id: string }> & { status?: string; value?: { id: string } };
  p.status = "fulfilled";
  p.value = { id };
  return p;
}

function renderQuote(id: string) {
  return render(
    <Suspense fallback={<p>Cargando…</p>}>
      <QuoteView params={resolvedParams(id)} />
    </Suspense>,
  );
}

describe("cotización: aprobar y pagar abono", () => {
  it("una cotización no aprobada no puede pagar el abono (servicio)", () => {
    const q = quoteById(getDb(), SENT)!;
    expect(q.status).toBe("enviado");
    const e = depositEligibility(q);
    expect(e.ok).toBe(false);
    expect(addQuoteDepositToCart(q)).toMatchObject({ ok: false });
    expect(getSession().cart).toHaveLength(0);
  });

  it("muestra alternativas, explica por qué no se puede pagar, aprueba B y paga el abono", async () => {
    const user = userEvent.setup();
    renderQuote(SENT);
    // Antes de aprobar: botón deshabilitado y motivo visible.
    const pay = await screen.findByRole("button", { name: /pagar abono/i });
    expect(pay).toBeDisabled();
    expect(screen.getByText("Primero debes aprobar una de las alternativas del presupuesto.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /aprobar alternativa [abc]/i })).toHaveLength(3);

    await user.click(screen.getByRole("button", { name: /aprobar alternativa b/i }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: /confirmar aprobación/i });
    expect(confirm).toBeDisabled();
    await user.click(within(dialog).getByRole("checkbox"));
    await user.click(confirm);

    await vi.waitFor(() => expect(quoteById(getDb(), SENT)!.status).toBe("aprobado"));
    const approved = quoteById(getDb(), SENT)!;
    expect(approved.approval?.snapshot.alternative.label).toBe("B");

    const payNow = await screen.findByRole("button", { name: /pagar abono/i });
    await vi.waitFor(() => expect(payNow).toBeEnabled());
    await user.click(payNow);

    const cart = getSession().cart;
    expect(cart).toHaveLength(1);
    expect(cart[0]).toMatchObject({ kind: "quote_deposit", quoteId: SENT, quantity: 1, unitPrice: approved.approval!.snapshot.totals.total, payNowPct: approved.approval!.snapshot.version.depositPct });
    expect(push).toHaveBeenCalledWith("/checkout");
  });

  it("el abono no se duplica en el carro", async () => {
    const q0 = quoteById(getDb(), SENT)!;
    await approveQuote(SENT, q0.versions.at(-1)!.alternatives[0]!.id);
    const q = quoteById(getDb(), SENT)!;
    expect(depositEligibility(q).ok).toBe(true);
    expect(addQuoteDepositToCart(q).ok).toBe(true);
    expect(addQuoteDepositToCart(q).ok).toBe(true);
    expect(getSession().cart.filter((i) => i.kind === "quote_deposit")).toHaveLength(1);
  });

  it("una cotización con abono ya pagado no permite pagar de nuevo", async () => {
    const paid = quoteById(getDb(), "quo_0064")!;
    expect(paid.depositOrderId).toBeTruthy();
    expect(depositEligibility(paid)).toEqual({ ok: false, reason: "El abono de esta cotización ya fue pagado." });
    renderQuote("quo_0064");
    expect(await screen.findByText("Abono pagado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pagar abono/i })).toBeNull();
  });
});
