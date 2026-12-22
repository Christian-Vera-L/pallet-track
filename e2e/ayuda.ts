import { expect, type Page } from "@playwright/test";

export const USUARIOS = {
  admin: "admin@pallettrack.demo",
  supervisor: "supervisor@pallettrack.demo",
  trabajador: "trabajador@pallettrack.demo",
} as const;

export async function entrar(page: Page, quien: keyof typeof USUARIOS) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(USUARIOS[quien]);
  await page.getByLabel("Contraseña").fill("demo1234");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

// Crea un pallet desde /pallets/nuevo y deja la página en su ficha.
export async function crearPallet(page: Page, opciones: { cajas: string; trabajador?: string }) {
  await page.goto("/pallets/nuevo");
  if (opciones.trabajador) await page.getByLabel("Trabajador").selectOption({ label: opciones.trabajador });
  await page.getByLabel("Lote").selectOption({ index: 1 });
  await page.getByLabel("Calibre").selectOption("XL");
  await page.getByLabel("Cajas").fill(opciones.cajas);
  await page.getByRole("button", { name: "Crear pallet" }).click();
  await expect(page).toHaveURL(/\/p\/[^/]+$/);
}
