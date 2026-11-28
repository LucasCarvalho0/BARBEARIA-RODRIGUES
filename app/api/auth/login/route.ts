import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

// POST /api/auth/login
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    const normalizedEmail = (email || "").trim().toLowerCase()
    const trimmedPassword = (password || "").trim()

    // Admin hardcoded (manter compatibilidade)
    if (
      normalizedEmail === "barbeariarodrigues2026@gmail.com" &&
      trimmedPassword === "Caique1718"
    ) {
      return NextResponse.json({
        id: "admin",
        name: "Caique Rodrigues",
        email: normalizedEmail,
        whatsapp: "",
        role: "admin",
      })
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 401 })
    }

    if (user.password !== trimmedPassword) {
      return NextResponse.json({ error: "Senha incorreta" }, { status: 401 })
    }

    const { password: _, ...safeUser } = user
    return NextResponse.json(safeUser)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
