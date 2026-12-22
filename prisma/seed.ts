// Carga los datos de demo en la base de DATABASE_URL. Borra lo que haya.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { cargarDatosDemo, PASSWORD_DEMO } from "../src/lib/datos-demo";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

cargarDatosDemo(db)
  .then((r) => {
    console.log(`Seed listo: ${r.usuarios} usuarios, ${r.lotes} lotes, ${r.turnos} turnos y ${r.pallets} pallets.`);
    console.log(`Contraseña de los usuarios de prueba: ${PASSWORD_DEMO}`);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
