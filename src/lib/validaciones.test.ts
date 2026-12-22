import { describe, expect, it } from "vitest";
import { loteSchema, palletSchema, tarifaSchema } from "./validaciones";

const palletValido = {
  loteId: "lote1",
  calibre: "XL",
  cajas: "100",
  solicitudId: "6f1c2b8e-3a4d-4f5e-9a7b-1c2d3e4f5a6b",
};

describe("validación de pallets", () => {
  it("acepta un pallet correcto y convierte las cajas a número", () => {
    const r = palletSchema.safeParse(palletValido);
    expect(r.success && r.data.cajas).toBe(100);
  });

  it.each(["0", "-5", "10.5", "diez", ""])("rechaza cajas = %j", (cajas) => {
    expect(palletSchema.safeParse({ ...palletValido, cajas }).success).toBe(false);
  });

  it("rechaza un calibre que no existe", () => {
    expect(palletSchema.safeParse({ ...palletValido, calibre: "XXL" }).success).toBe(false);
  });
});

describe("validación de lotes", () => {
  it("pasa el código a mayúsculas", () => {
    const r = loteSchema.safeParse({
      codigo: " l-2026-010 ",
      productor: "Huerto San Pedro",
      variedad: "Lapins",
      kilos: "5000",
      fechaRecepcion: "2026-12-22",
    });
    expect(r.success && r.data.codigo).toBe("L-2026-010");
  });
});

describe("validación de tarifas", () => {
  it("el monto por caja es un entero en pesos", () => {
    expect(tarifaSchema.safeParse({ montoPorCaja: "50", vigenteDesde: "2026-12-22" }).success).toBe(true);
    expect(tarifaSchema.safeParse({ montoPorCaja: "50.5", vigenteDesde: "2026-12-22" }).success).toBe(false);
  });
});
