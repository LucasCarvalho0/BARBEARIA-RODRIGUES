import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

// PATCH /api/users/[id] — atualiza dados do usuário (ex: whatsapp, nome)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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
    const { id } = await params
    await prisma.user.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
