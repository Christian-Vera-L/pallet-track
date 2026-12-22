"use server";

import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { esDuplicado } from "@/lib/errores-db";
import { inicioDiaChile } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/sesion";
import {
  erroresDe,
  leerFormulario,
  tarifaSchema,
  usuarioSchema,
  type EstadoFormulario,
} from "@/lib/validaciones";

export async function crearUsuario(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  await exigirPermiso("usuarios:gestionar");

  const valores = leerFormulario(datos);
  const usuario = usuarioSchema.safeParse(valores);
  // La contraseña nunca vuelve al navegador, ni siquiera si hay error.
  const valoresSinPassword = { ...valores };
  delete valoresSinPassword.password;
  if (!usuario.success) return { ok: false, errores: erroresDe(usuario.error), valores: valoresSinPassword };

  const { password, ...resto } = usuario.data;
  try {
    await db.usuario.create({ data: { ...resto, passwordHash: await bcrypt.hash(password, 10) } });
  } catch (error) {
    if (esDuplicado(error)) {
      return { ok: false, errores: { email: ["Ya existe un usuario con este email"] }, valores: valoresSinPassword };
    }
    throw error;
  }

  refresh();
  return { ok: true, mensaje: `Usuario ${resto.nombre} creado` };
}

// Los usuarios no se borran: se desactivan y se pueden reactivar.
export async function cambiarActivo(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  const admin = await exigirPermiso("usuarios:gestionar");
  const usuarioId = String(datos.get("usuarioId") ?? "");
  const activo = datos.get("activo") === "true";

  if (usuarioId === admin.id && !activo) {
    return { ok: false, mensaje: "No puedes desactivar tu propia cuenta" };
  }

  const { count } = await db.usuario.updateMany({ where: { id: usuarioId }, data: { activo } });
  if (count === 0) return { ok: false, mensaje: "Usuario no encontrado" };

  refresh();
  return { ok: true, mensaje: activo ? "Usuario reactivado" : "Usuario desactivado" };
}

// Las tarifas nunca se editan: cada cambio es una tarifa nueva con su fecha de inicio.
export async function crearTarifa(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  await exigirPermiso("tarifas:gestionar");

  const valores = leerFormulario(datos);
  const tarifa = tarifaSchema.safeParse(valores);
  if (!tarifa.success) return { ok: false, errores: erroresDe(tarifa.error), valores };

  // La tarifa rige desde la medianoche de Chile del día elegido.
  await db.tarifa.create({
    data: { montoPorCaja: tarifa.data.montoPorCaja, vigenteDesde: inicioDiaChile(tarifa.data.vigenteDesde) },
  });

  refresh();
  return { ok: true, mensaje: "Tarifa creada" };
}
