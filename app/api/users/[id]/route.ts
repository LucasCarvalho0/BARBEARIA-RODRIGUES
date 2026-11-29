import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { forbiddenResponse, getRequestUser, unauthorizedResponse } from "@/lib/api-auth"

// PATCH /api/users/[id] — atualiza dados do usuário (ex: whatsapp, nome)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorizedResponse()
    const { id } = await params
    const isAdmin = user.role === "admin"
    if (!isAdmin && (user.role !== "client" || user.id !== id)) return forbiddenResponse()
    const body = await request.json()

    const data: { whatsapp?: string; name?: string } = {}
    if (typeof body.whatsapp === "string") {
      data.whatsapp = body.whatsapp.trim()
    }
    if (typeof body.name === "string" && body.name.trim()) {
      data.name = body.name.trim()
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        whatsapp: true,
        role: true,
      },
    })

    return NextResponse.json(updated)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/users/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getRequestUser(_request)
    if (!user) return unauthorizedResponse()
    if (user.role !== "admin") return forbiddenResponse()
    const { id } = await params
    const target = await prisma.user.findUnique({ where: { id }, select: { email: true, role: true } })
    if (!target || target.role !== "client") return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 })
    await prisma.$transaction([
      prisma.appointment.deleteMany({ where: { OR: [{ userId: id }, { clientEmail: target.email }] } }),
      prisma.vipPlan.deleteMany({ where: { OR: [{ userId: id }, { clientEmail: target.email }] } }),
      prisma.verification.deleteMany({ where: { identifier: target.email } }),
      prisma.user.delete({ where: { id } }),
    ])
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
