import { describe, expect, it } from "vitest";
import { formatCLP, formatDate, formatDateLong, formatDays } from "@/lib/format";

describe("formatos de Chile", () => {
  it("formatea pesos chilenos sin decimales", () => {
    expect(formatCLP(161982)).toBe("$161.982");
  });
  it("muestra las fechas de calendario sin correrlas un día", () => {
    expect(formatDate("2026-12-13")).toMatch(/^13 dic/);
    expect(formatDateLong("2026-12-01")).toMatch(/1 de diciembre/);
  });
  it("expresa plazos en días hábiles", () => {
    expect(formatDays({ min: 2, max: 4 })).toBe("2 a 4 días hábiles");
    expect(formatDays(1)).toBe("1 día hábil");
  });
});
