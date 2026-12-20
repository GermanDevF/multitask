import { convexAuthNextjsProxy, nextjsProxyRedirect } from "@/lib/auth-server";

// Solo la pantalla de login: /auth/signin, /auth/refresh, /auth/signout y las
// páginas de los enlaces del email deben seguir accesibles con sesión.
const AUTH_PAGE = "/auth";
const PROTECTED_PREFIXES = ["/dashboard", "/debtors", "/loans", "/expenses"];

const isProtectedPath = (pathname: string) =>
  PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

export default convexAuthNextjsProxy(async (request, { isAuthenticated }) => {
  const { pathname } = request.nextUrl;
  const onAuthPage = pathname === AUTH_PAGE;
  const onProtectedPage = isProtectedPath(pathname);

  // Evita llamadas innecesarias en rutas públicas (mejor performance).
  if (!onAuthPage && !onProtectedPage) return;

  const authenticated = await isAuthenticated();

  // Si ya está logueado, no tiene sentido permanecer en /auth.
  if (onAuthPage && authenticated) {
    return nextjsProxyRedirect(request, "/dashboard");
  }

  // Protege el dashboard: si no está logueado, manda al login.
  if (onProtectedPage && !authenticated) {
    return nextjsProxyRedirect(request, "/auth");
  }
});

export const config = {
  // The following matcher runs middleware on all routes
  // except static assets.
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
