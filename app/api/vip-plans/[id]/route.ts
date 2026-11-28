import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

// PATCH /api/vip-plans/[id]
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const updated = await prisma.vipPlan.update({
      where: { id },
      data: body,
    })
    return NextResponse.json(updated)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
