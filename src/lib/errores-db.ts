import { Prisma } from "@/generated/prisma/client";

// P2002: se violó una restricción única (código de lote repetido, turno duplicado, etc.).
export function esDuplicado(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
