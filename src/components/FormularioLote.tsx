"use client";

import { useActionState } from "react";
import { crearLote } from "@/acciones/lotes";
import { ESTADO_INICIAL } from "@/lib/validaciones";
import { Boton, Campo, claseInput, Mensaje } from "./ui";

export function FormularioLote({ hoy }: { hoy: string }) {
  const [estado, accion, pendiente] = useActionState(crearLote, ESTADO_INICIAL);
  // Si hubo error se conserva lo escrito; si se creó, el formulario queda limpio.
  const v = estado.ok ? {} : (estado.valores ?? {});
  const e = estado.errores;

  return (
    <form action={accion} key={estado.ok ? estado.mensaje : "edicion"} className="grid gap-3 sm:grid-cols-2">
      <Campo etiqueta="Código" nombre="codigo" errores={e}>
        <input name="codigo" defaultValue={v.codigo} placeholder="L-2026-006" aria-invalid={!!e?.codigo} className={claseInput} />
      </Campo>
      <Campo etiqueta="Productor" nombre="productor" errores={e}>
        <input name="productor" defaultValue={v.productor} aria-invalid={!!e?.productor} className={claseInput} />
      </Campo>
      <Campo etiqueta="Variedad" nombre="variedad" errores={e}>
        <input name="variedad" defaultValue={v.variedad} placeholder="Lapins" aria-invalid={!!e?.variedad} className={claseInput} />
      </Campo>
      <Campo etiqueta="Kilos" nombre="kilos" errores={e}>
        <input name="kilos" inputMode="numeric" defaultValue={v.kilos} aria-invalid={!!e?.kilos} className={claseInput} />
      </Campo>
      <Campo etiqueta="Fecha de recepción" nombre="fechaRecepcion" errores={e}>
        <input
          name="fechaRecepcion"
          type="date"
          defaultValue={v.fechaRecepcion ?? hoy}
          aria-invalid={!!e?.fechaRecepcion}
          className={claseInput}
        />
      </Campo>
      <div className="flex flex-col justify-end gap-2">
        <Boton pendiente={pendiente}>Crear lote</Boton>
      </div>
      {estado.mensaje && (
        <div className="sm:col-span-2">
          <Mensaje ok={estado.ok}>{estado.mensaje}</Mensaje>
        </div>
      )}
    </form>
  );
}
