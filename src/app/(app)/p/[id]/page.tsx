import { forbidden, notFound } from "next/navigation";
import { AccionesEstado, FormularioEditarPallet } from "@/components/AccionesPallet";
import { Tarjeta } from "@/components/ui";
import { db } from "@/lib/db";
import { accionesDisponibles, esEditable, ETIQUETA_ESTADO, type AccionPallet } from "@/lib/estados";
import { mostrarFechaHora, mostrarFechaSola } from "@/lib/fechas";
import { pesos } from "@/lib/pago";
import { puede, type Accion } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

const PERMISO: Record<AccionPallet, Accion> = {
  cerrar: "pallets:cerrar",
  despachar: "pallets:despachar",
  anular: "pallets:anular",
};

const COLOR_ESTADO = {
  ARMANDO: "bg-amber-100 text-amber-900",
  CERRADO: "bg-sky-100 text-sky-900",
  DESPACHADO: "bg-emerald-100 text-emerald-900",
  ANULADO: "bg-stone-200 text-stone-700",
} as const;

// Ficha del pallet. Es la página que abrirá el QR (semana 3).
export default async function FichaPallet({ params }: PageProps<"/p/[id]">) {
  const usuario = await exigirRol("ADMIN", "SUPERVISOR", "TRABAJADOR");
  const { id } = await params;

  const pallet = await db.pallet.findUnique({
    where: { id },
    include: {
      lote: true,
      turno: { select: { fecha: true, tipo: true } },
      trabajador: { select: { id: true, nombre: true } },
      eventos: { orderBy: { creadoEn: "asc" }, include: { usuario: { select: { nombre: true } } } },
    },
  });
  if (!pallet) notFound();

  // Un trabajador solo ve sus propios pallets.
  const esPropio = pallet.trabajadorId === usuario.id;
  if (usuario.rol === "TRABAJADOR" && !esPropio) forbidden();

  const acciones = accionesDisponibles(pallet.estado).filter((a) => puede(usuario.rol, PERMISO[a]));
  const puedeEditar =
    esEditable(pallet.estado) && puede(usuario.rol, "pallets:editar") && (usuario.rol !== "TRABAJADOR" || esPropio);
  // El supervisor no ve montos de pago.
  const verPago = usuario.rol === "ADMIN" || (usuario.rol === "TRABAJADOR" && esPropio);
  const lotes = puedeEditar
    ? await db.lote.findMany({ orderBy: { fechaRecepcion: "desc" }, take: 50, select: { id: true, codigo: true, variedad: true } })
    : [];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-mono text-2xl font-semibold">{pallet.codigo}</h1>
        <span data-testid="estado-pallet" className={`rounded-full px-3 py-1 text-sm font-medium ${COLOR_ESTADO[pallet.estado]}`}>
          {ETIQUETA_ESTADO[pallet.estado]}
        </span>
      </div>

      <Tarjeta>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-stone-500">Cajas</dt>
            <dd className="text-2xl font-semibold tabular-nums">{pallet.cajas}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Calibre</dt>
            <dd className="text-2xl font-semibold">{pallet.calibre}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Trabajador</dt>
            <dd className="font-medium">{pallet.trabajador.nombre}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Lote</dt>
            <dd className="font-mono">{pallet.lote.codigo}</dd>
            <dd className="text-stone-500">
              {pallet.lote.variedad} · {pallet.lote.productor}
            </dd>
          </div>
          <div>
            <dt className="text-stone-500">Turno</dt>
            <dd>
              {pallet.turno.tipo === "DIA" ? "Día" : "Noche"} {mostrarFechaSola(pallet.turno.fecha)}
            </dd>
          </div>
          {verPago && pallet.tarifaAplicada !== null && (
            <div>
              <dt className="text-stone-500">Pago</dt>
              <dd className="font-medium tabular-nums">{pesos(pallet.cajas * pallet.tarifaAplicada)}</dd>
              <dd className="text-stone-500">{pesos(pallet.tarifaAplicada)} por caja</dd>
            </div>
          )}
        </dl>
      </Tarjeta>

      {puedeEditar && (
        <Tarjeta titulo="Corregir antes de cerrar">
          <FormularioEditarPallet
            pallet={{ id: pallet.id, loteId: pallet.loteId, calibre: pallet.calibre, cajas: pallet.cajas }}
            lotes={lotes.map((l) => ({ id: l.id, etiqueta: `${l.codigo} · ${l.variedad}` }))}
          />
        </Tarjeta>
      )}

      {acciones.length > 0 && (
        <Tarjeta titulo="Acciones">
          <AccionesEstado palletId={pallet.id} acciones={acciones} />
        </Tarjeta>
      )}

      <Tarjeta titulo="Historial">
        <ol className="flex flex-col gap-3 border-l-2 border-stone-200 pl-4 text-sm">
          {pallet.eventos.map((evento) => (
            <li key={evento.id}>
              <p>
                <span className="font-medium">{evento.accion.charAt(0) + evento.accion.slice(1).toLowerCase()}</span> por{" "}
                {evento.usuario.nombre}
              </p>
              {evento.detalle && (
                <p className="text-stone-600">
                  {/* El supervisor no ve la tarifa que quedó registrada al cerrar. */}
                  {evento.accion === "CERRADO" && !verPago ? "" : evento.detalle}
                </p>
              )}
              <p className="text-stone-500">{mostrarFechaHora(evento.creadoEn)}</p>
            </li>
          ))}
        </ol>
      </Tarjeta>
    </div>
  );
}
