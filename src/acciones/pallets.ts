"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { esDuplicado } from "@/lib/errores-db";
import {
  esEditable,
  estadoDestino,
  estadosDesde,
  motivoRechazo,
  type AccionPallet,
  type EstadoPallet,
} from "@/lib/estados";
import { fechaHoyChile } from "@/lib/fechas";
import type { Accion } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import {
  anularSchema,
  editarPalletSchema,
  erroresDe,
  leerFormulario,
  palletSchema,
  type EstadoFormulario,
} from "@/lib/validaciones";

// Código legible y único: fecha de Chile + 4 caracteres al azar. Ej.: P-261222-7FK3.
function nuevoCodigo(): string {
  const fecha = fechaHoyChile().slice(2).replaceAll("-", "");
  const alfabeto = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const azar = Array.from(randomBytes(4), (b) => alfabeto[b % alfabeto.length]).join("");
  return `P-${fecha}-${azar}`;
}

export async function crearPallet(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  const usuario = await exigirPermiso("pallets:crear");

  const valores = leerFormulario(datos);
  const pallet = palletSchema.safeParse(valores);
  if (!pallet.success) return { ok: false, errores: erroresDe(pallet.error), valores };

  // Doble toque o reenvío del mismo formulario: se devuelve el pallet ya creado.
  const repetido = await db.pallet.findUnique({
    where: { solicitudId: pallet.data.solicitudId },
    select: { id: true },
  });
  if (repetido) redirect(`/p/${repetido.id}`);

  const turno = await db.turno.findFirst({
    where: { cerradoEn: null },
    orderBy: { abiertoEn: "desc" },
    select: { id: true },
  });
  if (!turno) return { ok: false, mensaje: "No hay un turno abierto. Pide al supervisor que abra uno.", valores };

  // El trabajador siempre crea a su nombre: lo que mande el formulario se ignora.
  let trabajadorId = usuario.id;
  if (usuario.rol !== "TRABAJADOR") {
    const elegido = await db.usuario.findFirst({
      where: { id: pallet.data.trabajadorId ?? "", rol: "TRABAJADOR", activo: true },
      select: { id: true },
    });
    if (!elegido) return { ok: false, errores: { trabajadorId: ["Elige un trabajador"] }, valores };
    trabajadorId = elegido.id;
  }

  const lote = await db.lote.findUnique({ where: { id: pallet.data.loteId }, select: { id: true } });
  if (!lote) return { ok: false, errores: { loteId: ["Elige un lote"] }, valores };

  let creadoId: string | null = null;
  for (let intento = 0; intento < 3 && !creadoId; intento++) {
    try {
      const creado = await db.pallet.create({
        data: {
          codigo: nuevoCodigo(),
          loteId: lote.id,
          turnoId: turno.id,
          trabajadorId,
          calibre: pallet.data.calibre,
          cajas: pallet.data.cajas,
          solicitudId: pallet.data.solicitudId,
          eventos: {
            create: { usuarioId: usuario.id, accion: "CREADO", detalle: `${pallet.data.cajas} cajas` },
          },
        },
        select: { id: true },
      });
      creadoId = creado.id;
    } catch (error) {
      if (!esDuplicado(error)) throw error;
      // Dos toques casi simultáneos: el otro ya lo creó con esta solicitud.
      const ganador = await db.pallet.findUnique({
        where: { solicitudId: pallet.data.solicitudId },
        select: { id: true },
      });
      if (ganador) redirect(`/p/${ganador.id}`);
      // Si no, chocó el código al azar: se reintenta con otro.
    }
  }
  if (!creadoId) return { ok: false, mensaje: "No se pudo crear el pallet. Intenta de nuevo.", valores };

  redirect(`/p/${creadoId}`);
}

export async function editarPallet(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  const usuario = await exigirPermiso("pallets:editar");
  const palletId = String(datos.get("palletId") ?? "");

  const valores = leerFormulario(datos);
  const cambios = editarPalletSchema.safeParse(valores);
  if (!cambios.success) return { ok: false, errores: erroresDe(cambios.error), valores };

  const actual = await db.pallet.findUnique({
    where: { id: palletId },
    select: { estado: true, trabajadorId: true, cajas: true, calibre: true, loteId: true },
  });
  if (!actual) return { ok: false, mensaje: "Pallet no encontrado" };
  if (usuario.rol === "TRABAJADOR" && actual.trabajadorId !== usuario.id) {
    return { ok: false, mensaje: "Solo puedes editar tus propios pallets" };
  }
  if (!esEditable(actual.estado)) return { ok: false, mensaje: "Solo se edita un pallet en armado" };

  const detalle = [
    actual.cajas !== cambios.data.cajas && `cajas ${actual.cajas} → ${cambios.data.cajas}`,
    actual.calibre !== cambios.data.calibre && `calibre ${actual.calibre} → ${cambios.data.calibre}`,
    actual.loteId !== cambios.data.loteId && "lote cambiado",
  ]
    .filter(Boolean)
    .join(", ");
  if (!detalle) return { ok: true, mensaje: "Sin cambios" };

  const actualizado = await db.$transaction(async (tx) => {
    // Solo actualiza si sigue en armado: si alguien lo cerró recién, no se pisa.
    const { count } = await tx.pallet.updateMany({
      where: { id: palletId, estado: "ARMANDO" },
      data: cambios.data,
    });
    if (count === 0) return false;
    await tx.eventoPallet.create({ data: { palletId, usuarioId: usuario.id, accion: "EDITADO", detalle } });
    return true;
  });
  if (!actualizado) return { ok: false, mensaje: "Este pallet ya no está en armado" };

  refresh();
  return { ok: true, mensaje: "Pallet actualizado" };
}

const PERMISO_ACCION: Record<AccionPallet, Accion> = {
  cerrar: "pallets:cerrar",
  despachar: "pallets:despachar",
  anular: "pallets:anular",
};

const NOMBRE_EVENTO: Record<AccionPallet, string> = {
  cerrar: "CERRADO",
  despachar: "DESPACHADO",
  anular: "ANULADO",
};

export async function cambiarEstado(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  const accion = String(datos.get("accion") ?? "") as AccionPallet;
  if (!(accion in PERMISO_ACCION)) return { ok: false, mensaje: "Acción inválida" };

  const usuario = await exigirPermiso(PERMISO_ACCION[accion]);
  const palletId = String(datos.get("palletId") ?? "");

  let motivo: string | undefined;
  if (accion === "anular") {
    const valores = leerFormulario(datos);
    const anulacion = anularSchema.safeParse(valores);
    if (!anulacion.success) return { ok: false, errores: erroresDe(anulacion.error), valores };
    motivo = anulacion.data.motivo;
  }

  const resultado = await db.$transaction(async (tx) => {
    let tarifaAplicada: number | undefined;
    if (accion === "cerrar") {
      // La tarifa vigente se copia al pallet: un cambio posterior no altera lo ya trabajado.
      const tarifa = await tx.tarifa.findFirst({
        where: { vigenteDesde: { lte: new Date() } },
        orderBy: { vigenteDesde: "desc" },
        select: { montoPorCaja: true },
      });
      if (!tarifa) return { ok: false, mensaje: "No hay una tarifa vigente. Avisa al administrador." };
      tarifaAplicada = tarifa.montoPorCaja;
    }

    // El cambio solo se aplica si el estado actual lo permite. Si dos supervisores
    // cierran a la vez, el primero cambia la fila y al segundo le llega count = 0.
    const { count } = await tx.pallet.updateMany({
      where: { id: palletId, estado: { in: [...estadosDesde(accion)] } },
      data: { estado: estadoDestino(accion), ...(tarifaAplicada !== undefined && { tarifaAplicada }) },
    });
    if (count === 0) {
      const actual = await tx.pallet.findUnique({ where: { id: palletId }, select: { estado: true } });
      if (!actual) return { ok: false, mensaje: "Pallet no encontrado" };
      return { ok: false, mensaje: motivoRechazo(accion, actual.estado as EstadoPallet) };
    }

    await tx.eventoPallet.create({
      data: {
        palletId,
        usuarioId: usuario.id,
        accion: NOMBRE_EVENTO[accion],
        detalle: accion === "cerrar" ? `Tarifa $${tarifaAplicada} por caja` : motivo,
      },
    });
    return { ok: true, mensaje: `Pallet ${NOMBRE_EVENTO[accion].toLowerCase()}` };
  });

  if (resultado.ok) refresh();
  return resultado;
}
