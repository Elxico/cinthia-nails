import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get("admin-session");
  const path = request.nextUrl.pathname;

  // Proteger la ruta de administración
  if (path.startsWith("/admin")) {
    if (!sessionCookie) {
      // Redirigir a login si no hay sesión activa
      const url = new URL("/login", request.url);
      return NextResponse.redirect(url);
    }
  }

  // Redirigir a admin si ya están autenticados e intentan entrar al login
  if (path === "/login") {
    if (sessionCookie) {
      const url = new URL("/admin", request.url);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

// Configurar qué rutas deben activar este middleware
export const config = {
  matcher: ["/admin/:path*", "/login"],
};
