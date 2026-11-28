import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

// GET /api/users
export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, whatsapp: true, role: true },
    })
    return NextResponse.json(users)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/users — cadastro
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const normalizedEmail = (body.email || "").trim().toLowerCase()

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })
    if (existing) {
      return NextResponse.json({ error: "Email já cadastrado" }, { status: 409 })
    }

    const user = await prisma.user.create({
      data: { ...body, email: normalizedEmail, role: body.role || "client" },
    })
    const { password: _, ...safeUser } = user
    return NextResponse.json(safeUser, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
