import "server-only";
import ExcelJS from "exceljs";
import { ETIQUETA_ESTADO } from "@/lib/estados";
import { mostrarFechaHora } from "@/lib/fechas";
import { cuentaParaPago, pagoPallet, porTrabajador, resumenPago } from "@/lib/pago";
import type { PalletDeProduccion } from "@/lib/produccion";

const FORMATO_PESOS = '"$"#,##0';
const FORMATO_NUMERO = "#,##0";

// Arma el reporte de producción. Solo incluye pallets cerrados o despachados:
// son los que cuentan en el panel y en el pago, así los totales coinciden.
// Sin conMontos (supervisor), el archivo no lleva tarifas ni pagos.
export async function construirExcel(
  todos: readonly PalletDeProduccion[],
  opciones: { desde: string; hasta: string; conMontos: boolean },
): Promise<Buffer> {
  const pallets = todos.filter(cuentaParaPago);
  const libro = new ExcelJS.Workbook();
  libro.creator = "PalletTrack";
  libro.created = new Date();

  const resumen = libro.addWorksheet("Resumen");
  resumen.columns = [
    { header: "Trabajador", key: "trabajador", width: 28 },
    { header: "Pallets", key: "pallets", width: 10, style: { numFmt: FORMATO_NUMERO } },
    { header: "Cajas", key: "cajas", width: 12, style: { numFmt: FORMATO_NUMERO } },
    ...(opciones.conMontos ? [{ header: "Pago", key: "monto", width: 14, style: { numFmt: FORMATO_PESOS } }] : []),
  ];
  for (const fila of porTrabajador(pallets)) resumen.addRow(fila);
  const total = resumenPago(pallets);
  const filaTotal = resumen.addRow({ trabajador: "Total", ...total });
  filaTotal.font = { bold: true };

  const detalle = libro.addWorksheet("Pallets");
  detalle.columns = [
    { header: "Código", key: "codigo", width: 16 },
    { header: "Creado", key: "creado", width: 18 },
    { header: "Turno", key: "turno", width: 8 },
    { header: "Lote", key: "lote", width: 14 },
    { header: "Variedad", key: "variedad", width: 14 },
    { header: "Productor", key: "productor", width: 22 },
    { header: "Trabajador", key: "trabajador", width: 24 },
    { header: "Calibre", key: "calibre", width: 9 },
    { header: "Cajas", key: "cajas", width: 9, style: { numFmt: FORMATO_NUMERO } },
    { header: "Estado", key: "estado", width: 12 },
    ...(opciones.conMontos
      ? [
          { header: "Tarifa por caja", key: "tarifa", width: 14, style: { numFmt: FORMATO_PESOS } },
          { header: "Pago", key: "pago", width: 12, style: { numFmt: FORMATO_PESOS } },
        ]
      : []),
  ];
  for (const p of pallets) {
    detalle.addRow({
      codigo: p.codigo,
      creado: mostrarFechaHora(p.creadoEn),
      turno: p.turno.tipo === "DIA" ? "Día" : "Noche",
      lote: p.lote.codigo,
      variedad: p.lote.variedad,
      productor: p.lote.productor,
      trabajador: p.trabajador,
      calibre: p.calibre,
      cajas: p.cajas,
      estado: ETIQUETA_ESTADO[p.estado],
      ...(opciones.conMontos && { tarifa: p.tarifaAplicada, pago: pagoPallet(p) }),
    });
  }

  for (const hoja of [resumen, detalle]) {
    hoja.getRow(1).font = { bold: true };
    hoja.views = [{ state: "frozen", ySplit: 1 }];
  }
  resumen.addRow([]);
  resumen.addRow([`Período: ${opciones.desde} a ${opciones.hasta}. Solo pallets cerrados o despachados.`]);

  return Buffer.from(await libro.xlsx.writeBuffer());
}
