import "server-only";
import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { z } from "zod";
import { db } from "@/lib/db";

const credencialesSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

// Hash para comparar aunque el email no exista: así la respuesta tarda lo mismo
// y no revela qué emails están registrados.
const HASH_FALSO = bcrypt.hashSync("usuario-inexistente", 10);

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Email y contraseña",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const datos = credencialesSchema.safeParse(credentials);
        if (!datos.success) return null;

        const usuario = await db.usuario.findUnique({ where: { email: datos.data.email } });
        const coincide = await bcrypt.compare(datos.data.password, usuario?.passwordHash ?? HASH_FALSO);

        // Usuario inexistente, contraseña incorrecta o cuenta desactivada:
        // todos reciben el mismo rechazo, sin decir cuál falló.
        if (!usuario || !coincide || !usuario.activo) return null;

        return { id: usuario.id, name: usuario.nombre, email: usuario.email, rol: usuario.rol };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.rol = user.rol;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.rol = token.rol;
      return session;
    },
  },
};
