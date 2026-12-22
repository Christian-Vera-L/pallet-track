import { Proximamente } from "@/components/Proximamente";
import { exigirRol } from "@/lib/sesion";

export default async function Pagina() {
  await exigirRol("ADMIN", "SUPERVISOR", "TRABAJADOR");
  return <Proximamente titulo="Nuevo pallet" semana={2} descripcion="Lote, calibre y cajas." />;
}
