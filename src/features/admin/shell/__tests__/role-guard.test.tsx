/**
 * Guardia de secciones del panel (roles simulados): sin persona → ingreso
 * simulado; con un rol sin la sección → "Sin acceso" y contenido oculto;
 * cambiar de rol desde la misma pantalla habilita la sección.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedDb } from "@/data/seed";
import { setRoleSections } from "@/services/admin/settings";
import { signInStaff } from "@/services/customers";
import { getDb, replaceDb, useDbStore } from "@/store/db-store";
import { resetSession, useSessionStore } from "@/store/session-store";
import { AdminGateView } from "../admin-gate";
import { sectionFromPath } from "../nav";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/admin",
  useSearchParams: () => new URLSearchParams(),
}));

const staff = (id: string) => getDb().staff.find((s) => s.id === id)!;

beforeEach(() => {
  replaceDb(buildSeedDb(), { save: false });
  resetSession();
  useDbStore.setState({ hydrated: true });
  useSessionStore.setState({ hydrated: true });
});

describe("sectionFromPath", () => {
  it("resuelve la sección desde la ruta del panel", () => {
    expect(sectionFromPath("/admin")).toBe("dashboard");
    expect(sectionFromPath("/admin/telas")).toBe("telas");
    expect(sectionFromPath("/admin/telas/fab_lin-101")).toBe("telas");
    expect(sectionFromPath("/admin/desconocida")).toBeNull();
  });
});

describe("guardia de roles (simulada)", () => {
  it("sin persona del equipo pide el ingreso simulado y oculta el contenido", () => {
    render(
      <AdminGateView pathname="/admin/telas">
        <p>Contenido de telas</p>
      </AdminGateView>,
    );
    expect(screen.getByRole("heading", { name: "Ingreso simulado" })).toBeInTheDocument();
    expect(screen.getByText("Contenido de telas")).not.toBeVisible();
  });

  it("bloquea una sección que el rol no incluye y deja pasar las que sí", () => {
    signInStaff(staff("stf_ignacio")); // Logística: dashboard, agenda, pedidos, produccion
    const { rerender } = render(
      <AdminGateView pathname="/admin/telas">
        <p>Contenido de telas</p>
      </AdminGateView>,
    );
    expect(screen.getByRole("heading", { name: /Sin acceso con el rol Logística \(simulado\)/ })).toBeInTheDocument();
    expect(screen.getByText("Contenido de telas")).not.toBeVisible();

    rerender(
      <AdminGateView pathname="/admin/agenda">
        <p>Contenido de agenda</p>
      </AdminGateView>,
    );
    expect(screen.queryByRole("heading", { name: /Sin acceso/ })).not.toBeInTheDocument();
    expect(screen.getByText("Contenido de agenda")).toBeVisible();
  });

  it("permite cambiar de rol desde la pantalla sin acceso", async () => {
    const user = userEvent.setup();
    signInStaff(staff("stf_ignacio"));
    render(
      <AdminGateView pathname="/admin/precios">
        <p>Contenido de precios</p>
      </AdminGateView>,
    );
    // Sólo se ofrecen los roles que incluyen la sección (Administración y Cotizador).
    await user.click(screen.getByRole("button", { name: /Francisca/ }));
    expect(useSessionStore.getState().staffRole).toBe("cotizador");
    expect(screen.queryByRole("heading", { name: /Sin acceso/ })).not.toBeInTheDocument();
    expect(screen.getByText("Contenido de precios")).toBeVisible();
  });

  it("refleja los cambios de la matriz de roles hechos en Configuración", () => {
    signInStaff(staff("stf_ignacio"));
    setRoleSections("logistica", [...getDb().settings.roles.find((r) => r.id === "logistica")!.sections, "telas"]);
    render(
      <AdminGateView pathname="/admin/telas">
        <p>Contenido de telas</p>
      </AdminGateView>,
    );
    expect(screen.getByText("Contenido de telas")).toBeVisible();
  });
});
