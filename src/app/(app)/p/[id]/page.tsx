import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { AccionesEstado, FormularioEditarPallet } from "@/components/AccionesPallet";
import { Tarjeta } from "@/components/ui";
import { db } from "@/lib/db";
import { accionesDisponibles, esEditable, ETIQUETA_ESTADO, type AccionPallet } from "@/lib/estados";
import { mostrarFechaHora, mostrarFechaSola } from "@/lib/fechas";
import { pesos } from "@/lib/pago";
import { puede, type Accion } from "@/lib/permisos";
import { qrSvg, urlPallet } from "@/lib/qr";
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

// Ficha del pallet: es la página que abre el QR. Diseñada primero para celular.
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
  const qr = await qrSvg(await urlPallet(pallet.id));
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

      <Tarjeta>
        <details open={pallet.estado === "ARMANDO"} className="group">
          <summary className="cursor-pointer list-none font-medium marker:hidden">
            <span className="group-open:hidden">Ver código QR</span>
            <span className="hidden group-open:inline">Código QR</span>
          </summary>
          <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
            <div
              role="img"
              aria-label={`Código QR del pallet ${pallet.codigo}`}
              className="w-48 shrink-0 [&_svg]:h-auto [&_svg]:w-full"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <div className="flex flex-col gap-2 text-sm text-stone-600">
              <p>Muestra este código al supervisor o pégalo en el pallet. Al escanearlo con la cámara se abre esta ficha.</p>
              <Link
                href={`/p/${pallet.id}/etiqueta`}
                className="self-start rounded-md border border-stone-300 bg-white px-4 py-2.5 font-medium text-stone-800 hover:bg-stone-100"
              >
                Imprimir etiqueta
              </Link>
            </div>
          </div>
        </details>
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
