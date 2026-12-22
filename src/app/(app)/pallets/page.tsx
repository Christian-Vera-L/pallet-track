import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { claseInput } from "@/components/ui";
import { db } from "@/lib/db";
import { ETIQUETA_ESTADO, type EstadoPallet } from "@/lib/estados";
import { inicioDiaChile, mostrarFechaHora } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/sesion";

const ESTADOS = Object.keys(ETIQUETA_ESTADO) as EstadoPallet[];

function texto(valor: string | string[] | undefined) {
  return typeof valor === "string" ? valor : "";
}

export default async function Pallets({ searchParams }: PageProps<"/pallets">) {
  await exigirPermiso("produccion:ver-toda");
  const params = await searchParams;
  const filtro = {
    fecha: texto(params.fecha),
    lote: texto(params.lote),
    estado: texto(params.estado),
    trabajador: texto(params.trabajador),
    turno: texto(params.turno),
  };

  const where: Prisma.PalletWhereInput = {};
  if (/^\d{4}-\d{2}-\d{2}$/.test(filtro.fecha)) {
    const desde = inicioDiaChile(filtro.fecha);
    where.creadoEn = { gte: desde, lt: new Date(desde.getTime() + 24 * 60 * 60 * 1000) };
  }
  if (filtro.lote) where.loteId = filtro.lote;
  if (ESTADOS.includes(filtro.estado as EstadoPallet)) where.estado = filtro.estado as EstadoPallet;
  if (filtro.trabajador) where.trabajadorId = filtro.trabajador;
  if (filtro.turno) where.turnoId = filtro.turno;

  const [pallets, lotes, trabajadores] = await Promise.all([
    db.pallet.findMany({
      where,
      orderBy: { creadoEn: "desc" },
      take: 200,
      select: {
        id: true,
        codigo: true,
        calibre: true,
        cajas: true,
        estado: true,
        creadoEn: true,
        lote: { select: { codigo: true } },
        trabajador: { select: { nombre: true } },
      },
    }),
    db.lote.findMany({ orderBy: { codigo: "desc" }, select: { id: true, codigo: true } }),
    db.usuario.findMany({ where: { rol: "TRABAJADOR" }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  ]);
  const totalCajas = pallets.filter((p) => p.estado !== "ANULADO").reduce((suma, p) => suma + p.cajas, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Pallets</h1>
        <Link href="/pallets/nuevo" className="rounded-md bg-emerald-700 px-4 py-2.5 font-medium text-white hover:bg-emerald-800">
          Nuevo pallet
        </Link>
      </div>

      <form className="grid gap-2 sm:grid-cols-5">
        {filtro.turno && <input type="hidden" name="turno" value={filtro.turno} />}
        <input type="date" name="fecha" defaultValue={filtro.fecha} aria-label="Fecha" className={claseInput} />
        <select name="lote" defaultValue={filtro.lote} aria-label="Lote" className={claseInput}>
          <option value="">Todos los lotes</option>
          {lotes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.codigo}
            </option>
          ))}
        </select>
        <select name="estado" defaultValue={filtro.estado} aria-label="Estado" className={claseInput}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {ETIQUETA_ESTADO[e]}
            </option>
          ))}
        </select>
        <select name="trabajador" defaultValue={filtro.trabajador} aria-label="Trabajador" className={claseInput}>
          <option value="">Todos los trabajadores</option>
          {trabajadores.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="flex-1 rounded-md bg-stone-800 px-4 py-2.5 font-medium text-white hover:bg-stone-900">
            Filtrar
          </button>
          <Link href="/pallets" className="rounded-md px-3 py-2.5 text-stone-600 hover:bg-stone-100">
            Limpiar
          </Link>
        </div>
      </form>

      <p className="text-sm text-stone-600">
        {pallets.length} pallets · {totalCajas.toLocaleString("es-CL")} cajas sin contar anulados
        {filtro.turno && " · filtrado por turno"}
      </p>

      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 text-stone-600">
            <tr>
              <th className="px-4 py-2 font-medium">Código</th>
              <th className="px-4 py-2 font-medium">Lote</th>
              <th className="px-4 py-2 font-medium">Trabajador</th>
              <th className="px-4 py-2 font-medium">Calibre</th>
              <th className="px-4 py-2 text-right font-medium">Cajas</th>
              <th className="px-4 py-2 font-medium">Estado</th>
              <th className="px-4 py-2 font-medium">Creado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {pallets.map((p) => (
              <tr key={p.id} className="hover:bg-stone-50">
                <td className="px-4 py-2">
                  <Link href={`/p/${p.id}`} className="font-mono font-medium text-emerald-700 underline">
                    {p.codigo}
                  </Link>
                </td>
                <td className="px-4 py-2 font-mono">{p.lote.codigo}</td>
                <td className="px-4 py-2">{p.trabajador.nombre}</td>
                <td className="px-4 py-2">{p.calibre}</td>
                <td className="px-4 py-2 text-right tabular-nums">{p.cajas}</td>
                <td className="px-4 py-2">{ETIQUETA_ESTADO[p.estado]}</td>
                <td className="px-4 py-2 whitespace-nowrap text-stone-500">{mostrarFechaHora(p.creadoEn)}</td>
              </tr>
            ))}
            {pallets.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-stone-500">
                  Sin pallets con estos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
