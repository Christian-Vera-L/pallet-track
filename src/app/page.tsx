import { redirect } from "next/navigation";
import { inicioPara } from "@/lib/permisos";
import { usuarioActual } from "@/lib/sesion";

export default async function Inicio() {
  const usuario = await usuarioActual();
  redirect(usuario ? inicioPara(usuario.rol) : "/login");
}
