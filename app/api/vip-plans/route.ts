import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { forbiddenResponse, getRequestUser, unauthorizedResponse } from "@/lib/api-auth"
import { processPushQueue } from "@/lib/push-queue"

const MONTHS = [
  "janeiro", "fevereiro", "marco", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
]

class VipSlotConflict extends Error {}

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()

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
    const month = typeof body.month === "string" ? normalize(body.month) : ""
    const year = Number(body.year)
    if (!["simples", "completo"].includes(body.planType) || !/^\d{2}:\d{2}$/.test(body.fixedTime) || !MONTHS.includes(month) || !Number.isInteger(year)) {
      return NextResponse.json({ error: "Plano, mes, ano ou horario invalido" }, { status: 400 })
    }

    const settings = await prisma.setting.findUnique({ where: { id: "business_settings" } })
    const settingsData = settings?.data as { planTiers?: Record<string, { price?: number }> } | undefined
    const configuredPrice = settingsData?.planTiers?.[body.planType]?.price
    const defaultPrice = body.planType === "simples" ? 120 : 150
    const monthIndex = MONTHS.indexOf(month)

    const { plan, notificationIds } = await prisma.$transaction(async (tx) => {
      // Evita que duas solicitacoes simultaneas reservem o mesmo horario do mes.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`${year}-${String(monthIndex + 1).padStart(2, "0")}`}), hashtext(${body.fixedTime}))::text`

      const existingPlans = await tx.vipPlan.findMany({
        where: { year, status: { in: ["active", "pending"] } },
        select: { month: true, fixedTime: true },
      })
      if (existingPlans.some((item) => normalize(item.month) === month && item.fixedTime === body.fixedTime)) {
        throw new VipSlotConflict("Esse horario de sabado ja foi escolhido para o mes")
      }

      const monthStart = new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 10)
      const monthEnd = new Date(Date.UTC(year, monthIndex + 1, 1)).toISOString().slice(0, 10)
      const appointments = await tx.appointment.findMany({
        where: { date: { gte: monthStart, lt: monthEnd }, time: body.fixedTime, status: { not: "cancelled" } },
        select: { date: true },
      })
      if (appointments.some(({ date }) => new Date(`${date}T12:00:00Z`).getUTCDay() === 6)) {
        throw new VipSlotConflict("Esse horario ja esta reservado em um sabado do mes")
      }

      const createdPlan = await tx.vipPlan.create({
        data: {
          id: typeof body.id === "string" ? body.id : undefined,
          clientName: user.name,
          clientEmail: user.email,
          clientWhatsapp: user.whatsapp || "",
          month: String(body.month),
          year,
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

      const administrators = await tx.user.findMany({
        where: { role: "admin" },
        select: { id: true, pushSubscriptions: { where: { status: "active" }, select: { id: true } } },
      })
      const planLabel = body.planType === "simples" ? "Plano Simples" : "Plano Completo"
      const message = `Cliente: ${createdPlan.clientName}\nPlano: ${planLabel}\nMes: ${createdPlan.month} ${createdPlan.year}\nSabados: todos do mes\nHorario fixo: ${createdPlan.fixedTime}\nValor: R$ ${createdPlan.price.toFixed(2).replace(".", ",")}\nPagamento informado pelo cliente; aguardando confirmacao.`
      const notifications = await Promise.all(administrators.map((administrator) =>
        tx.notification.create({
          data: {
            adminUserId: administrator.id,
            title: "Novo pedido de plano VIP!",
            message,
            status: administrator.pushSubscriptions.length ? "pending" : "no_subscriptions",
            ...(administrator.pushSubscriptions.length ? {
              deliveries: { create: administrator.pushSubscriptions.map((subscription) => ({ subscriptionId: subscription.id })) },
            } : {}),
          },
          select: { id: true },
        }),
      ))
      return { plan: createdPlan, notificationIds: notifications.map(({ id }) => id) }
    })

    for (const notificationId of notificationIds) {
      try {
        await processPushQueue({ notificationId, limit: 5 })
      } catch (error) {
        console.error("[web-push] Notificacao VIP salva para nova tentativa", { notificationId, error })
      }
    }
    return NextResponse.json(plan, { status: 201 })
  } catch (error: any) {
    if (error instanceof VipSlotConflict) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
