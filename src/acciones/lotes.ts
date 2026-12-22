"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { esDuplicado } from "@/lib/errores-db";
import { aFechaSola } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/sesion";
import { erroresDe, leerFormulario, loteSchema, type EstadoFormulario } from "@/lib/validaciones";

export async function crearLote(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  await exigirPermiso("lotes:crear");

  const valores = leerFormulario(datos);
  const lote = loteSchema.safeParse(valores);
  if (!lote.success) return { ok: false, errores: erroresDe(lote.error), valores };

  try {
    await db.lote.create({
      data: { ...lote.data, fechaRecepcion: aFechaSola(lote.data.fechaRecepcion) },
    });
  } catch (error) {
    if (esDuplicado(error)) {
      return { ok: false, errores: { codigo: ["Ya existe un lote con este código"] }, valores };
    }
    throw error;
  }

  refresh();
  return { ok: true, mensaje: `Lote ${lote.data.codigo} creado` };
}
