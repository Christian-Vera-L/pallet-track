// Situaciones de "Qué debe pasar en cada situación" que no cubren los otros archivos.
import { expect, test, type Request } from "@playwright/test";
import { crearPallet, entrar } from "./ayuda";
import { sql } from "./db";

test.describe("acceso", () => {
  test("email o contraseña incorrectos: un solo mensaje, sin decir cuál falló", async ({ page }) => {
    for (const [email, password] of [
      ["admin@pallettrack.demo", "incorrecta"],
      ["noexiste@pallettrack.demo", "demo1234"],
    ]) {
      await page.goto("/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Contraseña").fill(password);
      await page.getByRole("button", { name: "Entrar" }).click();
      await expect(page.locator("form").getByRole("alert")).toHaveText("Email o contraseña incorrectos");
    }
  });

  test("un usuario desactivado no entra y recibe el mismo mensaje", async ({ page, browser }) => {
    const email = `baja${Date.now()}@pallettrack.demo`;
    const admin = await (await browser.newContext()).newPage();
    await entrar(admin, "admin");
    await admin.goto("/admin");
    await admin.getByLabel("Nombre").fill("Usuario de baja");
    await admin.getByLabel("Email").fill(email);
    await admin.getByLabel("Contraseña inicial").fill("temporal123");
    await admin.getByRole("button", { name: "Crear usuario" }).click();
    await admin.locator("li", { hasText: email }).getByRole("button", { name: "Desactivar" }).click();
    await expect(admin.locator("li", { hasText: email })).toContainText("desactivado");

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Contraseña").fill("temporal123");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText("Email o contraseña incorrectos");
  });

  test("el trabajador que abre /admin ve un 403 y ningún dato", async ({ page }) => {
    await entrar(page, "trabajador");
    const respuesta = await page.goto("/admin");
    expect(respuesta?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "No tienes permiso para ver esta página" })).toBeVisible();
    await expect(page.getByText("admin@pallettrack.demo")).toHaveCount(0);
  });

  test("el trabajador que llama directo a la acción de cerrar no cambia el pallet", async ({ page, browser }) => {
    // El supervisor arma la llamada real a "Cerrar pallet", pero se intercepta antes de llegar.
    const supervisor = await (await browser.newContext()).newPage();
    await entrar(supervisor, "supervisor");
    await crearPallet(supervisor, { cajas: "66", trabajador: "Javiera Pérez" });
    const ficha = supervisor.url();

    let llamada: Request | undefined;
    await supervisor.route(ficha, async (ruta) => {
      if (ruta.request().method() === "POST") {
        llamada = ruta.request();
        await ruta.abort();
      } else {
        await ruta.continue();
      }
    });
    await supervisor.getByRole("button", { name: "Cerrar pallet" }).click();
    await expect.poll(() => llamada).toBeTruthy();

    // La trabajadora, dueña del pallet, repite esa misma llamada con su sesión.
    await entrar(page, "trabajador");
    const cabeceras = await llamada!.allHeaders();
    delete cabeceras.cookie;
    const respuesta = await page.request.post(ficha, { headers: cabeceras, data: llamada!.postDataBuffer()!, maxRedirects: 0 });
    expect(respuesta.status()).toBe(403);

    await page.goto(ficha);
    await expect(page.getByTestId("estado-pallet")).toHaveText("En armado");
  });
});

test.describe("pallets", () => {
  test("sin turno abierto, el formulario se bloquea y explica el motivo", async ({ page }) => {
    const abiertos = await sql<{ id: string }>(`UPDATE "Turno" SET "cerradoEn" = now() WHERE "cerradoEn" IS NULL RETURNING id`);
    try {
      await entrar(page, "trabajador");
      await page.goto("/pallets/nuevo");
      await expect(page.getByText("No hay un turno abierto")).toBeVisible();
      await expect(page.getByRole("button", { name: "Crear pallet" })).toHaveCount(0);
    } finally {
      await sql(`UPDATE "Turno" SET "cerradoEn" = NULL WHERE id = ANY($1)`, [abiertos.map((t) => t.id)]);
    }
  });

  test("sin tarifa vigente no se cierra y pide avisar al administrador", async ({ page }) => {
    await entrar(page, "supervisor");
    await crearPallet(page, { cajas: "55", trabajador: "Javiera Pérez" });

    await sql(`UPDATE "Tarifa" SET "vigenteDesde" = "vigenteDesde" + interval '100 years'`);
    try {
      await page.getByRole("button", { name: "Cerrar pallet" }).click();
      await expect(page.getByText("No hay una tarifa vigente. Avisa al administrador.")).toBeVisible();
      await page.reload();
      await expect(page.getByTestId("estado-pallet")).toHaveText("En armado");
    } finally {
      await sql(`UPDATE "Tarifa" SET "vigenteDesde" = "vigenteDesde" - interval '100 years'`);
    }
  });

  test("al cerrar se copia la tarifa vigente, y un cambio de tarifa no altera lo ya cerrado", async ({ page }) => {
    await entrar(page, "admin");

    await crearPallet(page, { cajas: "100", trabajador: "Javiera Pérez" });
    const antes = page.url();
    await page.getByRole("button", { name: "Cerrar pallet" }).click();
    await expect(page.getByTestId("estado-pallet")).toHaveText("Cerrado");
    await expect(page.locator("ol")).toContainText("Cerrado por Carolina Muñoz");
    await expect(page.getByText("$50 por caja", { exact: true })).toBeVisible();
    await expect(page.getByText("$5.000", { exact: true })).toBeVisible();

    // A mitad de temporada sube la tarifa a $60 desde hoy.
    await page.goto("/admin");
    await page.getByLabel("Monto por caja ($)").fill("60");
    await page.getByRole("button", { name: "Crear tarifa" }).click();
    await expect(page.getByText("Tarifa creada")).toBeVisible();

    await crearPallet(page, { cajas: "100", trabajador: "Javiera Pérez" });
    await page.getByRole("button", { name: "Cerrar pallet" }).click();
    await expect(page.getByText("$60 por caja", { exact: true })).toBeVisible();

    await page.goto(antes);
    await expect(page.getByText("$50 por caja", { exact: true })).toBeVisible();
  });
});

test.describe("celular de 375 px", () => {
  test("las pantallas del trabajador no tienen desplazamiento horizontal", async ({ page }) => {
    await entrar(page, "trabajador");
    await crearPallet(page, { cajas: "45" });
    const ficha = page.url();
    for (const ruta of ["/mi-produccion", "/pallets/nuevo", ficha]) {
      await page.goto(ruta);
      const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(desborde, `desborde en ${ruta}`).toBeLessThanOrEqual(0);
    }
  });
});

test.describe("demo público", () => {
  test("las cuentas de prueba no se pueden desactivar", async ({ page }) => {
    await entrar(page, "admin");
    await page.goto("/admin");
    const fila = page.locator("li", { hasText: "trabajador@pallettrack.demo" });
    await fila.getByRole("button", { name: "Desactivar" }).click();
    await expect(fila).toContainText("Las cuentas de prueba del demo no se pueden desactivar");
    await expect(fila).not.toContainText("· desactivado");
  });
});

test.describe("recarga diaria del demo", () => {
  test("sin el secreto se rechaza; con el secreto deja los datos de demo como nuevos", async ({ page, request }) => {
    expect((await request.get("/api/cron/recargar-demo")).status()).toBe(401);
    expect(
      (await request.get("/api/cron/recargar-demo", { headers: { Authorization: "Bearer incorrecto" } })).status(),
    ).toBe(401);

    // Un pallet extra que la recarga debe borrar.
    await entrar(page, "supervisor");
    await crearPallet(page, { cajas: "33", trabajador: "Javiera Pérez" });

    const respuesta = await request.get("/api/cron/recargar-demo", {
      headers: { Authorization: `Bearer ${process.env.CRON_SECRET_E2E}` },
    });
    expect(respuesta.status()).toBe(200);
    expect(await respuesta.json()).toMatchObject({ ok: true, pallets: 40 });

    // Las sesiones anteriores ya no sirven (los usuarios se recrearon): se vuelve a entrar.
    await entrar(page, "supervisor");
    await page.goto("/pallets");
    await expect(page.locator("tbody tr")).toHaveCount(40);
  });
});
