/**
 * Ingreso simulado: no hay contraseñas ni credenciales; la sesión solo guarda
 * el id del cliente en este navegador.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { DEMO_CUSTOMER_ID, signOut } from "@/services/customers";
import { getDb, replaceDb } from "@/store/db-store";
import { getSession, resetSession } from "@/store/session-store";
import { SIMULATED_LOGIN_NOTICE, SignInPanel } from "../sign-in-panel";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }), usePathname: () => "/mi-cuenta", useSearchParams: () => new URLSearchParams() }));

beforeEach(() => {
  replaceDb(buildSeedDb(new Date().toISOString()), { save: false });
  resetSession();
});

describe("ingreso simulado", () => {
  it("no muestra campos de contraseña y lo declara explícitamente", async () => {
    const { container } = render(<SignInPanel />);
    expect(container.querySelector('input[type="password"]')).toBeNull();
    expect(screen.queryByLabelText(/contraseña/i)).toBeNull();
    expect(screen.getAllByText(SIMULATED_LOGIN_NOTICE).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole("tab", { name: /crear cuenta/i }));
    expect(container.querySelector('input[type="password"]')).toBeNull();
  });

  it("«Entrar como cliente demo» inicia sesión con la cuenta demostrativa", async () => {
    const onSignedIn = vi.fn();
    render(<SignInPanel onSignedIn={onSignedIn} />);
    expect(getSession().customerId).toBeUndefined();
    await userEvent.click(screen.getByRole("button", { name: /entrar como cliente demo/i }));
    expect(getSession().customerId).toBe(DEMO_CUSTOMER_ID);
    expect(onSignedIn).toHaveBeenCalled();
    // La sesión persistida solo contiene el id: ningún secreto.
    expect(JSON.stringify(getSession())).not.toMatch(/password|contrase/i);
    signOut();
    expect(getSession().customerId).toBeUndefined();
  });

  it("ingresa con un correo existente y avisa si no existe", async () => {
    const user = userEvent.setup();
    render(<SignInPanel />);
    const email = screen.getByLabelText("Correo electrónico");
    await user.type(email, "no.existe@ejemplo.cl");
    await user.click(screen.getByRole("button", { name: /^ingresar$/i }));
    expect(await screen.findByText(/no encontramos una cuenta con ese correo/i)).toBeInTheDocument();
    expect(getSession().customerId).toBeUndefined();

    await user.clear(email);
    await user.type(email, "valentina.rojas@ejemplo.cl");
    await user.click(screen.getByRole("button", { name: /^ingresar$/i }));
    await vi.waitFor(() => expect(getSession().customerId).toBe(DEMO_CUSTOMER_ID));
  });

  it("crea una cuenta validando el RUT y sin almacenar contraseñas", async () => {
    const user = userEvent.setup();
    render(<SignInPanel />);
    await user.click(screen.getByRole("tab", { name: /crear cuenta/i }));
    await user.type(screen.getByLabelText("Nombre y apellido"), "Prueba Nueva");
    const emails = screen.getAllByLabelText("Correo electrónico");
    await user.type(emails[emails.length - 1]!, "prueba.nueva@ejemplo.cl");
    await user.type(screen.getByLabelText("Teléfono"), "+56 9 1234 5678");
    const rut = screen.getByLabelText(/RUT/);
    await user.type(rut, "11.111.111-2");
    await user.click(screen.getByRole("button", { name: /^crear cuenta$/i }));
    expect(await screen.findByText(/el rut no es válido/i)).toBeInTheDocument();
    expect(getSession().customerId).toBeUndefined();

    await user.clear(rut);
    await user.type(rut, "11.111.111-1");
    await user.click(screen.getByRole("button", { name: /^crear cuenta$/i }));
    await vi.waitFor(() => expect(getSession().customerId).toBeDefined());
    const created = getDb().customers.find((c) => c.id === getSession().customerId)!;
    expect(created.email).toBe("prueba.nueva@ejemplo.cl");
    expect(created.rut).toBe("11.111.111-1");
    expect(Object.keys(created).some((k) => /pass|secret|token/i.test(k))).toBe(false);
  });
});
