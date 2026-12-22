// Matriz de permisos de PalletTrack. Es la única fuente de verdad:
// el servidor la consulta en cada acción y el menú se arma a partir de ella.
// Ocultar un botón en la pantalla no basta.

export const ROLES = ["ADMIN", "SUPERVISOR", "TRABAJADOR"] as const;
export type Rol = (typeof ROLES)[number];

export const NOMBRE_ROL: Record<Rol, string> = {
  ADMIN: "Administrador",
  SUPERVISOR: "Supervisor",
  TRABAJADOR: "Trabajador",
};

export type Accion =
  | "usuarios:gestionar"
  | "tarifas:gestionar"
  | "lotes:crear"
  | "turnos:gestionar"
  | "pallets:crear"
  | "pallets:editar"
  | "pallets:cerrar"
  | "pallets:anular"
  | "pallets:despachar"
  | "produccion:ver-toda"
  | "produccion:ver-propia"
  | "pagos:ver-todos"
  | "pagos:ver-propios"
  | "reportes:exportar";

const PERMISOS: Record<Rol, readonly Accion[]> = {
  ADMIN: [
    "usuarios:gestionar",
    "tarifas:gestionar",
    "lotes:crear",
    "turnos:gestionar",
    "pallets:crear",
    "pallets:editar",
    "pallets:cerrar",
    "pallets:anular",
    "pallets:despachar",
    "produccion:ver-toda",
    "pagos:ver-todos",
    "reportes:exportar",
  ],
  SUPERVISOR: [
    "lotes:crear",
    "turnos:gestionar",
    "pallets:crear",
    "pallets:editar",
    "pallets:cerrar",
    "pallets:anular",
    "pallets:despachar",
    "produccion:ver-toda",
    // Exporta a Excel, pero sin tarifas ni montos.
    "reportes:exportar",
  ],
  TRABAJADOR: [
    // Crear y editar solo pallets a su nombre: el dueño se valida en cada acción.
    "pallets:crear",
    "pallets:editar",
    "produccion:ver-propia",
    "pagos:ver-propios",
  ],
};

export function puede(rol: Rol, accion: Accion): boolean {
  return PERMISOS[rol].includes(accion);
}

export type ItemMenu = { href: string; etiqueta: string; roles: readonly Rol[] };

const MENU: readonly ItemMenu[] = [
  { href: "/panel", etiqueta: "Panel", roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/lotes", etiqueta: "Lotes", roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/turnos", etiqueta: "Turnos", roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/pallets", etiqueta: "Pallets", roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/pallets/nuevo", etiqueta: "Nuevo pallet", roles: ["ADMIN", "SUPERVISOR", "TRABAJADOR"] },
  { href: "/mi-produccion", etiqueta: "Mi producción", roles: ["TRABAJADOR"] },
  { href: "/reportes", etiqueta: "Reportes", roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/admin", etiqueta: "Administración", roles: ["ADMIN"] },
];

export function menuPara(rol: Rol): ItemMenu[] {
  return MENU.filter((item) => item.roles.includes(rol));
}

// Página de inicio de cada rol después de entrar.
export function inicioPara(rol: Rol): string {
  return rol === "TRABAJADOR" ? "/mi-produccion" : "/panel";
}

// Solo acepta rutas internas, para que ?callbackUrl= no sirva para redirigir a otro sitio.
export function rutaSegura(destino: string | null | undefined): string | null {
  if (!destino || !destino.startsWith("/") || destino.startsWith("//") || destino.includes("\\")) {
    return null;
  }
  return destino;
}
