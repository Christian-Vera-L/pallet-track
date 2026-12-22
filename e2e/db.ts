import "dotenv/config";
import { Client } from "pg";

// Acceso directo a la base de prueba para preparar situaciones difíciles de armar
// desde la pantalla (por ejemplo, que no exista una tarifa vigente). Siempre se deshace al final.
export async function sql<T = Record<string, unknown>>(consulta: string, valores: unknown[] = []): Promise<T[]> {
  const cliente = new Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  try {
    return (await cliente.query(consulta, valores)).rows as T[];
  } finally {
    await cliente.end();
  }
}
