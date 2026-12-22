// Datos de demo de PalletTrack. Empresa, personas y tarifas son inventadas.
// Los usan el seed (npm run db:seed) y la recarga diaria del demo publicado.
// Las fechas se calculan desde "ahora" en hora de Chile, así el panel siempre tiene
// datos de hoy y de los últimos días.
//
// Importaciones relativas: este archivo también corre con tsx desde prisma/seed.ts.
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import type { EstadoPallet, Prisma, PrismaClient } from "../generated/prisma/client";
import { aFechaSola, fechaHoyChile, inicioDiaChile, sumarDias } from "./fechas";

export const PASSWORD_DEMO = "demo1234";
const CALIBRES = ["XL", "L", "J", "2J", "3J"];
const HORA = 60 * 60 * 1000;
const MINUTO = 60 * 1000;

// Generador pseudoaleatorio con semilla fija: siempre se crean los mismos datos.
function aleatorio(semilla: number) {
  let estado = semilla;
  return () => {
    estado = (estado * 1103515245 + 12345) % 2 ** 31;
    return estado / 2 ** 31;
  };
}

// Instante de un día de Chile a cierta hora local.
const aLas = (dia: string, hora: number) => new Date(inicioDiaChile(dia).getTime() + hora * HORA);

type Cliente = Pick<PrismaClient, "$transaction">;

// Borra todo y vuelve a crear: 3 usuarios, 2 tarifas, 5 lotes, 5 turnos y 40 pallets con su historial.
// Todo va en una transacción: si algo falla, la base queda como estaba.
export async function cargarDatosDemo(db: Cliente, ahora: Date = new Date()) {
  const azar = aleatorio(42);
  const hoy = fechaHoyChile(ahora);
  const diaHace = (n: number) => sumarDias(hoy, -n);
  const passwordHash = await bcrypt.hash(PASSWORD_DEMO, 10);

  const usuarios = {
    admin: { id: randomUUID(), nombre: "Carolina Muñoz", email: "admin@pallettrack.demo", rol: "ADMIN" as const },
    supervisor: { id: randomUUID(), nombre: "Rodrigo Soto", email: "supervisor@pallettrack.demo", rol: "SUPERVISOR" as const },
    trabajador: { id: randomUUID(), nombre: "Javiera Pérez", email: "trabajador@pallettrack.demo", rol: "TRABAJADOR" as const },
  };

  // Dos tarifas: la antigua muestra que los pallets cerrados conservan la tarifa de su momento.
  const tarifaAntigua = { montoPorCaja: 45, vigenteDesde: inicioDiaChile(diaHace(30)) };
  const tarifaActual = { montoPorCaja: 50, vigenteDesde: inicioDiaChile(diaHace(3)) };
  const tarifaEn = (fecha: Date) =>
    fecha >= tarifaActual.vigenteDesde ? tarifaActual.montoPorCaja : tarifaAntigua.montoPorCaja;

  const productores = ["Agrícola El Molle", "Huerto San Pedro", "Fundo La Quebrada"];
  const lotes = ["Lapins", "Santina", "Regina", "Sweetheart", "Kordia"].map((variedad, i) => ({
    id: randomUUID(),
    codigo: `L-2026-${String(i + 1).padStart(3, "0")}`,
    productor: productores[i % productores.length],
    variedad,
    kilos: 4000 + Math.round(azar() * 6000),
    fechaRecepcion: aFechaSola(diaHace(6 - i)),
  }));

  // Un turno de día por cada uno de los últimos 5 días. Los anteriores van de 8:00 a 18:00;
  // el de hoy sigue abierto y empezó 4 horas antes de la recarga, para que nada quede en el futuro.
  const turnos = [4, 3, 2, 1, 0].map((n) => {
    const esHoy = n === 0;
    return {
      id: randomUUID(),
      fecha: aFechaSola(diaHace(n)),
      tipo: "DIA" as const,
      supervisorId: usuarios.supervisor.id,
      abiertoEn: esHoy ? new Date(ahora.getTime() - 4 * HORA) : aLas(diaHace(n), 8),
      cerradoEn: esHoy ? null : aLas(diaHace(n), 18),
    };
  });

  const pallets: Prisma.PalletCreateManyInput[] = [];
  const eventos: Prisma.EventoPalletCreateManyInput[] = [];
  for (let i = 0; i < 40; i++) {
    const indiceTurno = Math.floor(i / 8);
    const turno = turnos[indiceTurno];
    const esHoy = indiceTurno === turnos.length - 1;
    // Hoy los pallets van cada 25 minutos para caber antes de "ahora"; los otros días, cada hora.
    const paso = esHoy ? 25 * MINUTO : HORA;
    const creadoEn = new Date(turno.abiertoEn.getTime() + (i % 8) * paso);

    // Días anteriores: casi todo despachado, algunos cerrados y uno que otro anulado.
    // Hoy: la mitad sigue en armado.
    const r = azar();
    let estado: EstadoPallet;
    if (esHoy) estado = r < 0.5 ? "ARMANDO" : "CERRADO";
    else estado = r < 0.1 ? "ANULADO" : r < 0.3 ? "CERRADO" : "DESPACHADO";

    const cajas = 80 + Math.round(azar() * 40);
    const calibre = CALIBRES[Math.floor(azar() * CALIBRES.length)];
    const cerradoEn = new Date(creadoEn.getTime() + (esHoy ? 10 : 45) * MINUTO);
    const seCerro = estado !== "ARMANDO";
    const id = randomUUID();

    pallets.push({
      id,
      codigo: `P-${String(i + 1).padStart(5, "0")}`,
      loteId: lotes[Math.min(indiceTurno, lotes.length - 1)].id,
      turnoId: turno.id,
      trabajadorId: usuarios.trabajador.id,
      calibre,
      cajas,
      estado,
      tarifaAplicada: seCerro ? tarifaEn(cerradoEn) : null,
      creadoEn,
    });

    eventos.push({ palletId: id, usuarioId: usuarios.trabajador.id, accion: "CREADO", detalle: `${cajas} cajas`, creadoEn });
    if (seCerro) {
      eventos.push({
        palletId: id,
        usuarioId: usuarios.supervisor.id,
        accion: "CERRADO",
        detalle: `Tarifa $${tarifaEn(cerradoEn)} por caja`,
        creadoEn: cerradoEn,
      });
    }
    if (estado === "DESPACHADO") {
      eventos.push({
        palletId: id,
        usuarioId: usuarios.supervisor.id,
        accion: "DESPACHADO",
        creadoEn: new Date(cerradoEn.getTime() + 2 * HORA),
      });
    }
    if (estado === "ANULADO") {
      eventos.push({
        palletId: id,
        usuarioId: usuarios.admin.id,
        accion: "ANULADO",
        detalle: "Cajas mal contadas, se rehízo el pallet",
        creadoEn: new Date(cerradoEn.getTime() + 30 * MINUTO),
      });
    }
  }

  await db.$transaction(
    async (tx) => {
      await tx.eventoPallet.deleteMany();
      await tx.pallet.deleteMany();
      await tx.turno.deleteMany();
      await tx.lote.deleteMany();
      await tx.tarifa.deleteMany();
      await tx.usuario.deleteMany();

      await tx.usuario.createMany({ data: Object.values(usuarios).map((u) => ({ ...u, passwordHash })) });
      await tx.tarifa.createMany({ data: [tarifaAntigua, tarifaActual] });
      await tx.lote.createMany({ data: lotes });
      await tx.turno.createMany({ data: turnos });
      await tx.pallet.createMany({ data: pallets });
      await tx.eventoPallet.createMany({ data: eventos });
    },
    { timeout: 30_000 },
  );

  return { usuarios: 3, lotes: lotes.length, turnos: turnos.length, pallets: pallets.length };
}
