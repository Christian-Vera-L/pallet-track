import { describe, expect, it } from "vitest";
import { diasEntre, sumarDias } from "./fechas";
import { cajasPorDia, porTrabajador, type PalletProduccion } from "./pago";
import { rangoSchema } from "./validaciones";

const pallet = (p: Partial<PalletProduccion>): PalletProduccion => ({
  estado: "CERRADO",
  cajas: 100,
  tarifaAplicada: 50,
  trabajadorId: "t1",
  trabajador: "Ana",
  dia: "2026-12-21",
  ...p,
});

describe("producción por trabajador", () => {
  it("suma cajas y pago de cada trabajador y no cuenta los anulados ni en armado", () => {
    const filas = porTrabajador([
      pallet({}),
      pallet({ cajas: 80 }),
      pallet({ estado: "ANULADO" }),
      pallet({ trabajadorId: "t2", trabajador: "Luis", estado: "DESPACHADO", cajas: 300 }),
      pallet({ trabajadorId: "t3", trabajador: "Sofía", estado: "ARMANDO", tarifaAplicada: null }),
    ]);
    expect(filas).toEqual([
      { trabajadorId: "t2", trabajador: "Luis", pallets: 1, cajas: 300, monto: 15_000 },
      { trabajadorId: "t1", trabajador: "Ana", pallets: 2, cajas: 180, monto: 9_000 },
    ]);
  });
});

describe("cajas por día", () => {
  it("incluye los días sin producción en 0", () => {
    const dias = diasEntre("2026-12-20", "2026-12-22");
    expect(cajasPorDia([pallet({ dia: "2026-12-22", cajas: 90 })], dias)).toEqual([
      { dia: "2026-12-20", cajas: 0 },
      { dia: "2026-12-21", cajas: 0 },
      { dia: "2026-12-22", cajas: 90 },
    ]);
  });

  it("los días cruzan bien el cambio de mes", () => {
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(diasEntre("2026-12-30", "2027-01-02")).toHaveLength(4);
  });
});

describe("rango de reportes", () => {
  it("rechaza una fecha inicial posterior a la final", () => {
    const r = rangoSchema.safeParse({ desde: "2026-12-22", hasta: "2026-12-01" });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues[0].message).toBe("La fecha inicial es posterior a la final");
  });

  it("acepta un rango de un solo día", () => {
    expect(rangoSchema.safeParse({ desde: "2026-12-22", hasta: "2026-12-22" }).success).toBe(true);
  });
});
