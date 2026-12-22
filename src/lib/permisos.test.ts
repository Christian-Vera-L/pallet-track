import { describe, expect, it } from "vitest";
import { inicioPara, menuPara, puede, rutaSegura } from "./permisos";

describe("matriz de permisos", () => {
  it("solo el administrador crea usuarios y tarifas", () => {
    expect(puede("ADMIN", "usuarios:gestionar")).toBe(true);
    expect(puede("SUPERVISOR", "usuarios:gestionar")).toBe(false);
    expect(puede("TRABAJADOR", "tarifas:gestionar")).toBe(false);
  });

  it("el trabajador no cierra, anula ni despacha pallets", () => {
    expect(puede("TRABAJADOR", "pallets:crear")).toBe(true);
    expect(puede("TRABAJADOR", "pallets:cerrar")).toBe(false);
    expect(puede("TRABAJADOR", "pallets:anular")).toBe(false);
    expect(puede("TRABAJADOR", "pallets:despachar")).toBe(false);
  });

  it("el supervisor ve toda la producción pero no los montos de pago", () => {
    expect(puede("SUPERVISOR", "produccion:ver-toda")).toBe(true);
    expect(puede("SUPERVISOR", "pagos:ver-todos")).toBe(false);
    expect(puede("SUPERVISOR", "pagos:ver-propios")).toBe(false);
  });

  it("el trabajador solo ve su propia producción y su pago", () => {
    expect(puede("TRABAJADOR", "produccion:ver-propia")).toBe(true);
    expect(puede("TRABAJADOR", "produccion:ver-toda")).toBe(false);
    expect(puede("TRABAJADOR", "pagos:ver-propios")).toBe(true);
    expect(puede("TRABAJADOR", "reportes:exportar")).toBe(false);
  });
});

describe("menú por rol", () => {
  const rutas = (rol: Parameters<typeof menuPara>[0]) => menuPara(rol).map((i) => i.href);

  it("el trabajador ve solo crear pallet y su producción", () => {
    expect(rutas("TRABAJADOR")).toEqual(["/pallets/nuevo", "/mi-produccion"]);
  });

  it("solo el administrador ve la administración", () => {
    expect(rutas("ADMIN")).toContain("/admin");
    expect(rutas("SUPERVISOR")).not.toContain("/admin");
  });

  it("cada rol parte en su pantalla", () => {
    expect(inicioPara("TRABAJADOR")).toBe("/mi-produccion");
    expect(inicioPara("SUPERVISOR")).toBe("/panel");
  });
});

describe("rutaSegura", () => {
  it("acepta rutas internas, como la ficha de un pallet", () => {
    expect(rutaSegura("/p/abc123")).toBe("/p/abc123");
  });

  it("rechaza destinos a otros sitios", () => {
    expect(rutaSegura("https://otro.cl")).toBeNull();
    expect(rutaSegura("//otro.cl")).toBeNull();
    expect(rutaSegura("/\\otro.cl")).toBeNull();
    expect(rutaSegura(undefined)).toBeNull();
  });
});
