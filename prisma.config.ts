import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Sin .env, `prisma generate` (que corre en npm install) no necesita una base real.
    // migrate y seed sí fallan si la URL no apunta a una base existente.
    url: process.env.DATABASE_URL ?? "postgresql://sin-configurar@localhost:5432/sin-configurar",
  },
});
