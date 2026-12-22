import Link from "next/link";
import { Campo, claseInput } from "@/components/ui";
import { ETIQUETA_ESTADO } from "@/lib/estados";
import { mostrarFechaHora } from "@/lib/fechas";
import { pesos, resumenPago } from "@/lib/pago";
import { produccionEntre, ultimaSemana } from "@/lib/produccion";
import { exigirPermiso } from "@/lib/sesion";
import { erroresDe, rangoSchema } from "@/lib/validaciones";

export default async function MiProduccion({ searchParams }: PageProps<"/mi-produccion">) {
  const usuario = await exigirPermiso("produccion:ver-propia");

  const params = await searchParams;
  const pedido = {
    desde: typeof params.desde === "string" ? params.desde : ultimaSemana().desde,
    hasta: typeof params.hasta === "string" ? params.hasta : ultimaSemana().hasta,
  };
  const rango = rangoSchema.safeParse(pedido);
  const errores = rango.success ? undefined : erroresDe(rango.error);

  // Solo los pallets del usuario de la sesión: el id nunca viene del navegador.
  const pallets = rango.success
    ? (await produccionEntre(rango.data.desde, rango.data.hasta, { trabajadorId: usuario.id })).reverse()
    : [];
  const resumen = resumenPago(pallets);

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Mi producción</h1>

      <form className="grid grid-cols-2 items-start gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Campo etiqueta="Desde" nombre="desde" errores={errores}>
          <input type="date" name="desde" defaultValue={pedido.desde} className={claseInput} />
        </Campo>
        <Campo etiqueta="Hasta" nombre="hasta" errores={errores}>
          <input type="date" name="hasta" defaultValue={pedido.hasta} className={claseInput} />
        </Campo>
        <button
          type="submit"
          className="col-span-2 rounded-md bg-stone-800 px-4 py-2.5 font-medium text-white hover:bg-stone-900 sm:col-span-1 sm:mt-6"
        >
          Ver período
        </button>
      </form>

      <dl className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <dt className="text-sm text-stone-600">Pallets</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{resumen.pallets}</dd>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <dt className="text-sm text-stone-600">Cajas</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{resumen.cajas.toLocaleString("es-CL")}</dd>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <dt className="text-sm text-stone-600">Pago</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{pesos(resumen.monto)}</dd>
        </div>
      </dl>
      <p className="-mt-3 text-sm text-stone-500">Suman solo los pallets cerrados o despachados.</p>

      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
        {pallets.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <Link href={`/p/${p.id}`} className="font-mono font-medium text-emerald-700 underline">
                {p.codigo}
              </Link>
              <p className="text-stone-500">
                Lote {p.lote.codigo} · calibre {p.calibre} · {mostrarFechaHora(p.creadoEn)}
              </p>
            </div>
            <div className="text-right">
              <p className="tabular-nums">{p.cajas} cajas</p>
              <p className="text-stone-500">{ETIQUETA_ESTADO[p.estado]}</p>
            </div>
          </li>
        ))}
        {pallets.length === 0 && <li className="px-4 py-6 text-center text-stone-500">Sin pallets en este período.</li>}
      </ul>
    </section>
  );
}
