import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { BotonImprimir } from "@/components/BotonImprimir";
import { db } from "@/lib/db";
import { ETIQUETA_ESTADO } from "@/lib/estados";
import { mostrarFechaHora } from "@/lib/fechas";
import { qrSvg, urlPallet } from "@/lib/qr";
import { exigirRol } from "@/lib/sesion";

// Etiqueta de 10 × 10 cm para pegar en el pallet. En pantalla se ve la vista previa;
// al imprimir solo sale la etiqueta.
export default async function EtiquetaPallet({ params }: PageProps<"/p/[id]/etiqueta">) {
  const usuario = await exigirRol("ADMIN", "SUPERVISOR", "TRABAJADOR");
  const { id } = await params;

  const pallet = await db.pallet.findUnique({
    where: { id },
    include: { lote: { select: { codigo: true, variedad: true } }, trabajador: { select: { nombre: true } } },
  });
  if (!pallet) notFound();
  if (usuario.rol === "TRABAJADOR" && pallet.trabajadorId !== usuario.id) forbidden();

  const qr = await qrSvg(await urlPallet(pallet.id));

  return (
    <div className="flex flex-col items-center gap-4">
      <style>{"@page { size: 100mm 100mm; margin: 0; }"}</style>

      <div className="flex w-full max-w-sm items-center justify-between gap-2 print:hidden">
        <Link href={`/p/${pallet.id}`} className="text-emerald-700 underline">
          Volver a la ficha
        </Link>
        <BotonImprimir />
      </div>

      <article
        aria-label={`Etiqueta del pallet ${pallet.codigo}`}
        className="flex h-[100mm] w-[100mm] flex-col items-center justify-between border border-dashed border-stone-400 bg-white p-[5mm] text-black print:border-0"
      >
        <p className="font-mono text-2xl font-bold tracking-wide">{pallet.codigo}</p>
        <div className="w-[58mm] [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
        <dl className="grid w-full grid-cols-3 gap-1 text-center text-sm">
          <div>
            <dt className="text-xs uppercase">Lote</dt>
            <dd className="font-mono font-semibold">{pallet.lote.codigo}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase">Calibre</dt>
            <dd className="font-semibold">{pallet.calibre}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase">Cajas</dt>
            <dd className="font-semibold">{pallet.cajas}</dd>
          </div>
        </dl>
        <p className="text-xs">
          {pallet.lote.variedad} · {pallet.trabajador.nombre} · {mostrarFechaHora(pallet.creadoEn)}
        </p>
      </article>

      {pallet.estado === "ARMANDO" && (
        <p className="max-w-sm text-center text-sm text-stone-600 print:hidden">
          El pallet sigue {ETIQUETA_ESTADO[pallet.estado].toLowerCase()}: si cambian las cajas, vuelve a imprimir la etiqueta.
        </p>
      )}
    </div>
  );
}
