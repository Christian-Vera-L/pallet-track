import Link from "next/link";
import { FormularioPallet } from "@/components/FormularioPallet";
import { Tarjeta } from "@/components/ui";
import { db } from "@/lib/db";
import { exigirPermiso } from "@/lib/sesion";

export default async function NuevoPallet() {
  const usuario = await exigirPermiso("pallets:crear");

  const turno = await db.turno.findFirst({ where: { cerradoEn: null }, orderBy: { abiertoEn: "desc" } });
  if (!turno) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Nuevo pallet</h1>
        <Tarjeta>
          <p className="font-medium">No hay un turno abierto</p>
          <p className="mt-1 text-sm text-stone-600">Los pallets se registran dentro de un turno. Pide al supervisor que abra uno.</p>
          {usuario.rol !== "TRABAJADOR" && (
            <Link href="/turnos" className="mt-3 inline-block font-medium text-emerald-700 underline">
              Abrir turno
            </Link>
          )}
        </Tarjeta>
      </div>
    );
  }

  const [lotes, trabajadores] = await Promise.all([
    db.lote.findMany({ orderBy: { fechaRecepcion: "desc" }, take: 50, select: { id: true, codigo: true, variedad: true } }),
    // El trabajador no elige: el pallet queda a su nombre.
    usuario.rol === "TRABAJADOR"
      ? null
      : db.usuario.findMany({ where: { rol: "TRABAJADOR", activo: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <h1 className="text-2xl font-semibold">Nuevo pallet</h1>
      <Tarjeta>
        <FormularioPallet
          lotes={lotes.map((l) => ({ id: l.id, etiqueta: `${l.codigo} · ${l.variedad}` }))}
          trabajadores={trabajadores?.map((t) => ({ id: t.id, etiqueta: t.nombre })) ?? null}
        />
      </Tarjeta>
    </div>
  );
}
