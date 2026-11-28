import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

// GET /api/vip-plans
export async function GET() {
  try {
    const plans = await prisma.vipPlan.findMany({
      orderBy: { createdAt: "desc" },
    })
    return NextResponse.json(plans)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/vip-plans
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const plan = await prisma.vipPlan.create({ data: body })
    return NextResponse.json(plan, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
