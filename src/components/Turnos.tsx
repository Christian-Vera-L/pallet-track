"use client";

import Link from "next/link";
import { useActionState } from "react";
import { abrirTurno, cerrarTurno, type EstadoTurno } from "@/acciones/turnos";
import { Boton, Mensaje } from "./ui";

const INICIAL: EstadoTurno = { ok: false };

export function FormularioAbrirTurno() {
  const [estado, accion, pendiente] = useActionState(abrirTurno, INICIAL);
  return (
    <form action={accion} className="flex flex-col gap-3">
      <fieldset className="flex gap-2">
        <legend className="mb-2 text-sm font-medium">Tipo de turno</legend>
        {[
          { valor: "DIA", etiqueta: "Día" },
          { valor: "NOCHE", etiqueta: "Noche" },
        ].map((t, i) => (
          <label
            key={t.valor}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-4 py-3 has-checked:border-emerald-700 has-checked:bg-emerald-50"
          >
            <input type="radio" name="tipo" value={t.valor} defaultChecked={i === 0} className="accent-emerald-700" />
            {t.etiqueta}
          </label>
        ))}
      </fieldset>
      <Boton pendiente={pendiente}>Abrir turno</Boton>
      {estado.mensaje && (
        <Mensaje ok={estado.ok}>
          {estado.mensaje}
          {estado.turnoExistenteId && (
            <>
              {" · "}
              <Link href={`/pallets?turno=${estado.turnoExistenteId}`} className="underline">
                Ver ese turno
              </Link>
            </>
          )}
        </Mensaje>
      )}
    </form>
  );
}

export function BotonCerrarTurno({ turnoId }: { turnoId: string }) {
  const [estado, accion, pendiente] = useActionState(cerrarTurno, INICIAL);
  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="turnoId" value={turnoId} />
      <Boton pendiente={pendiente} variante="secundario">
        Cerrar turno
      </Boton>
      {estado.mensaje && (
        <Mensaje ok={estado.ok}>
          {estado.mensaje}
          {estado.palletsPendientes && (
            <span className="mt-1 flex flex-wrap gap-x-3">
              {estado.palletsPendientes.map((p) => (
                <Link key={p.id} href={`/p/${p.id}`} className="font-mono underline">
                  {p.codigo}
                </Link>
              ))}
            </span>
          )}
        </Mensaje>
      )}
    </form>
  );
}
