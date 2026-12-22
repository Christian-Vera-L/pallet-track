import "server-only";
import { getServerSession } from "next-auth";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { puede, type Accion, type Rol } from "@/lib/permisos";

export type UsuarioActual = { id: string; nombre: string; email: string; rol: Rol };

// Lee la sesión y vuelve a consultar el usuario en la base: si lo desactivaron
// o le cambiaron el rol, el cambio se aplica de inmediato, sin esperar a que venza el token.
export const usuarioActual = cache(async (): Promise<UsuarioActual | null> => {
  const sesion = await getServerSession(authOptions);
  if (!sesion?.user?.id) return null;

  const usuario = await db.usuario.findUnique({
    where: { id: sesion.user.id },
    select: { id: true, nombre: true, email: true, rol: true, activo: true },
  });
  if (!usuario || !usuario.activo) return null;

  return { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol };
});

// Función única para validar el rol en el servidor.
// Úsala al inicio de cada página, Server Action y Route Handler protegido.
// Sin sesión redirige a /login; con sesión pero sin permiso responde 403.
export async function exigirRol(...roles: Rol[]): Promise<UsuarioActual> {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/login");
  if (!roles.includes(usuario.rol)) forbidden();
  return usuario;
}

// Igual que exigirRol, pero a partir de una acción de la matriz de permisos.
export async function exigirPermiso(accion: Accion): Promise<UsuarioActual> {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/login");
  if (!puede(usuario.rol, accion)) forbidden();
  return usuario;
}
