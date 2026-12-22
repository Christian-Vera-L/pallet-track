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
