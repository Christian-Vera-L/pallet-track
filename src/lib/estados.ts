// Máquina de estados del pallet. Función pura: se prueba sin base de datos.
//
// ARMANDO ──cerrar──▶ CERRADO ──despachar──▶ DESPACHADO
//    │                   │
//    └──anular──▶ ANULADO ◀──anular──┘
//
// DESPACHADO y ANULADO son finales: nadie los cambia.

export type EstadoPallet = "ARMANDO" | "CERRADO" | "DESPACHADO" | "ANULADO";
export type AccionPallet = "cerrar" | "despachar" | "anular";

const TRANSICIONES: Record<AccionPallet, { desde: readonly EstadoPallet[]; hacia: EstadoPallet }> = {
  cerrar: { desde: ["ARMANDO"], hacia: "CERRADO" },
  despachar: { desde: ["CERRADO"], hacia: "DESPACHADO" },
  anular: { desde: ["ARMANDO", "CERRADO"], hacia: "ANULADO" },
};

export function estadoDestino(accion: AccionPallet): EstadoPallet {
  return TRANSICIONES[accion].hacia;
}

export function estadosDesde(accion: AccionPallet): readonly EstadoPallet[] {
  return TRANSICIONES[accion].desde;
}

export function puedeAplicar(accion: AccionPallet, estado: EstadoPallet): boolean {
  return TRANSICIONES[accion].desde.includes(estado);
}

export function accionesDisponibles(estado: EstadoPallet): AccionPallet[] {
  return (Object.keys(TRANSICIONES) as AccionPallet[]).filter((accion) => puedeAplicar(accion, estado));
}

// Solo se editan lote, calibre y cajas mientras el pallet se está armando.
export function esEditable(estado: EstadoPallet): boolean {
  return estado === "ARMANDO";
}

export const ETIQUETA_ESTADO: Record<EstadoPallet, string> = {
  ARMANDO: "En armado",
  CERRADO: "Cerrado",
  DESPACHADO: "Despachado",
  ANULADO: "Anulado",
};

// Mensaje cuando la acción ya no aplica, por ejemplo si otro supervisor se adelantó.
export function motivoRechazo(accion: AccionPallet, estado: EstadoPallet): string {
  if (accion === "cerrar" && estado === "CERRADO") return "Este pallet ya fue cerrado";
  if (accion === "despachar" && estado === "DESPACHADO") return "Este pallet ya fue despachado";
  if (accion === "anular" && estado === "DESPACHADO") return "Un pallet despachado no se puede anular";
  if (estado === "ANULADO") return "Este pallet está anulado";
  if (accion === "despachar" && estado === "ARMANDO") return "Primero hay que cerrar el pallet";
  return `No se puede ${accion} un pallet ${ETIQUETA_ESTADO[estado].toLowerCase()}`;
}
