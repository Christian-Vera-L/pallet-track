"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { esDuplicado } from "@/lib/errores-db";
import { aFechaSola, fechaHoyChile } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/sesion";
import { erroresDe, leerFormulario, turnoSchema, type EstadoFormulario } from "@/lib/validaciones";

export type EstadoTurno = EstadoFormulario & {
  turnoExistenteId?: string;
  palletsPendientes?: { id: string; codigo: string }[];
};

export async function abrirTurno(_previo: EstadoTurno, datos: FormData): Promise<EstadoTurno> {
  const usuario = await exigirPermiso("turnos:gestionar");

  const turno = turnoSchema.safeParse(leerFormulario(datos));
  if (!turno.success) return { ok: false, errores: erroresDe(turno.error) };

  // La fecha es la de Chile al abrir. El turno de noche la conserva aunque pase la medianoche.
  const fecha = aFechaSola(fechaHoyChile());
  try {
    await db.turno.create({ data: { fecha, tipo: turno.data.tipo, supervisorId: usuario.id } });
  } catch (error) {
    if (esDuplicado(error)) {
      const existente = await db.turno.findUnique({
        where: { fecha_tipo: { fecha, tipo: turno.data.tipo } },
        select: { id: true },
      });
      return {
        ok: false,
        mensaje: `Ya existe un turno de ${turno.data.tipo === "DIA" ? "día" : "noche"} para hoy`,
        turnoExistenteId: existente?.id,
      };
    }
    throw error;
  }

  refresh();
  return { ok: true, mensaje: "Turno abierto" };
}

export async function cerrarTurno(_previo: EstadoTurno, datos: FormData): Promise<EstadoTurno> {
  await exigirPermiso("turnos:gestionar");
  const turnoId = String(datos.get("turnoId") ?? "");

  const pendientes = await db.pallet.findMany({
    where: { turnoId, estado: "ARMANDO" },
    select: { id: true, codigo: true },
    orderBy: { codigo: "asc" },
  });
  if (pendientes.length > 0) {
    return {
      ok: false,
      mensaje: "No se puede cerrar: quedan pallets en armado",
      palletsPendientes: pendientes,
    };
  }

  // Solo cierra si sigue abierto, por si otro supervisor lo cerró recién.
  const { count } = await db.turno.updateMany({
    where: { id: turnoId, cerradoEn: null },
    data: { cerradoEn: new Date() },
  });
  if (count === 0) return { ok: false, mensaje: "Este turno ya estaba cerrado" };

  refresh();
  return { ok: true, mensaje: "Turno cerrado" };
}
