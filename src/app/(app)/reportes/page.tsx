import { Campo, Tarjeta, claseInput } from "@/components/ui";
import { pesos, porTrabajador, resumenPago } from "@/lib/pago";
import { puede } from "@/lib/permisos";
import { produccionEntre, ultimaSemana } from "@/lib/produccion";
import { exigirPermiso } from "@/lib/sesion";
import { erroresDe, rangoSchema } from "@/lib/validaciones";

export default async function Reportes({ searchParams }: PageProps<"/reportes">) {
  const usuario = await exigirPermiso("reportes:exportar");
  const verPago = puede(usuario.rol, "pagos:ver-todos");

  const params = await searchParams;
  const pedido = {
    desde: typeof params.desde === "string" ? params.desde : ultimaSemana().desde,
    hasta: typeof params.hasta === "string" ? params.hasta : ultimaSemana().hasta,
  };
  const rango = rangoSchema.safeParse(pedido);
  const errores = rango.success ? undefined : erroresDe(rango.error);

  // Con un rango inválido no se consulta la base.
  const pallets = rango.success ? await produccionEntre(rango.data.desde, rango.data.hasta) : [];
  const filas = porTrabajador(pallets);
  const total = resumenPago(pallets);
  const hayDatos = total.pallets > 0;
  const urlExcel = `/reportes/excel?desde=${pedido.desde}&hasta=${pedido.hasta}`;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Reportes</h1>

      <form className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Campo etiqueta="Desde" nombre="desde" errores={errores}>
          <input type="date" name="desde" defaultValue={pedido.desde} aria-invalid={!!errores?.desde} className={claseInput} />
        </Campo>
        <Campo etiqueta="Hasta" nombre="hasta" errores={errores}>
          <input type="date" name="hasta" defaultValue={pedido.hasta} aria-invalid={!!errores?.hasta} className={claseInput} />
        </Campo>
        <button type="submit" className="rounded-md bg-stone-800 px-4 py-2.5 font-medium text-white hover:bg-stone-900 sm:mt-6">
          Ver reporte
        </button>
      </form>

      {rango.success && (
        <Tarjeta titulo="Producción por trabajador">
          {hayDatos ? (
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
                {filas.map((f) => (
                  <tr key={f.trabajadorId}>
                    <td className="py-2">{f.trabajador}</td>
                    <td className="py-2 text-right tabular-nums">{f.pallets}</td>
                    <td className="py-2 text-right tabular-nums">{f.cajas.toLocaleString("es-CL")}</td>
                    {verPago && <td className="py-2 text-right tabular-nums">{pesos(f.monto)}</td>}
                  </tr>
                ))}
                <tr className="border-t-2 border-stone-200 font-semibold">
                  <td className="py-2">Total</td>
                  <td className="py-2 text-right tabular-nums" data-testid="total-pallets">
                    {total.pallets}
                  </td>
                  <td className="py-2 text-right tabular-nums" data-testid="total-cajas">
                    {total.cajas.toLocaleString("es-CL")}
                  </td>
                  {verPago && <td className="py-2 text-right tabular-nums">{pesos(total.monto)}</td>}
                </tr>
              </tbody>
            </table>
          ) : (
            <p className="text-stone-600">Sin producción en estas fechas</p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {hayDatos ? (
              <a href={urlExcel} download className="rounded-md bg-emerald-700 px-4 py-3 font-medium text-white hover:bg-emerald-800">
                Descargar Excel
              </a>
            ) : (
              <button type="button" disabled className="rounded-md bg-emerald-700 px-4 py-3 font-medium text-white opacity-50">
                Descargar Excel
              </button>
            )}
            <p className="text-sm text-stone-500">
              Solo cuentan los pallets cerrados o despachados.
              {!verPago && " El archivo no incluye tarifas ni pagos."}
            </p>
          </div>
        </Tarjeta>
      )}
    </div>
  );
}
