import { NextResponse } from "next/server"

const ADMIN_EMAIL = "barbeariarodrigues2026@gmail.com"
const ADMIN_PASSWORD = "Caique1718"

// POST /api/auth/admin-session — seta cookie de sessão para admin hardcoded
export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()
    const normalizedEmail = (email || "").trim().toLowerCase()
    const trimmedPassword = (password || "").trim()

    if (normalizedEmail !== ADMIN_EMAIL || trimmedPassword !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: "Credenciais inválidas" }, { status: 401 })
    }

    const response = NextResponse.json({
      id: "admin",
      name: "Caique Rodrigues",
      email: normalizedEmail,
      whatsapp: "",
      role: "admin",
    })

    // Cookie de sessão admin — httpOnly, path /, 7 dias
    response.cookies.set("br_admin_session", "1", {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 dias
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    })

    return response
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/auth/admin-session — remove cookie (logout admin)
export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set("br_admin_session", "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  })
  return response
}
