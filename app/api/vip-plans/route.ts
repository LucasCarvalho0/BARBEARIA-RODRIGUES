import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { forbiddenResponse, getRequestUser, unauthorizedResponse } from "@/lib/api-auth"

// GET /api/vip-plans
export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorizedResponse()
    const plans = await prisma.vipPlan.findMany({
      ...(user.role === "admin" ? {} : { where: { userId: user.id } }),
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
    const user = await getRequestUser(request)
    if (!user) return unauthorizedResponse()
    if (user.role !== "client") return forbiddenResponse()
    const body = await request.json()
    if (!["simples", "completo"].includes(body.planType) || !/^\d{2}:\d{2}$/.test(body.fixedTime)) {
      return NextResponse.json({ error: "Plano ou horário inválido" }, { status: 400 })
    }
    const settings = await prisma.setting.findUnique({ where: { id: "business_settings" } })
    const settingsData = settings?.data as { planTiers?: Record<string, { price?: number }> } | undefined
    const configuredPrice = settingsData?.planTiers?.[body.planType]?.price
    const defaultPrice = body.planType === "simples" ? 120 : 150
    const plan = await prisma.vipPlan.create({
      data: {
        id: typeof body.id === "string" ? body.id : undefined,
        clientName: user.name,
        clientEmail: user.email,
        clientWhatsapp: user.whatsapp || "",
        month: String(body.month || ""),
        year: Number(body.year),
        fixedTime: body.fixedTime,
        price: typeof configuredPrice === "number" ? configuredPrice : defaultPrice,
        status: "pending",
        createdAt: new Date().toISOString(),
        planType: body.planType,
        usedCuts: 0,
        usedBarba: 0,
        usedPigmentacao: 0,
        userId: user.id,
      },
    })
    return NextResponse.json(plan, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
