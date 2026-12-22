import Link from "next/link";
import { db } from "@/lib/db";
import { pesos, resumenPago } from "@/lib/pago";
import { exigirPermiso } from "@/lib/sesion";

const ETIQUETA_ESTADO = {
  ARMANDO: "En armado",
  CERRADO: "Cerrado",
  DESPACHADO: "Despachado",
  ANULADO: "Anulado",
} as const;

export default async function MiProduccion() {
  const usuario = await exigirPermiso("produccion:ver-propia");

  // Solo los pallets del usuario de la sesión: el id nunca viene del navegador.
  const pallets = await db.pallet.findMany({
    where: { trabajadorId: usuario.id },
    orderBy: { creadoEn: "desc" },
    select: {
      id: true,
      codigo: true,
      calibre: true,
      cajas: true,
      estado: true,
      tarifaAplicada: true,
      creadoEn: true,
      lote: { select: { codigo: true } },
    },
  });
  const resumen = resumenPago(pallets);

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Mi producción</h1>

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
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{pesos(resumen.monto)}</dd>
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
                Lote {p.lote.codigo} · calibre {p.calibre} · {p.creadoEn.toLocaleDateString("es-CL")}
              </p>
            </div>
            <div className="text-right">
              <p className="tabular-nums">{p.cajas} cajas</p>
              <p className="text-stone-500">{ETIQUETA_ESTADO[p.estado]}</p>
            </div>
          </li>
        ))}
        {pallets.length === 0 && <li className="px-4 py-6 text-center text-stone-500">Aún no tienes pallets.</li>}
      </ul>
    </section>
  );
}
