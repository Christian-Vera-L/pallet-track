import { db } from "@/lib/db";
import { exigirPermiso } from "@/lib/sesion";

const ESTADOS = [
  { clave: "ARMANDO", etiqueta: "En armado" },
  { clave: "CERRADO", etiqueta: "Cerrados" },
  { clave: "DESPACHADO", etiqueta: "Despachados" },
  { clave: "ANULADO", etiqueta: "Anulados" },
] as const;

export default async function Panel() {
  await exigirPermiso("produccion:ver-toda");

  const [porEstado, turnoAbierto] = await Promise.all([
    db.pallet.groupBy({ by: ["estado"], _count: { _all: true }, _sum: { cajas: true } }),
    db.turno.findFirst({
      where: { cerradoEn: null },
      orderBy: { abiertoEn: "desc" },
      include: { supervisor: { select: { nombre: true } } },
    }),
  ]);

  const resumen = new Map(porEstado.map((fila) => [fila.estado, fila]));

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Panel</h1>
        <p className="mt-1 text-stone-600">
          {turnoAbierto
            ? `Turno ${turnoAbierto.tipo === "DIA" ? "de día" : "de noche"} abierto por ${turnoAbierto.supervisor.nombre}.`
            : "No hay turnos abiertos."}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ESTADOS.map(({ clave, etiqueta }) => {
          const fila = resumen.get(clave);
          return (
            <div key={clave} className="rounded-lg border border-stone-200 bg-white p-4">
              <dt className="text-sm text-stone-600">{etiqueta}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">{fila?._count._all ?? 0}</dd>
              <dd className="text-sm text-stone-500 tabular-nums">{(fila?._sum.cajas ?? 0).toLocaleString("es-CL")} cajas</dd>
            </div>
          );
        })}
      </dl>

      <p className="text-sm text-stone-500">Los gráficos semanales llegan en la semana 3.</p>
    </section>
  );
}
