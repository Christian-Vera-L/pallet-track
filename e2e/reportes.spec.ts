import { expect, test, type Page } from "@playwright/test";
import ExcelJS from "exceljs";
import QRCode from "qrcode";
import { crearPallet, entrar } from "./ayuda";

async function leerExcel(page: Page) {
  const descarga = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar Excel" }).click();
  const ruta = await (await descarga).path();
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.readFile(ruta);
  return libro;
}

function encabezados(hoja: ExcelJS.Worksheet) {
  return (hoja.getRow(1).values as unknown[]).filter(Boolean);
}

function filaTotal(hoja: ExcelJS.Worksheet) {
  let total: ExcelJS.Row | undefined;
  hoja.eachRow((fila) => {
    if (fila.getCell(1).value === "Total") total = fila;
  });
  return total!;
}

test.describe("QR del pallet", () => {
  test("el QR de la ficha apunta a la dirección de esa misma ficha", async ({ page, baseURL }) => {
    await entrar(page, "trabajador");
    await crearPallet(page, { cajas: "88" });

    const esperado = await QRCode.toString(page.url(), { type: "svg", errorCorrectionLevel: "M", margin: 2 });
    const mostrado = await page.getByRole("img", { name: /Código QR del pallet/ }).innerHTML();
    // Se compara el trazado de los módulos negros: el navegador reescribe las etiquetas vacías.
    const trazado = (svg: string) => svg.match(/stroke="#000000" d="([^"]+)"/)?.[1];
    expect(trazado(mostrado)).toBeTruthy();
    expect(trazado(mostrado)).toBe(trazado(esperado));
    expect(page.url().startsWith(`${baseURL}/p/`)).toBe(true);

    await page.getByRole("link", { name: "Imprimir etiqueta" }).click();
    await expect(page.getByRole("article", { name: /Etiqueta del pallet/ })).toContainText("88");
  });

  test("al escanear un QR sin sesión, pide entrar y vuelve a ese pallet", async ({ page, browser }) => {
    await entrar(page, "supervisor");
    await crearPallet(page, { cajas: "77", trabajador: "Javiera Pérez" });
    const ficha = page.url();

    const sinSesion = await (await browser.newContext()).newPage();
    await sinSesion.goto(ficha);
    await expect(sinSesion).toHaveURL(/\/login\?callbackUrl=/);
    await sinSesion.getByLabel("Email").fill("supervisor@pallettrack.demo");
    await sinSesion.getByLabel("Contraseña").fill("demo1234");
    await sinSesion.getByRole("button", { name: "Entrar" }).click();
    await expect(sinSesion).toHaveURL(ficha);
  });

  test("un QR de un pallet que no existe muestra 'Pallet no encontrado'", async ({ page }) => {
    await entrar(page, "supervisor");
    await page.goto("/p/no-existe");
    await expect(page.getByRole("heading", { name: "Pallet no encontrado" })).toBeVisible();
  });
});

test.describe("panel y reportes", () => {
  test("los totales del panel, del reporte y del Excel coinciden", async ({ page }) => {
    await entrar(page, "admin");

    await page.goto("/panel");
    await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
    const textoSemana = await page.getByText(/cajas en \d+ pallets cerrados o despachados/).innerText();
    const [cajasPanel, palletsPanel] = textoSemana.match(/[\d.]+/g)!.map((n) => Number(n.replaceAll(".", "")));

    await page.goto("/reportes");
    const cajasReporte = Number((await page.getByTestId("total-cajas").innerText()).replaceAll(".", ""));
    const palletsReporte = Number(await page.getByTestId("total-pallets").innerText());
    expect(cajasReporte).toBe(cajasPanel);
    expect(palletsReporte).toBe(palletsPanel);

    const libro = await leerExcel(page);
    const resumen = libro.getWorksheet("Resumen")!;
    expect(encabezados(resumen)).toEqual(["Trabajador", "Pallets", "Cajas", "Pago"]);
    const total = filaTotal(resumen);
    expect(total.getCell(2).value).toBe(palletsPanel);
    expect(total.getCell(3).value).toBe(cajasPanel);
    expect(libro.getWorksheet("Pallets")!.rowCount - 1).toBe(palletsPanel);
  });

  test("el Excel del supervisor no incluye tarifas ni pagos", async ({ page }) => {
    await entrar(page, "supervisor");
    await page.goto("/reportes");
    await expect(page.getByRole("columnheader", { name: "Pago" })).toHaveCount(0);

    const libro = await leerExcel(page);
    expect(encabezados(libro.getWorksheet("Resumen")!)).not.toContain("Pago");
    const columnas = encabezados(libro.getWorksheet("Pallets")!);
    expect(columnas).not.toContain("Pago");
    expect(columnas).not.toContain("Tarifa por caja");
  });

  test("fecha inicial posterior a la final: error en el campo y no se consulta", async ({ page }) => {
    await entrar(page, "supervisor");
    await page.goto("/reportes?desde=2026-12-20&hasta=2026-12-01");
    await expect(page.getByText("La fecha inicial es posterior a la final")).toBeVisible();
    await expect(page.getByText("Descargar Excel")).toHaveCount(0);

    const respuesta = await page.request.get("/reportes/excel?desde=2026-12-20&hasta=2026-12-01");
    expect(respuesta.status()).toBe(400);
  });

  test("rango sin datos: mensaje y descarga desactivada", async ({ page }) => {
    await entrar(page, "supervisor");
    await page.goto("/reportes?desde=2020-01-01&hasta=2020-01-31");
    await expect(page.getByText("Sin producción en estas fechas")).toBeVisible();
    await expect(page.getByRole("button", { name: "Descargar Excel" })).toBeDisabled();
  });

  test("el trabajador no puede descargar el Excel ni llamando directo a la dirección", async ({ page }) => {
    await entrar(page, "trabajador");
    const respuesta = await page.request.get("/reportes/excel?desde=2026-12-01&hasta=2026-12-31", { maxRedirects: 0 });
    expect(respuesta.status()).toBe(403);
  });
});
