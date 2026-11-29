import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/api-auth"

// PATCH /api/vip-plans/[id]
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { response } = await requireAdmin(request)
    if (response) return response
    const { id } = await params
    const body = await request.json()
    const data: { status?: string; usedCuts?: number; usedBarba?: number; usedPigmentacao?: number } = {}
    if (["pending", "active", "expired", "cancelled"].includes(body.status)) data.status = body.status
    for (const field of ["usedCuts", "usedBarba", "usedPigmentacao"] as const) {
      if (Number.isInteger(body[field]) && body[field] >= 0) data[field] = body[field]
    }
    if (!Object.keys(data).length) return NextResponse.json({ error: "Nenhuma alteração válida" }, { status: 400 })
    const updated = await prisma.vipPlan.update({
      where: { id },
      data,
    })
    return NextResponse.json(updated)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
