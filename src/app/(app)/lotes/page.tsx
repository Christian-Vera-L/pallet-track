import { FormularioLote } from "@/components/FormularioLote";
import { Tarjeta, claseInput } from "@/components/ui";
import { db } from "@/lib/db";
import { fechaHoyChile, mostrarFechaSola } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/sesion";

export default async function Lotes({ searchParams }: PageProps<"/lotes">) {
  await exigirPermiso("lotes:crear");
  const { q } = await searchParams;
  const busqueda = typeof q === "string" ? q.trim() : "";

  const lotes = await db.lote.findMany({
    where: busqueda
      ? {
          OR: [
            { codigo: { contains: busqueda, mode: "insensitive" } },
            { productor: { contains: busqueda, mode: "insensitive" } },
            { variedad: { contains: busqueda, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { fechaRecepcion: "desc" },
    take: 100,
    include: { _count: { select: { pallets: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Lotes</h1>

      <Tarjeta titulo="Nuevo lote">
        <FormularioLote hoy={fechaHoyChile()} />
      </Tarjeta>

      <form role="search" className="flex gap-2">
        <input
          name="q"
          defaultValue={busqueda}
          placeholder="Buscar por código, productor o variedad"
          aria-label="Buscar lotes"
          className={claseInput}
        />
        <button type="submit" className="rounded-md border border-stone-300 bg-white px-4 font-medium hover:bg-stone-100">
          Buscar
        </button>
      </form>

      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
        {lotes.map((lote) => (
          <li key={lote.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <div>
              <p className="font-mono font-medium">{lote.codigo}</p>
              <p className="text-stone-500">
                {lote.productor} · {lote.variedad} · {lote.kilos.toLocaleString("es-CL")} kg
              </p>
            </div>
            <div className="text-right text-stone-600">
              <p>Recibido {mostrarFechaSola(lote.fechaRecepcion)}</p>
              <p>{lote._count.pallets} pallets</p>
            </div>
          </li>
        ))}
        {lotes.length === 0 && (
          <li className="px-4 py-6 text-center text-stone-500">
            {busqueda ? `Sin lotes que coincidan con “${busqueda}”.` : "Aún no hay lotes."}
          </li>
        )}
      </ul>
    </div>
  );
}
