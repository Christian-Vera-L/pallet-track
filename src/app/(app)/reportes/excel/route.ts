import { construirExcel } from "@/lib/excel";
import { puede } from "@/lib/permisos";
import { produccionEntre } from "@/lib/produccion";
import { exigirPermiso } from "@/lib/sesion";
import { rangoSchema } from "@/lib/validaciones";

// Descarga del reporte. Valida rol y rango en el servidor, aunque la página ya lo haga.
export async function GET(request: Request) {
  const usuario = await exigirPermiso("reportes:exportar");

  const params = new URL(request.url).searchParams;
  const rango = rangoSchema.safeParse({ desde: params.get("desde"), hasta: params.get("hasta") });
  if (!rango.success) {
    return new Response(rango.error.issues[0].message, { status: 400 });
  }

  const pallets = await produccionEntre(rango.data.desde, rango.data.hasta);
  const archivo = await construirExcel(pallets, {
    ...rango.data,
    conMontos: puede(usuario.rol, "pagos:ver-todos"),
  });

  return new Response(new Uint8Array(archivo), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="produccion-${rango.data.desde}-a-${rango.data.hasta}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
