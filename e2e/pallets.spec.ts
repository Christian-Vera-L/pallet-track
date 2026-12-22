import { expect, test } from "@playwright/test";
import { crearPallet, entrar } from "./ayuda";

test.describe("recorrido de un pallet", () => {
  test("pasa de creado a despachado y el historial muestra quién hizo cada cambio", async ({ page }) => {
    await entrar(page, "supervisor");
    await crearPallet(page, { cajas: "95", trabajador: "Javiera Pérez" });
    await expect(page.getByTestId("estado-pallet")).toHaveText("En armado");

    // Al escanearlo, el supervisor ve que eran 100 cajas y corrige antes de cerrar.
    await page.getByLabel("Cajas").fill("100");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Pallet actualizado")).toBeVisible();

    await page.getByRole("button", { name: "Cerrar pallet" }).click();
    await expect(page.getByTestId("estado-pallet")).toHaveText("Cerrado");

    await page.getByRole("button", { name: "Despachar" }).click();
    await expect(page.getByTestId("estado-pallet")).toHaveText("Despachado");

    const historial = page.locator("ol");
    await expect(historial).toContainText("Creado por Rodrigo Soto");
    await expect(historial).toContainText("cajas 95 → 100");
    await expect(historial).toContainText("Cerrado por Rodrigo Soto");
    await expect(historial).toContainText("Despachado por Rodrigo Soto");

    // Un pallet despachado ya no tiene acciones.
    await expect(page.getByRole("button", { name: "Anular pallet" })).toHaveCount(0);
  });

  test("el supervisor no ve la tarifa ni el pago", async ({ page }) => {
    await entrar(page, "supervisor");
    await crearPallet(page, { cajas: "50", trabajador: "Javiera Pérez" });
    await page.getByRole("button", { name: "Cerrar pallet" }).click();
    await expect(page.getByTestId("estado-pallet")).toHaveText("Cerrado");
    await expect(page.getByText("por caja")).toHaveCount(0);
  });

  test("si dos supervisores cierran a la vez, el segundo ve que ya fue cerrado", async ({ browser }) => {
    const uno = await (await browser.newContext()).newPage();
    const dos = await (await browser.newContext()).newPage();
    await entrar(uno, "supervisor");
    await entrar(dos, "admin");

    await crearPallet(uno, { cajas: "80", trabajador: "Javiera Pérez" });
    await dos.goto(uno.url());

    await uno.getByRole("button", { name: "Cerrar pallet" }).click();
    await expect(uno.getByTestId("estado-pallet")).toHaveText("Cerrado");

    await dos.getByRole("button", { name: "Cerrar pallet" }).click();
    await expect(dos.getByText("Este pallet ya fue cerrado")).toBeVisible();
  });

  test("anular exige motivo y el motivo queda en el historial", async ({ page }) => {
    await entrar(page, "supervisor");
    await crearPallet(page, { cajas: "60", trabajador: "Javiera Pérez" });

    await page.getByRole("button", { name: "Anular pallet" }).click();
    await page.getByRole("button", { name: "Confirmar anulación" }).click();
    await expect(page.getByText("Ingresa el motivo")).toBeVisible();

    await page.getByLabel("Motivo de la anulación").fill("Pallet duplicado por error");
    await page.getByRole("button", { name: "Confirmar anulación" }).click();
    await expect(page.getByTestId("estado-pallet")).toHaveText("Anulado");
    await expect(page.locator("ol")).toContainText("Pallet duplicado por error");
  });
});

test.describe("validaciones al crear", () => {
  test("cajas en 0, negativas o con decimales dan error y no se guarda nada", async ({ page }) => {
    await entrar(page, "supervisor");
    for (const cajas of ["0", "-5", "10.5"]) {
      await page.goto("/pallets/nuevo");
      await page.getByLabel("Trabajador").selectOption({ label: "Javiera Pérez" });
      await page.getByLabel("Lote").selectOption({ index: 1 });
      await page.getByLabel("Calibre").selectOption("XL");
      await page.getByLabel("Cajas").fill(cajas);
      await page.getByRole("button", { name: "Crear pallet" }).click();
      await expect(page.getByText(/Las cajas debe/)).toBeVisible();
      await expect(page).toHaveURL(/\/pallets\/nuevo$/);
    }
  });

  test("doble envío del formulario crea un solo pallet", async ({ page }) => {
    await entrar(page, "supervisor");
    await page.goto("/pallets?estado=ARMANDO");
    const antes = await page.locator("tbody tr").count();

    await page.goto("/pallets/nuevo");
    await page.getByLabel("Trabajador").selectOption({ label: "Javiera Pérez" });
    await page.getByLabel("Lote").selectOption({ index: 1 });
    await page.getByLabel("Calibre").selectOption("L");
    await page.getByLabel("Cajas").fill("70");
    // Dos envíos seguidos del mismo formulario, como un doble toque antes de que se desactive el botón.
    await page.locator("form").evaluate((form: HTMLFormElement) => {
      form.requestSubmit();
      form.requestSubmit();
    });
    await expect(page).toHaveURL(/\/p\/[^/]+$/);

    await page.goto("/pallets?estado=ARMANDO");
    await expect(page.locator("tbody tr")).toHaveCount(antes + 1);
  });
});

test.describe("trabajador", () => {
  test("crea pallets solo a su nombre y no ve los de otros", async ({ page, browser }) => {
    await entrar(page, "trabajador");
    await page.goto("/pallets/nuevo");
    await expect(page.getByLabel("Trabajador")).toHaveCount(0);
    await crearPallet(page, { cajas: "90" });
    await expect(page.getByText("Javiera Pérez", { exact: true })).toBeVisible();

    // Un pallet de otro trabajador: lo crea el admin a nombre de un trabajador nuevo.
    const admin = await (await browser.newContext()).newPage();
    await entrar(admin, "admin");
    await admin.goto("/admin");
    await admin.getByLabel("Nombre").fill("Pedro Rojas");
    await admin.getByLabel("Email").fill(`pedro${Date.now()}@pallettrack.demo`);
    await admin.getByLabel("Contraseña inicial").fill("demo12345");
    await admin.getByRole("button", { name: "Crear usuario" }).click();
    await expect(admin.getByText("Usuario Pedro Rojas creado")).toBeVisible();
    await crearPallet(admin, { cajas: "40", trabajador: "Pedro Rojas" });

    const respuesta = await page.goto(admin.url());
    expect(respuesta?.status()).toBe(403);
  });
});

test.describe("lotes y turnos", () => {
  test("un código de lote repetido marca el campo y conserva lo escrito", async ({ page }) => {
    await entrar(page, "supervisor");
    await page.goto("/lotes");
    await page.getByLabel("Código").fill("L-2026-001");
    await page.getByLabel("Productor").fill("Huerto Nuevo");
    await page.getByLabel("Variedad").fill("Lapins");
    await page.getByLabel("Kilos").fill("3000");
    await page.getByRole("button", { name: "Crear lote" }).click();
    await expect(page.getByText("Ya existe un lote con este código")).toBeVisible();
    await expect(page.getByLabel("Productor")).toHaveValue("Huerto Nuevo");
  });

  test("no se abre un segundo turno igual ni se cierra uno con pallets en armado", async ({ page }) => {
    await entrar(page, "supervisor");
    await page.goto("/turnos");
    // El seed deja abierto el turno de día de hoy.
    await page.getByRole("button", { name: "Abrir turno" }).click();
    await expect(page.getByText("Ya existe un turno de día para hoy")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver ese turno" })).toBeVisible();

    await page.getByRole("button", { name: "Cerrar turno" }).click();
    await expect(page.getByText("No se puede cerrar: quedan pallets en armado")).toBeVisible();
  });
});
