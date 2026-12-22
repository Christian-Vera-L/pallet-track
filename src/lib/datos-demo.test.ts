import { describe, expect, it } from "vitest";
import { cargarDatosDemo } from "./datos-demo";
import { fechaHoyChile } from "./fechas";

type Datos = Record<string, Record<string, unknown>[]>;

// Base falsa: guarda lo que se crearía, sin conectarse a nada.
function baseFalsa() {
  const creado: Datos = {};
  const tabla = (nombre: string) => ({
    deleteMany: async () => ({ count: 0 }),
    createMany: async ({ data }: { data: Record<string, unknown>[] }) => {
      creado[nombre] = data;
      return { count: data.length };
    },
  });
  const tx = {
    usuario: tabla("usuario"),
    tarifa: tabla("tarifa"),
    lote: tabla("lote"),
    turno: tabla("turno"),
    pallet: tabla("pallet"),
    eventoPallet: tabla("eventoPallet"),
  };
  const db = { $transaction: async (fn: (t: typeof tx) => Promise<void>) => fn(tx) };
  return { db: db as unknown as Parameters<typeof cargarDatosDemo>[0], creado };
}

describe("datos de demo", () => {
  // 22 dic 2026 a las 23:30 en Chile: en UTC ya es 23 de diciembre.
  const ahora = new Date("2026-12-23T02:30:00Z");

  it("crea 3 usuarios, 5 lotes, 5 turnos y 40 pallets", async () => {
    const { db, creado } = baseFalsa();
    await cargarDatosDemo(db, ahora);
    expect(creado.usuario).toHaveLength(3);
    expect(creado.lote).toHaveLength(5);
    expect(creado.turno).toHaveLength(5);
    expect(creado.pallet).toHaveLength(40);
  });

  it("el turno abierto es el de hoy en Chile, aunque en UTC ya sea mañana", async () => {
    const { db, creado } = baseFalsa();
    await cargarDatosDemo(db, ahora);
    const abiertos = creado.turno.filter((t) => t.cerradoEn === null);
    expect(abiertos).toHaveLength(1);
    expect((abiertos[0].fecha as Date).toISOString().slice(0, 10)).toBe(fechaHoyChile(ahora));
  });

  it("nada queda en el futuro y hay pallets de hoy", async () => {
    const { db, creado } = baseFalsa();
    await cargarDatosDemo(db, ahora);
    const instantes = [...creado.pallet, ...creado.eventoPallet].map((r) => (r.creadoEn as Date).getTime());
    expect(Math.max(...instantes)).toBeLessThanOrEqual(ahora.getTime());
    const deHoy = creado.pallet.filter((p) => fechaHoyChile(p.creadoEn as Date) === fechaHoyChile(ahora));
    expect(deHoy.length).toBeGreaterThan(0);
  });

  it("cada pallet cerrado lleva la tarifa vigente cuando se cerró", async () => {
    const { db, creado } = baseFalsa();
    await cargarDatosDemo(db, ahora);
    for (const p of creado.pallet) {
      if (p.estado === "ARMANDO") expect(p.tarifaAplicada).toBeNull();
      else expect([45, 50]).toContain(p.tarifaAplicada);
    }
  });
});
