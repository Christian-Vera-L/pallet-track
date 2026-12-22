import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

// Revisión optimista: si no hay sesión, manda a /login y recuerda a dónde iba
// (por ejemplo, la ficha de un pallet abierta desde su QR).
// Los permisos por rol se validan en el servidor, con exigirRol(), no aquí.
export async function proxy(request: NextRequest) {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (token) return NextResponse.next();

  const login = new URL("/login", request.url);
  login.searchParams.set("callbackUrl", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!api/auth|api/cron|login|_next/static|_next/image|favicon.ico).*)"],
};
