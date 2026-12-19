import { NextResponse, type NextRequest } from "next/server";

// Comprobación optimista del panel privado: sin cookie de sesión → /panel/login.
// La verificación real (sesión válida, usuario activo, rol) se hace en el servidor en cada página y acción.
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/panel/login") return NextResponse.next();
  if (!req.cookies.has("panel_session")) return NextResponse.redirect(new URL("/panel/login", req.nextUrl));
  return NextResponse.next();
}

export const config = { matcher: ["/panel/:path*"] };
