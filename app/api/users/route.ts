import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/api-auth"

// GET /api/users
export async function GET(request: Request) {
  try {
    const { response } = await requireAdmin(request)
    if (response) return response
    const users = await prisma.user.findMany({
      where: { role: "client" },
      select: { id: true, name: true, email: true, whatsapp: true, role: true },
    })
    return NextResponse.json(users)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
