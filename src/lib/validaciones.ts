// Esquemas de Zod para todo lo que llega de un formulario. Se validan en el servidor.
import { z } from "zod";

const texto = (campo: string, max = 100) =>
  z
    .string({ error: `Ingresa ${campo}` })
    .trim()
    .min(1, { error: `Ingresa ${campo}` })
    .max(max, { error: `Máximo ${max} caracteres` });

// Enteros positivos escritos en un formulario: rechaza 0, negativos, decimales y texto.
const enteroPositivo = (campo: string, max: number) =>
  z
    .string({ error: `Ingresa ${campo}` })
    .trim()
    .regex(/^\d+$/, { error: `${campo[0].toUpperCase()}${campo.slice(1)} debe ser un número entero mayor que 0` })
    .transform(Number)
    .refine((n) => n > 0, { error: `${campo[0].toUpperCase()}${campo.slice(1)} debe ser mayor que 0` })
    .refine((n) => n <= max, { error: `Máximo ${max.toLocaleString("es-CL")}` });

const fecha = (campo: string) =>
  z
    .string({ error: `Ingresa ${campo}` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: `Ingresa ${campo}` });

export const CALIBRES = ["XL", "L", "J", "2J", "3J", "4J"] as const;

export const loteSchema = z.object({
  codigo: texto("el código", 30).transform((c) => c.toUpperCase()),
  productor: texto("el productor"),
  variedad: texto("la variedad", 50),
  kilos: enteroPositivo("los kilos", 1_000_000),
  fechaRecepcion: fecha("la fecha de recepción"),
});

export const turnoSchema = z.object({
  tipo: z.enum(["DIA", "NOCHE"], { error: "Elige día o noche" }),
});

export const palletSchema = z.object({
  loteId: z.string({ error: "Elige un lote" }).min(1, { error: "Elige un lote" }),
  calibre: z.enum(CALIBRES, { error: "Elige un calibre" }),
  cajas: enteroPositivo("las cajas", 500),
  // Solo lo usan administrador y supervisor. Para el trabajador se ignora: siempre es él.
  trabajadorId: z.string().optional(),
  solicitudId: z.uuid({ error: "Formulario inválido, recarga la página" }),
});

export const editarPalletSchema = z.object({
  loteId: z.string({ error: "Elige un lote" }).min(1, { error: "Elige un lote" }),
  calibre: z.enum(CALIBRES, { error: "Elige un calibre" }),
  cajas: enteroPositivo("las cajas", 500),
});

export const anularSchema = z.object({
  motivo: texto("el motivo", 300),
});

export const usuarioSchema = z.object({
  nombre: texto("el nombre"),
  email: z.email({ error: "Ingresa un email válido" }).trim().toLowerCase(),
  password: z.string().min(8, { error: "Mínimo 8 caracteres" }).max(72, { error: "Máximo 72 caracteres" }),
  rol: z.enum(["ADMIN", "SUPERVISOR", "TRABAJADOR"], { error: "Elige un rol" }),
});

export const tarifaSchema = z.object({
  montoPorCaja: enteroPositivo("el monto por caja", 100_000),
  vigenteDesde: fecha("la fecha de inicio"),
});

// Convierte FormData en objeto plano para pasarlo a Zod y para devolver lo escrito si hay error.
export function leerFormulario(datos: FormData): Record<string, string> {
  const objeto: Record<string, string> = {};
  for (const [clave, valor] of datos.entries()) {
    if (typeof valor === "string" && !clave.startsWith("$ACTION")) objeto[clave] = valor;
  }
  return objeto;
}

// Resultado común de las Server Actions con formulario.
export type EstadoFormulario = {
  ok: boolean;
  mensaje?: string;
  errores?: Record<string, string[] | undefined>;
  valores?: Record<string, string>;
};

export const ESTADO_INICIAL: EstadoFormulario = { ok: false };

export function erroresDe(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

const MAX_DIAS_RANGO = 366;

// Rango de fechas de reportes. Si la inicial es posterior a la final, no se consulta.
export const rangoSchema = z
  .object({ desde: fecha("la fecha inicial"), hasta: fecha("la fecha final") })
  .refine((r) => r.desde <= r.hasta, { error: "La fecha inicial es posterior a la final", path: ["desde"] })
  .refine((r) => (Date.parse(r.hasta) - Date.parse(r.desde)) / 86_400_000 < MAX_DIAS_RANGO, {
    error: "El rango no puede superar un año",
    path: ["hasta"],
  });
