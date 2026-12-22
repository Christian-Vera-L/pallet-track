import { Proximamente } from "@/components/Proximamente";
import { exigirRol } from "@/lib/sesion";

export default async function Pagina() {
  await exigirRol("ADMIN", "SUPERVISOR");
  return <Proximamente titulo="Lotes" semana={2} descripcion="Lista, búsqueda y creación de lotes." />;
}
