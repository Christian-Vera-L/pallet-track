import { timingSafeEqual } from "node:crypto";
import { cargarDatosDemo } from "@/lib/datos-demo";
import { db } from "@/lib/db";

// Recarga diaria del demo público (la llama Vercel Cron, ver vercel.json).
// Borra todos los datos, así que exige dos cosas:
//   1. PERMITIR_RECARGA_DEMO=1, que solo se configura en el demo, nunca en un packing real.
//   2. El encabezado Authorization: Bearer <CRON_SECRET>, que Vercel envía solo.
export const maxDuration = 60;

function autorizado(cabecera: string | null): boolean {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || !cabecera) return false;
  const esperado = Buffer.from(`Bearer ${secreto}`);
  const recibido = Buffer.from(cabecera);
  return esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
}

export async function GET(request: Request) {
  if (process.env.PERMITIR_RECARGA_DEMO !== "1") {
    return new Response("La recarga del demo no está activada en este despliegue", { status: 404 });
  }
  if (!autorizado(request.headers.get("authorization"))) {
    return new Response("No autorizado", { status: 401 });
  }

  const resultado = await cargarDatosDemo(db);
  return Response.json({ ok: true, ...resultado });
}
