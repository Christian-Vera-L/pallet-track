import type { DefaultSession } from "next-auth";
import type { Rol } from "@/lib/permisos";

declare module "next-auth" {
  interface User {
    rol: Rol;
  }

  interface Session {
    user: { id: string; rol: Rol } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    rol: Rol;
  }
}
