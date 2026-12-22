import { describe, expect, it } from "vitest";
import { pagoPallet, resumenPago, type PalletParaPago } from "./pago";

const cerrado = (cajas: number, tarifa: number): PalletParaPago => ({
  estado: "CERRADO",
  cajas,
  tarifaAplicada: tarifa,
});

describe("pago por trato", () => {
  it("3 pallets de 100 cajas a $50 dan $15.000", () => {
    const pallets = [cerrado(100, 50), cerrado(100, 50), cerrado(100, 50)];
    expect(resumenPago(pallets).monto).toBe(15_000);
  });

  it("si uno se anula, el pago baja a $10.000", () => {
    const pallets = [cerrado(100, 50), cerrado(100, 50), { ...cerrado(100, 50), estado: "ANULADO" as const }];
    expect(resumenPago(pallets)).toEqual({ pallets: 2, cajas: 200, monto: 10_000 });
  });

  it("los pallets despachados también suman", () => {
    expect(pagoPallet({ estado: "DESPACHADO", cajas: 80, tarifaAplicada: 45 })).toBe(3_600);
  });

  it("un pallet en armado no suma, porque aún no tiene tarifa", () => {
    expect(pagoPallet({ estado: "ARMANDO", cajas: 100, tarifaAplicada: null })).toBe(0);
  });

  it("cada pallet usa la tarifa copiada al cerrarlo, aunque haya cambiado después", () => {
    const pallets = [cerrado(100, 45), cerrado(100, 50)];
    expect(resumenPago(pallets).monto).toBe(9_500);
  });
});
