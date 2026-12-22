import { db } from "@/lib/db";
import { pesos } from "@/lib/pago";
import { NOMBRE_ROL } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export default async function Admin() {
  await exigirRol("ADMIN");

  const [usuarios, tarifas] = await Promise.all([
    db.usuario.findMany({
      orderBy: [{ rol: "asc" }, { nombre: "asc" }],
      select: { id: true, nombre: true, email: true, rol: true, activo: true },
    }),
    db.tarifa.findMany({ orderBy: { vigenteDesde: "desc" } }),
  ]);
  const ahora = new Date();
  const vigente = tarifas.find((t) => t.vigenteDesde <= ahora);

  return (
    <section className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Administración</h1>

      <div>
        <h2 className="text-lg font-medium">Usuarios</h2>
        <ul className="mt-3 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {usuarios.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{u.nombre}</p>
                <p className="text-stone-500">{u.email}</p>
              </div>
              <span className="text-stone-600">
                {NOMBRE_ROL[u.rol]}
                {!u.activo && " · desactivado"}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="text-lg font-medium">Tarifas</h2>
        <p className="mt-1 text-sm text-stone-600">
          Las tarifas no se editan: se crea una nueva con su fecha de vigencia.
        </p>
        <ul className="mt-3 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {tarifas.map((t) => (
            <li key={t.id} className="flex justify-between px-4 py-3 text-sm">
              <span>Desde {t.vigenteDesde.toLocaleDateString("es-CL")}</span>
              <span className="tabular-nums">
                {pesos(t.montoPorCaja)} por caja{t.id === vigente?.id && " · vigente"}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-sm text-stone-500">Crear usuarios y tarifas llega en la semana 2.</p>
    </section>
  );
}
