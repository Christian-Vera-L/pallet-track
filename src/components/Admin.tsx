"use client";

import { useActionState } from "react";
import { cambiarActivo, crearTarifa, crearUsuario } from "@/acciones/admin";
import { ESTADO_INICIAL } from "@/lib/validaciones";
import { Boton, Campo, claseInput, Mensaje } from "./ui";

export function FormularioUsuario() {
  const [estado, accion, pendiente] = useActionState(crearUsuario, ESTADO_INICIAL);
  const v = estado.ok ? {} : (estado.valores ?? {});
  const e = estado.errores;
  return (
    <form action={accion} key={estado.ok ? estado.mensaje : "edicion"} className="grid gap-3 sm:grid-cols-2">
      <Campo etiqueta="Nombre" nombre="nombre" errores={e}>
        <input name="nombre" defaultValue={v.nombre} className={claseInput} />
      </Campo>
      <Campo etiqueta="Email" nombre="email" errores={e}>
        <input name="email" type="email" defaultValue={v.email} className={claseInput} />
      </Campo>
      <Campo etiqueta="Contraseña inicial" nombre="password" errores={e}>
        <input name="password" type="password" autoComplete="new-password" className={claseInput} />
      </Campo>
      <Campo etiqueta="Rol" nombre="rol" errores={e}>
        <select name="rol" defaultValue={v.rol ?? "TRABAJADOR"} className={claseInput}>
          <option value="TRABAJADOR">Trabajador</option>
          <option value="SUPERVISOR">Supervisor</option>
          <option value="ADMIN">Administrador</option>
        </select>
      </Campo>
      <div className="sm:col-span-2">
        <Boton pendiente={pendiente}>Crear usuario</Boton>
      </div>
      {estado.mensaje && (
        <div className="sm:col-span-2">
          <Mensaje ok={estado.ok}>{estado.mensaje}</Mensaje>
        </div>
      )}
    </form>
  );
}

export function FormularioTarifa({ hoy }: { hoy: string }) {
  const [estado, accion, pendiente] = useActionState(crearTarifa, ESTADO_INICIAL);
  const v = estado.ok ? {} : (estado.valores ?? {});
  const e = estado.errores;
  return (
    <form action={accion} key={estado.ok ? estado.mensaje : "edicion"} className="grid gap-3 sm:grid-cols-3">
      <Campo etiqueta="Monto por caja ($)" nombre="montoPorCaja" errores={e}>
        <input name="montoPorCaja" inputMode="numeric" defaultValue={v.montoPorCaja} className={claseInput} />
      </Campo>
      <Campo etiqueta="Vigente desde" nombre="vigenteDesde" errores={e}>
        <input name="vigenteDesde" type="date" defaultValue={v.vigenteDesde ?? hoy} className={claseInput} />
      </Campo>
      <div className="flex flex-col justify-end">
        <Boton pendiente={pendiente}>Crear tarifa</Boton>
      </div>
      {estado.mensaje && (
        <div className="sm:col-span-3">
          <Mensaje ok={estado.ok}>{estado.mensaje}</Mensaje>
        </div>
      )}
    </form>
  );
}

export function BotonActivo({ usuarioId, activo }: { usuarioId: string; activo: boolean }) {
  const [estado, accion, pendiente] = useActionState(cambiarActivo, ESTADO_INICIAL);
  return (
    <form action={accion} className="flex flex-col items-end gap-1">
      <input type="hidden" name="usuarioId" value={usuarioId} />
      <input type="hidden" name="activo" value={String(!activo)} />
      <button
        type="submit"
        disabled={pendiente}
        className="rounded-md px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-100 disabled:opacity-60"
      >
        {activo ? "Desactivar" : "Reactivar"}
      </button>
      {estado.mensaje && !estado.ok && <span className="text-sm text-red-700">{estado.mensaje}</span>}
    </form>
  );
}
