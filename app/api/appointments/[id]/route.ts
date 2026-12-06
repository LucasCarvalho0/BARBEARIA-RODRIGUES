import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { forbiddenResponse, getRequestUser, requireAdmin, unauthorizedResponse } from "@/lib/api-auth"

// PATCH /api/appointments/[id]
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorizedResponse()
    const { id } = await params
    const body = await request.json()
    const appointment = await prisma.appointment.findUnique({ where: { id } })
    if (!appointment) return NextResponse.json({ error: "Agendamento não encontrado" }, { status: 404 })

    if (user.role !== "admin") {
      if (user.role !== "client" || appointment.userId !== user.id) return forbiddenResponse()
      if (body.status !== "cancelled" || Object.keys(body).some((key) => key !== "status")) {
        return forbiddenResponse()
      }
      if (appointment.status !== "pending") {
        return NextResponse.json({ error: "Apenas agendamentos pendentes podem ser cancelados" }, { status: 409 })
      }
      const result = await prisma.appointment.updateMany({
        where: { id, userId: user.id, status: "pending" },
        data: { status: "cancelled" },
      })
      if (result.count === 0) {
        return NextResponse.json({ error: "Este agendamento já foi atualizado pela barbearia" }, { status: 409 })
      }
      const updated = await prisma.appointment.findUnique({ where: { id } })
      return NextResponse.json(updated)
    }

    const data: { status?: string; time?: string } = {}
    if (["pending", "confirmed", "cancelled", "completed"].includes(body.status)) data.status = body.status
    if (typeof body.time === "string" && /^\d{2}:\d{2}$/.test(body.time)) data.time = body.time
    if (!Object.keys(data).length) return NextResponse.json({ error: "Nenhuma alteração válida" }, { status: 400 })
    const updated = await prisma.appointment.update({
      where: { id },
      data,
    })
    return NextResponse.json(updated)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/appointments/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { response } = await requireAdmin(_request)
    if (response) return response
    const { id } = await params
    await prisma.appointment.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
