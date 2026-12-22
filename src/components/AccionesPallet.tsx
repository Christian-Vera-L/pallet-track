"use client";

import { useActionState, useState } from "react";
import { cambiarEstado, editarPallet } from "@/acciones/pallets";
import type { AccionPallet } from "@/lib/estados";
import { CALIBRES, ESTADO_INICIAL } from "@/lib/validaciones";
import { Boton, Campo, claseInput, Mensaje } from "./ui";

function BotonEstado({ palletId, accion, texto }: { palletId: string; accion: AccionPallet; texto: string }) {
  const [estado, enviar, pendiente] = useActionState(cambiarEstado, ESTADO_INICIAL);
  return (
    <form action={enviar} className="flex flex-col gap-2">
      <input type="hidden" name="palletId" value={palletId} />
      <input type="hidden" name="accion" value={accion} />
      <Boton pendiente={pendiente}>{texto}</Boton>
      {estado.mensaje && <Mensaje ok={estado.ok}>{estado.mensaje}</Mensaje>}
    </form>
  );
}

function FormularioAnular({ palletId }: { palletId: string }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, enviar, pendiente] = useActionState(cambiarEstado, ESTADO_INICIAL);

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="rounded-md px-4 py-3 font-medium text-red-700 hover:bg-red-50">
        Anular pallet
      </button>
    );
  }
  return (
    <form action={enviar} className="flex flex-col gap-2 rounded-md border border-red-200 p-3">
      <input type="hidden" name="palletId" value={palletId} />
      <input type="hidden" name="accion" value="anular" />
      <Campo etiqueta="Motivo de la anulación" nombre="motivo" errores={estado.errores}>
        <textarea name="motivo" rows={2} defaultValue={estado.valores?.motivo} className={claseInput} />
      </Campo>
      <div className="flex gap-2">
        <Boton pendiente={pendiente} variante="peligro">
          Confirmar anulación
        </Boton>
        <button type="button" onClick={() => setAbierto(false)} className="rounded-md px-4 py-3 text-stone-600 hover:bg-stone-100">
          Cancelar
        </button>
      </div>
      {estado.mensaje && <Mensaje ok={estado.ok}>{estado.mensaje}</Mensaje>}
    </form>
  );
}

export function FormularioEditarPallet({
  pallet,
  lotes,
}: {
  pallet: { id: string; loteId: string; calibre: string; cajas: number };
  lotes: { id: string; etiqueta: string }[];
}) {
  const [estado, enviar, pendiente] = useActionState(editarPallet, ESTADO_INICIAL);
  const v = estado.ok ? {} : (estado.valores ?? {});
  const e = estado.errores;
  return (
    <form action={enviar} className="grid gap-3 sm:grid-cols-3">
      <input type="hidden" name="palletId" value={pallet.id} />
      <Campo etiqueta="Lote" nombre="loteId" errores={e}>
        <select name="loteId" defaultValue={v.loteId ?? pallet.loteId} className={claseInput}>
          {lotes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.etiqueta}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Calibre" nombre="calibre" errores={e}>
        <select name="calibre" defaultValue={v.calibre ?? pallet.calibre} className={claseInput}>
          {CALIBRES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Cajas" nombre="cajas" errores={e}>
        <input name="cajas" inputMode="numeric" defaultValue={v.cajas ?? pallet.cajas} className={claseInput} />
      </Campo>
      <div className="sm:col-span-3">
        <Boton pendiente={pendiente} variante="secundario">
          Guardar cambios
        </Boton>
      </div>
      {estado.mensaje && (
        <div className="sm:col-span-3">
          <Mensaje ok={estado.ok}>{estado.mensaje}</Mensaje>
        </div>
      )}
    </form>
  );
}

export function AccionesEstado({ palletId, acciones }: { palletId: string; acciones: AccionPallet[] }) {
  return (
    <div className="flex flex-col gap-3">
      {acciones.includes("cerrar") && <BotonEstado palletId={palletId} accion="cerrar" texto="Cerrar pallet" />}
      {acciones.includes("despachar") && <BotonEstado palletId={palletId} accion="despachar" texto="Despachar" />}
      {acciones.includes("anular") && <FormularioAnular palletId={palletId} />}
    </div>
  );
}
