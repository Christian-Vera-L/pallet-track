"use client";

import { useActionState, useState } from "react";
import { crearPallet } from "@/acciones/pallets";
import { CALIBRES, ESTADO_INICIAL } from "@/lib/validaciones";
import { Boton, Campo, claseInput, Mensaje } from "./ui";

type Opcion = { id: string; etiqueta: string };

export function FormularioPallet({ lotes, trabajadores }: { lotes: Opcion[]; trabajadores: Opcion[] | null }) {
  const [estado, accion, pendiente] = useActionState(crearPallet, ESTADO_INICIAL);
  // Id único de este formulario: si se envía dos veces, el servidor crea un solo pallet.
  const [solicitudId] = useState(() => crypto.randomUUID());
  const v = estado.valores ?? {};
  const e = estado.errores;

  return (
    <form action={accion} className="flex flex-col gap-4">
      <input type="hidden" name="solicitudId" value={solicitudId} />

      {trabajadores && (
        <Campo etiqueta="Trabajador" nombre="trabajadorId" errores={e}>
          <select name="trabajadorId" defaultValue={v.trabajadorId ?? ""} aria-invalid={!!e?.trabajadorId} className={claseInput}>
            <option value="" disabled>
              Elige un trabajador
            </option>
            {trabajadores.map((t) => (
              <option key={t.id} value={t.id}>
                {t.etiqueta}
              </option>
            ))}
          </select>
        </Campo>
      )}

      <Campo etiqueta="Lote" nombre="loteId" errores={e}>
        <select name="loteId" defaultValue={v.loteId ?? ""} aria-invalid={!!e?.loteId} className={claseInput}>
          <option value="" disabled>
            Elige un lote
          </option>
          {lotes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.etiqueta}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Calibre" nombre="calibre" errores={e}>
        <select name="calibre" defaultValue={v.calibre ?? ""} aria-invalid={!!e?.calibre} className={claseInput}>
          <option value="" disabled>
            Elige un calibre
          </option>
          {CALIBRES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Cajas" nombre="cajas" errores={e}>
        <input name="cajas" inputMode="numeric" defaultValue={v.cajas} aria-invalid={!!e?.cajas} className={claseInput} />
      </Campo>

      <Boton pendiente={pendiente}>Crear pallet</Boton>
      {estado.mensaje && <Mensaje ok={estado.ok}>{estado.mensaje}</Mensaje>}
    </form>
  );
}
