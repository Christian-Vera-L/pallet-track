import { defineConfig, devices } from "@playwright/test";

// Tests end-to-end contra la app real y una base de datos de prueba.
// Antes de empezar se vuelve a cargar el seed, así que cada corrida parte igual.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  globalSetup: "./e2e/preparar.ts",
  use: {
    baseURL: "http://localhost:3100",
    locale: "es-CL",
    timezoneId: "America/Santiago",
    trace: "retain-on-failure",
  },
  projects: [
    // Celular de 375 px: el ancho mínimo que exige el proyecto para el trabajador.
    { name: "celular", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 800 } } },
  ],
  webServer: {
    command: "npm run start -- -p 3100",
    url: "http://localhost:3100/login",
    reuseExistingServer: !process.env.CI,
    env: { NEXTAUTH_URL: "http://localhost:3100" },
  },
});
