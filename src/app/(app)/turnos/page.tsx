import { Proximamente } from "@/components/Proximamente";
import { exigirRol } from "@/lib/sesion";

export default async function Pagina() {
  await exigirRol("ADMIN", "SUPERVISOR");
  return <Proximamente titulo="Turnos" semana={2} descripcion="Turno abierto, historial y botón de cierre." />;
}
