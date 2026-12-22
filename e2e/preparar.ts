import { execSync } from "node:child_process";

// Deja la base con los datos de demo antes de cada corrida.
export default function preparar() {
  execSync("npx prisma db seed", { stdio: "inherit" });
}
