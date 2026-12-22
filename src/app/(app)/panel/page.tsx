import Link from "next/link";
import { GraficoCajas } from "@/components/GraficoCajas";
import { Tarjeta } from "@/components/ui";
import { db } from "@/lib/db";
import { ETIQUETA_ESTADO, type EstadoPallet } from "@/lib/estados";
import { diasEntre, etiquetaDia, fechaHoyChile } from "@/lib/fechas";
import { cajasPorDia, pesos, porTrabajador, resumenPago } from "@/lib/pago";
import { produccionEntre, ultimaSemana } from "@/lib/produccion";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";

const ESTADOS: EstadoPallet[] = ["ARMANDO", "CERRADO", "DESPACHADO", "ANULADO"];

export default async function Panel() {
  const usuario = await exigirPermiso("produccion:ver-toda");
  const verPago = puede(usuario.rol, "pagos:ver-todos");

  const semana = ultimaSemana();
  const hoy = fechaHoyChile();
  const [pallets, turnoAbierto] = await Promise.all([
    produccionEntre(semana.desde, semana.hasta),
    db.turno.findFirst({
      where: { cerradoEn: null },
      orderBy: { abiertoEn: "desc" },
      include: { supervisor: { select: { nombre: true } } },
    }),
  ]);

  const deHoy = pallets.filter((p) => p.dia === hoy);
  const producidoHoy = resumenPago(deHoy);
  const producidoSemana = resumenPago(pallets);
  const grafico = cajasPorDia(pallets, diasEntre(semana.desde, semana.hasta)).map((d) => ({
    ...d,
    etiqueta: etiquetaDia(d.dia),
  }));
  const trabajadores = porTrabajador(pallets);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Panel</h1>
        <p className="mt-1 text-stone-600">
          {turnoAbierto
            ? `Turno ${turnoAbierto.tipo === "DIA" ? "de día" : "de noche"} abierto por ${turnoAbierto.supervisor.nombre}.`
            : "No hay turnos abiertos."}
        </p>
      </div>

      <section aria-labelledby="titulo-hoy" className="flex flex-col gap-3">
        <h2 id="titulo-hoy" className="text-lg font-medium">
          Hoy
        </h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="col-span-2 rounded-lg border border-stone-200 bg-white p-4 sm:col-span-1">
            <dt className="text-sm text-stone-600">Cajas producidas</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums">{producidoHoy.cajas.toLocaleString("es-CL")}</dd>
            <dd className="text-sm text-stone-500">en pallets cerrados o despachados</dd>
          </div>
          {ESTADOS.map((estado) => {
            const delEstado = deHoy.filter((p) => p.estado === estado);
            if (estado === "ANULADO" && delEstado.length === 0) return null;
            return (
              <div key={estado} className="rounded-lg border border-stone-200 bg-white p-4">
                <dt className="text-sm text-stone-600">{ETIQUETA_ESTADO[estado]}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  <Link href={`/pallets?fecha=${hoy}&estado=${estado}`} className="hover:underline">
                    {delEstado.length}
                  </Link>
                </dd>
                <dd className="text-sm text-stone-500">pallets</dd>
              </div>
            );
          })}
        </dl>
      </section>

      <Tarjeta titulo="Cajas producidas en los últimos 7 días">
        <p className="-mt-2 mb-3 text-sm text-stone-600">
          {producidoSemana.cajas.toLocaleString("es-CL")} cajas en {producidoSemana.pallets} pallets cerrados o despachados.
        </p>
        <GraficoCajas datos={grafico} />
      </Tarjeta>

      <Tarjeta titulo="Producción por trabajador, últimos 7 días">
        {trabajadores.length === 0 ? (
          <p className="text-sm text-stone-500">Sin producción esta semana.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-stone-600">
              <tr>
                <th className="py-2 font-medium">Trabajador</th>
                <th className="py-2 text-right font-medium">Pallets</th>
                <th className="py-2 text-right font-medium">Cajas</th>
                {verPago && <th className="py-2 text-right font-medium">Pago</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {trabajadores.map((t) => (
                <tr key={t.trabajadorId}>
                  <td className="py-2">{t.trabajador}</td>
                  <td className="py-2 text-right tabular-nums">{t.pallets}</td>
                  <td className="py-2 text-right tabular-nums">{t.cajas.toLocaleString("es-CL")}</td>
                  {verPago && <td className="py-2 text-right tabular-nums">{pesos(t.monto)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Link href="/reportes" className="mt-3 inline-block text-sm font-medium text-emerald-700 underline">
          Ver reporte y descargar Excel
        </Link>
      </Tarjeta>
    </div>
  );
}
