// Cálculo del pago por trato. Función pura, sin base de datos, para poder probarla.
// Montos en pesos chilenos enteros.

export type PalletParaPago = {
  estado: "ARMANDO" | "CERRADO" | "DESPACHADO" | "ANULADO";
  cajas: number;
  tarifaAplicada: number | null;
};

// Solo suman los pallets cerrados o despachados. La tarifa es la que se copió al cerrar.
export function cuentaParaPago(pallet: PalletParaPago): boolean {
  return (pallet.estado === "CERRADO" || pallet.estado === "DESPACHADO") && pallet.tarifaAplicada !== null;
}

export function pagoPallet(pallet: PalletParaPago): number {
  return cuentaParaPago(pallet) ? pallet.cajas * (pallet.tarifaAplicada ?? 0) : 0;
}

export function resumenPago(pallets: readonly PalletParaPago[]) {
  const validos = pallets.filter(cuentaParaPago);
  return {
    pallets: validos.length,
    cajas: validos.reduce((total, p) => total + p.cajas, 0),
    monto: validos.reduce((total, p) => total + pagoPallet(p), 0),
  };
}

const formatoPesos = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

export function pesos(monto: number): string {
  return formatoPesos.format(monto);
}

export type PalletProduccion = PalletParaPago & {
  trabajadorId: string;
  trabajador: string;
  dia: string; // "AAAA-MM-DD" en hora de Chile
};

export type FilaTrabajador = { trabajadorId: string; trabajador: string; pallets: number; cajas: number; monto: number };

// Producción y pago por trabajador, ordenado por cajas. Solo cuentan los cerrados o despachados.
export function porTrabajador(pallets: readonly PalletProduccion[]): FilaTrabajador[] {
  const grupos = new Map<string, PalletProduccion[]>();
  for (const p of pallets) grupos.set(p.trabajadorId, [...(grupos.get(p.trabajadorId) ?? []), p]);
  return [...grupos.values()]
    .map((grupo) => ({ trabajadorId: grupo[0].trabajadorId, trabajador: grupo[0].trabajador, ...resumenPago(grupo) }))
    .filter((fila) => fila.pallets > 0)
    .sort((a, b) => b.cajas - a.cajas || a.trabajador.localeCompare(b.trabajador));
}

// Cajas producidas por día, incluidos los días sin producción, para el gráfico.
export function cajasPorDia(pallets: readonly PalletProduccion[], dias: readonly string[]) {
  return dias.map((dia) => ({ dia, cajas: resumenPago(pallets.filter((p) => p.dia === dia)).cajas }));
}
