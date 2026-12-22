import { describe, expect, it } from "vitest";
import { accionesDisponibles, esEditable, motivoRechazo, puedeAplicar } from "./estados";

describe("estados del pallet", () => {
  it("un pallet en armado se puede cerrar o anular, pero no despachar", () => {
    expect(accionesDisponibles("ARMANDO")).toEqual(["cerrar", "anular"]);
  });

  it("un pallet cerrado se puede despachar o anular", () => {
    expect(accionesDisponibles("CERRADO")).toEqual(["despachar", "anular"]);
  });

  it("despachado y anulado son finales", () => {
    expect(accionesDisponibles("DESPACHADO")).toEqual([]);
    expect(accionesDisponibles("ANULADO")).toEqual([]);
  });

  it("no se puede anular un pallet despachado", () => {
    expect(puedeAplicar("anular", "DESPACHADO")).toBe(false);
    expect(motivoRechazo("anular", "DESPACHADO")).toBe("Un pallet despachado no se puede anular");
  });

  it("el segundo supervisor que cierra ve que ya fue cerrado", () => {
    expect(puedeAplicar("cerrar", "CERRADO")).toBe(false);
    expect(motivoRechazo("cerrar", "CERRADO")).toBe("Este pallet ya fue cerrado");
  });

  it("solo se edita mientras está en armado", () => {
    expect(esEditable("ARMANDO")).toBe(true);
    expect(esEditable("CERRADO")).toBe(false);
  });
});
