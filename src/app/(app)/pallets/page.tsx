import { Proximamente } from "@/components/Proximamente";
import { exigirRol } from "@/lib/sesion";

export default async function Pagina() {
  await exigirRol("ADMIN", "SUPERVISOR");
  return <Proximamente titulo="Pallets" semana={2} descripcion="Lista con filtros por fecha, lote, estado y trabajador." />;
}
