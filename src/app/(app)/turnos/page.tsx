import Link from "next/link";
import { BotonCerrarTurno, FormularioAbrirTurno } from "@/components/Turnos";
import { Tarjeta } from "@/components/ui";
import { db } from "@/lib/db";
import { mostrarFechaHora, mostrarFechaSola } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/sesion";

const TIPO = { DIA: "Día", NOCHE: "Noche" } as const;

export default async function Turnos() {
  await exigirPermiso("turnos:gestionar");

  const turnos = await db.turno.findMany({
    orderBy: [{ fecha: "desc" }, { abiertoEn: "desc" }],
    take: 30,
    include: {
      supervisor: { select: { nombre: true } },
      _count: { select: { pallets: true } },
      pallets: { where: { estado: "ARMANDO" }, select: { id: true } },
    },
  });
  const abiertos = turnos.filter((t) => !t.cerradoEn);
  const historial = turnos.filter((t) => t.cerradoEn);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Turnos</h1>

      {abiertos.map((turno) => (
        <Tarjeta key={turno.id} titulo={`Turno abierto · ${TIPO[turno.tipo]} ${mostrarFechaSola(turno.fecha)}`}>
          <p className="text-sm text-stone-600">
            Abierto por {turno.supervisor.nombre} el {mostrarFechaHora(turno.abiertoEn)}. {turno._count.pallets} pallets,{" "}
            {turno.pallets.length} en armado.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
            <Link
              href={`/pallets?turno=${turno.id}`}
              className="rounded-md px-4 py-3 text-center font-medium text-emerald-700 hover:bg-emerald-50"
            >
              Ver pallets
            </Link>
            <BotonCerrarTurno turnoId={turno.id} />
          </div>
        </Tarjeta>
      ))}

      <Tarjeta titulo="Abrir turno">
        {abiertos.length === 0 && <p className="mb-3 text-sm text-stone-600">No hay turnos abiertos. Sin turno no se pueden crear pallets.</p>}
        <FormularioAbrirTurno />
      </Tarjeta>

      <section>
        <h2 className="mb-3 text-lg font-medium">Historial</h2>
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {historial.map((turno) => (
            <li key={turno.id}>
              <Link href={`/pallets?turno=${turno.id}`} className="flex justify-between gap-2 px-4 py-3 text-sm hover:bg-stone-50">
                <span>
                  {TIPO[turno.tipo]} {mostrarFechaSola(turno.fecha)} · {turno.supervisor.nombre}
                </span>
                <span className="text-stone-500">{turno._count.pallets} pallets</span>
              </Link>
            </li>
          ))}
          {historial.length === 0 && <li className="px-4 py-6 text-center text-stone-500">Sin turnos cerrados.</li>}
        </ul>
      </section>
    </div>
  );
}
