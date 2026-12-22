import "server-only";
import { headers } from "next/headers";
import QRCode from "qrcode";

// Dirección pública de la ficha del pallet. Se arma con el host de la visita,
// así el QR funciona igual en local, en el demo y en un dominio propio.
export async function urlPallet(id: string): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocolo = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocolo}://${host}/p/${id}`;
}

// SVG del QR. Corrección de errores media: tolera etiquetas algo sucias o arrugadas.
export async function qrSvg(texto: string): Promise<string> {
  return QRCode.toString(texto, { type: "svg", errorCorrectionLevel: "M", margin: 2 });
}
