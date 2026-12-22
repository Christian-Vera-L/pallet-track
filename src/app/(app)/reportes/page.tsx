import { Proximamente } from "@/components/Proximamente";
import { exigirRol } from "@/lib/sesion";

export default async function Pagina() {
  await exigirRol("ADMIN", "SUPERVISOR");
  return <Proximamente titulo="Reportes" semana={3} descripcion="Rango de fechas y descarga en Excel." />;
}
