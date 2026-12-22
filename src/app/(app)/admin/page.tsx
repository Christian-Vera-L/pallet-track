import { BotonActivo, FormularioTarifa, FormularioUsuario } from "@/components/Admin";
import { Tarjeta } from "@/components/ui";
import { db } from "@/lib/db";
import { fechaHoyChile, mostrarFecha } from "@/lib/fechas";
import { pesos } from "@/lib/pago";
import { NOMBRE_ROL } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export default async function Admin() {
  const admin = await exigirRol("ADMIN");

  const [usuarios, tarifas] = await Promise.all([
    db.usuario.findMany({
      orderBy: [{ activo: "desc" }, { rol: "asc" }, { nombre: "asc" }],
      select: { id: true, nombre: true, email: true, rol: true, activo: true },
    }),
    db.tarifa.findMany({ orderBy: { vigenteDesde: "desc" } }),
  ]);
  const ahora = new Date();
  const vigente = tarifas.find((t) => t.vigenteDesde <= ahora);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Administración</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Tarifas</h2>
        <p className="text-sm text-stone-600">
          Las tarifas no se editan: se crea una nueva con su fecha de inicio. Cada pallet guarda la tarifa vigente al
          cerrarse, así que un cambio no altera lo ya trabajado.
        </p>
        <Tarjeta>
          <FormularioTarifa hoy={fechaHoyChile()} />
        </Tarjeta>
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {tarifas.map((t) => (
            <li key={t.id} className="flex justify-between px-4 py-3 text-sm">
              <span>
                Desde {mostrarFecha(t.vigenteDesde)}
                {t.vigenteDesde > ahora && <span className="text-stone-500"> · programada</span>}
              </span>
              <span className="tabular-nums">
                {pesos(t.montoPorCaja)} por caja
                {t.id === vigente?.id && <span className="ml-2 font-medium text-emerald-700">vigente</span>}
              </span>
            </li>
          ))}
          {tarifas.length === 0 && (
            <li className="px-4 py-6 text-center text-stone-500">Sin tarifas: no se podrán cerrar pallets.</li>
          )}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Usuarios</h2>
        <Tarjeta>
          <FormularioUsuario />
        </Tarjeta>
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {usuarios.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div className={u.activo ? "" : "opacity-60"}>
                <p className="font-medium">
                  {u.nombre}
                  {!u.activo && <span className="font-normal text-stone-500"> · desactivado</span>}
                </p>
                <p className="text-stone-500">
                  {u.email} · {NOMBRE_ROL[u.rol]}
                </p>
              </div>
              {u.id !== admin.id && <BotonActivo usuarioId={u.id} activo={u.activo} />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
