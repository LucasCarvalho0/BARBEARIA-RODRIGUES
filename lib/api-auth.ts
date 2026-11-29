import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

export async function getRequestUser(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    return session?.user ?? null
  } catch {
    return null
  }
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
}

export function forbiddenResponse() {
  return NextResponse.json({ error: "Acesso negado" }, { status: 403 })
}

export async function requireAdmin(request: Request) {
  const user = await getRequestUser(request)
  if (!user) return { user: null, response: unauthorizedResponse() }
  if (user.role !== "admin") return { user: null, response: forbiddenResponse() }
  return { user, response: null }
}
