import "server-only";
import { db } from "@/lib/db";
import { fechaHoyChile, inicioDiaChile, sumarDias } from "@/lib/fechas";
import type { PalletProduccion } from "@/lib/pago";

// Única consulta de producción: la usan el panel, el reporte, el Excel y "Mi producción",
// así sus totales siempre coinciden. Trae los pallets creados entre dos días de Chile (ambos incluidos).
export async function produccionEntre(desde: string, hasta: string, filtro: { trabajadorId?: string } = {}) {
  const pallets = await db.pallet.findMany({
    where: {
      creadoEn: { gte: inicioDiaChile(desde), lt: inicioDiaChile(sumarDias(hasta, 1)) },
      ...(filtro.trabajadorId && { trabajadorId: filtro.trabajadorId }),
    },
    orderBy: { creadoEn: "asc" },
    select: {
      id: true,
      codigo: true,
      calibre: true,
      cajas: true,
      estado: true,
      tarifaAplicada: true,
      creadoEn: true,
      trabajadorId: true,
      trabajador: { select: { nombre: true } },
      lote: { select: { codigo: true, variedad: true, productor: true } },
      turno: { select: { tipo: true } },
    },
  });

  return pallets.map((p) => ({
    ...p,
    trabajador: p.trabajador.nombre,
    dia: fechaHoyChile(p.creadoEn),
  })) satisfies PalletProduccion[];
}

export type PalletDeProduccion = Awaited<ReturnType<typeof produccionEntre>>[number];

// Últimos 7 días, hoy incluido.
export function ultimaSemana(): { desde: string; hasta: string } {
  const hasta = fechaHoyChile();
  return { desde: sumarDias(hasta, -6), hasta };
}
