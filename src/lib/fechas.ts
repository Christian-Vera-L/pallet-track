// El servidor corre en UTC, pero el packing trabaja con la hora de Chile.
export const ZONA_HORARIA = "America/Santiago";

// Fecha de hoy en Chile como "AAAA-MM-DD".
export function fechaHoyChile(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_HORARIA }).format(ahora);
}

// Convierte "AAAA-MM-DD" en la fecha que guarda una columna @db.Date (medianoche UTC).
export function aFechaSola(texto: string): Date {
  return new Date(`${texto}T00:00:00.000Z`);
}

// Instante en que empieza "AAAA-MM-DD" en Chile (medianoche local, 3 o 4 horas después
// de la medianoche UTC según el horario de verano).
export function inicioDiaChile(texto: string): Date {
  const medianocheUtc = aFechaSola(texto);
  const enChile = new Date(medianocheUtc.toLocaleString("en-US", { timeZone: ZONA_HORARIA }));
  const enUtc = new Date(medianocheUtc.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(medianocheUtc.getTime() + (enUtc.getTime() - enChile.getTime()));
}

// Muestra una fecha @db.Date sin que la zona horaria la corra un día.
export function mostrarFechaSola(fecha: Date): string {
  return fecha.toLocaleDateString("es-CL", { timeZone: "UTC" });
}

export function mostrarFechaHora(fecha: Date): string {
  return fecha.toLocaleString("es-CL", {
    timeZone: ZONA_HORARIA,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function mostrarFecha(fecha: Date): string {
  return fecha.toLocaleDateString("es-CL", { timeZone: ZONA_HORARIA });
}

// Suma días a "AAAA-MM-DD" y devuelve el mismo formato.
export function sumarDias(texto: string, dias: number): string {
  const fecha = aFechaSola(texto);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

// Lista de días entre dos fechas, ambas incluidas.
export function diasEntre(desde: string, hasta: string): string[] {
  const dias: string[] = [];
  for (let dia = desde; dia <= hasta; dia = sumarDias(dia, 1)) dias.push(dia);
  return dias;
}

// "lun 21" para el eje del gráfico.
export function etiquetaDia(texto: string): string {
  return aFechaSola(texto).toLocaleDateString("es-CL", { timeZone: "UTC", weekday: "short", day: "numeric" });
}
