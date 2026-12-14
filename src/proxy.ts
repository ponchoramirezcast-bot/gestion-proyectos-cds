import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Revisión rápida: si no hay cookie de sesión, manda al login.
 * La validación real de la sesión y del rol se hace en cada página.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/auth|login|recuperar|marca/|icon.png|_next/static|_next/image|favicon.ico).*)"],
};
