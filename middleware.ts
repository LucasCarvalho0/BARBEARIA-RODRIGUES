import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getSessionCookie } from "better-auth/cookies"

// Rotas que exigem autenticação de cliente
const CLIENT_PROTECTED = ["/inicio", "/agendar", "/meus-agendamentos", "/vip", "/perfil"]
// Rotas que exigem autenticação de admin
const ADMIN_PROTECTED = ["/admin"]
// Rotas de autenticação — redirecionar se já logado
const AUTH_ROUTES = ["/login", "/cadastro"]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Cookie de sessão Better Auth (clientes normais)
  const sessionCookie = getSessionCookie(request)

  // Cookie de sessão do admin hardcoded
  const adminSessionCookie = request.cookies.get("br_admin_session")?.value

  const isAuthenticated = !!sessionCookie || adminSessionCookie === "1"

  const isClientProtected = CLIENT_PROTECTED.some((p) => pathname.startsWith(p))
  const isAdminProtected = ADMIN_PROTECTED.some((p) => pathname.startsWith(p))
  const isAuthRoute = AUTH_ROUTES.some((p) => pathname.startsWith(p))

  // Se não tem sessão e tenta acessar rota protegida → login
  if (!isAuthenticated && (isClientProtected || isAdminProtected)) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/inicio/:path*",
    "/agendar/:path*",
    "/meus-agendamentos/:path*",
    "/vip/:path*",
    "/perfil/:path*",
    "/admin/:path*",
    "/login",
    "/cadastro",
  ],
}
