import { describe, expect, it } from "vitest";
import { appPathname, withBasePath } from "@/lib/base-path";
import { matchDynamicRoute } from "../route-fallback";

describe("matchDynamicRoute", () => {
  it("reconoce el detalle de lo creado en el navegador y su marco", () => {
    expect(matchDynamicRoute("/admin/cotizaciones/quo_9001")).toMatchObject({ route: { prefix: "/admin/cotizaciones", frame: "admin" }, value: "quo_9001" });
    expect(matchDynamicRoute("/mi-cuenta/pedidos/ord_9001")).toMatchObject({ route: { frame: "account" }, value: "ord_9001" });
    expect(matchDynamicRoute("/tableros/brd_nuevo")).toMatchObject({ route: { frame: "store" }, value: "brd_nuevo" });
  });

  it("distingue las rutas del admin de las de la tienda", () => {
    expect(matchDynamicRoute("/admin/telas/fab_nueva")?.route.prefix).toBe("/admin/telas");
    expect(matchDynamicRoute("/telas/lino-nuevo")?.route.prefix).toBe("/telas");
  });

  it("decodifica el valor y descarta listados o rutas más profundas", () => {
    expect(matchDynamicRoute("/producto/s%C3%A1bana-nueva")?.value).toBe("sábana-nueva");
    expect(matchDynamicRoute("/admin/cotizaciones")).toBeUndefined();
    expect(matchDynamicRoute("/admin/cotizaciones/a/b")).toBeUndefined();
    expect(matchDynamicRoute("/no-existe")).toBeUndefined();
  });
});

describe("base-path", () => {
  it("normaliza la ruta interna sin barra final", () => {
    expect(appPathname("/admin/cotizaciones/quo_1/")).toBe("/admin/cotizaciones/quo_1");
    expect(appPathname("/")).toBe("/");
  });

  it("solo prefija rutas absolutas internas", () => {
    expect(withBasePath("/buscar?q=lino")).toBe("/buscar?q=lino");
    expect(withBasePath("https://example.com")).toBe("https://example.com");
  });
});
