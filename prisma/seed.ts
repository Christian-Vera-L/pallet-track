// Datos de demo de PalletTrack. Empresa, personas y tarifas son inventadas.
// Borra todo y vuelve a crear: 3 usuarios, 5 lotes, 40 pallets, turnos y tarifas.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient, type EstadoPallet } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const PASSWORD_DEMO = "demo1234";
const CALIBRES = ["XL", "L", "J", "2J", "3J"];

// Generador pseudoaleatorio con semilla fija: el seed da siempre los mismos datos.
function aleatorio(semilla: number) {
  let estado = semilla;
  return () => {
    estado = (estado * 1103515245 + 12345) % 2 ** 31;
    return estado / 2 ** 31;
  };
}

function diasAtras(dias: number, hora = 8) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - dias);
  fecha.setHours(hora, 0, 0, 0);
  return fecha;
}

// Fecha sin hora para la columna @db.Date del turno.
function soloFecha(fecha: Date) {
  return new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
}

async function main() {
  const azar = aleatorio(42);

  await db.eventoPallet.deleteMany();
  await db.pallet.deleteMany();
  await db.turno.deleteMany();
  await db.lote.deleteMany();
  await db.tarifa.deleteMany();
  await db.usuario.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD_DEMO, 10);
  const [admin, supervisor, trabajador] = await Promise.all([
    db.usuario.create({
      data: { nombre: "Carolina Muñoz", email: "admin@pallettrack.demo", passwordHash, rol: "ADMIN" },
    }),
    db.usuario.create({
      data: { nombre: "Rodrigo Soto", email: "supervisor@pallettrack.demo", passwordHash, rol: "SUPERVISOR" },
    }),
    db.usuario.create({
      data: { nombre: "Javiera Pérez", email: "trabajador@pallettrack.demo", passwordHash, rol: "TRABAJADOR" },
    }),
  ]);

  // Dos tarifas: la antigua muestra que los pallets cerrados conservan la tarifa de su momento.
  const tarifaAntigua = { montoPorCaja: 45, vigenteDesde: diasAtras(30) };
  const tarifaActual = { montoPorCaja: 50, vigenteDesde: diasAtras(3, 0) };
  await db.tarifa.createMany({ data: [tarifaAntigua, tarifaActual] });
  const tarifaEn = (fecha: Date) =>
    fecha >= tarifaActual.vigenteDesde ? tarifaActual.montoPorCaja : tarifaAntigua.montoPorCaja;

  const productores = ["Agrícola El Molle", "Huerto San Pedro", "Fundo La Quebrada"];
  const variedades = ["Lapins", "Santina", "Regina", "Sweetheart", "Kordia"];
  const lotes = await Promise.all(
    variedades.map((variedad, i) =>
      db.lote.create({
        data: {
          codigo: `L-2026-${String(i + 1).padStart(3, "0")}`,
          productor: productores[i % productores.length],
          variedad,
          kilos: 4000 + Math.round(azar() * 6000),
          fechaRecepcion: diasAtras(6 - i, 7),
        },
      }),
    ),
  );

  // Un turno de día por cada uno de los últimos 5 días. El de hoy queda abierto.
  const turnos = await Promise.all(
    [4, 3, 2, 1, 0].map((dias) =>
      db.turno.create({
        data: {
          fecha: soloFecha(diasAtras(dias)),
          tipo: "DIA",
          supervisorId: supervisor.id,
          abiertoEn: diasAtras(dias, 8),
          cerradoEn: dias === 0 ? null : diasAtras(dias, 18),
        },
      }),
    ),
  );

  for (let i = 0; i < 40; i++) {
    const indiceTurno = Math.floor(i / 8);
    const turno = turnos[indiceTurno];
    const esHoy = indiceTurno === turnos.length - 1;
    const lote = lotes[Math.min(indiceTurno, lotes.length - 1)];
    const creadoEn = new Date(turno.abiertoEn.getTime() + (i % 8) * 60 * 60 * 1000);

    // Días anteriores: casi todo despachado, algunos cerrados y uno que otro anulado.
    // Hoy: la mitad sigue en armado.
    const r = azar();
    let estado: EstadoPallet;
    if (esHoy) estado = r < 0.5 ? "ARMANDO" : "CERRADO";
    else estado = r < 0.1 ? "ANULADO" : r < 0.3 ? "CERRADO" : "DESPACHADO";

    const cajas = 80 + Math.round(azar() * 40);
    const cerradoEn = new Date(creadoEn.getTime() + 45 * 60 * 1000);
    const seCerro = estado !== "ARMANDO";

    const eventos: { usuarioId: string; accion: string; detalle?: string; creadoEn: Date }[] = [
      { usuarioId: trabajador.id, accion: "CREADO", detalle: `${cajas} cajas`, creadoEn },
    ];
    if (seCerro) eventos.push({ usuarioId: supervisor.id, accion: "CERRADO", creadoEn: cerradoEn });
    if (estado === "DESPACHADO") {
      eventos.push({ usuarioId: supervisor.id, accion: "DESPACHADO", creadoEn: new Date(cerradoEn.getTime() + 2 * 60 * 60 * 1000) });
    }
    if (estado === "ANULADO") {
      eventos.push({
        usuarioId: admin.id,
        accion: "ANULADO",
        detalle: "Cajas mal contadas, se rehízo el pallet",
        creadoEn: new Date(cerradoEn.getTime() + 30 * 60 * 1000),
      });
    }

    await db.pallet.create({
      data: {
        codigo: `P-${String(i + 1).padStart(5, "0")}`,
        loteId: lote.id,
        turnoId: turno.id,
        trabajadorId: trabajador.id,
        calibre: CALIBRES[Math.floor(azar() * CALIBRES.length)],
        cajas,
        estado,
        tarifaAplicada: seCerro ? tarifaEn(cerradoEn) : null,
        creadoEn,
        eventos: { create: eventos },
      },
    });
  }

  console.log(`Seed listo: 3 usuarios, ${lotes.length} lotes, ${turnos.length} turnos y 40 pallets.`);
  console.log(`Contraseña de los usuarios de prueba: ${PASSWORD_DEMO}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
