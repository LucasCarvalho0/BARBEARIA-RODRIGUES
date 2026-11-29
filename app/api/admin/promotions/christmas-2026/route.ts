import { NextResponse } from "next/server"
import { forbiddenResponse, getRequestUser, unauthorizedResponse } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import {
  appointmentHasChristmasCut,
  CHRISTMAS_CAMPAIGN_END,
  CHRISTMAS_CAMPAIGN_KEY,
  CHRISTMAS_CAMPAIGN_START,
  CHRISTMAS_CUT_GOAL,
  CHRISTMAS_PAYMENT_METHOD,
} from "@/lib/christmas-promotion"

export const dynamic = "force-dynamic"

function getSaoPauloDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date())
}

export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorizedResponse()
    if (user.role !== "admin") return forbiddenResponse()

    const [completed, rewards] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          date: { gte: CHRISTMAS_CAMPAIGN_START, lte: CHRISTMAS_CAMPAIGN_END },
          status: "completed",
          paymentMethod: { not: CHRISTMAS_PAYMENT_METHOD },
        },
        select: { userId: true, clientName: true, clientEmail: true, services: true },
      }),
      prisma.appointment.findMany({
        where: {
          date: { gte: CHRISTMAS_CAMPAIGN_START, lte: CHRISTMAS_CAMPAIGN_END },
          paymentMethod: CHRISTMAS_PAYMENT_METHOD,
          status: { not: "cancelled" },
        },
        select: {
          userId: true,
          clientEmail: true,
          clientName: true,
          date: true,
          time: true,
          status: true,
          services: true,
        },
        orderBy: [{ date: "asc" }, { time: "asc" }],
      }),
    ])

    const clients = new Map<string, {
      userId: string | null
      name: string
      email: string
      completedCuts: number
      rewards: typeof rewards
    }>()
    const keyFor = (item: { userId: string | null; clientEmail: string }) =>
      item.userId || item.clientEmail.toLowerCase()

    for (const appointment of completed) {
      if (!appointmentHasChristmasCut(appointment.services)) continue
      const key = keyFor(appointment)
      const client = clients.get(key) || {
        userId: appointment.userId,
        name: appointment.clientName,
        email: appointment.clientEmail,
        completedCuts: 0,
        rewards: [],
      }
      client.completedCuts += 1
      clients.set(key, client)
    }

    for (const reward of rewards) {
      const key = keyFor(reward)
      const client = clients.get(key) || {
        userId: reward.userId,
        name: reward.clientName,
        email: reward.clientEmail,
        completedCuts: 0,
        rewards: [],
      }
      client.rewards.push(reward)
      clients.set(key, client)
    }

    const today = getSaoPauloDate()
    const active = today >= CHRISTMAS_CAMPAIGN_START && today <= CHRISTMAS_CAMPAIGN_END
    const eligibleClients = Array.from(clients.values())
      // Exibe o participante desde o primeiro corte concluído, antes de liberar o prêmio.
      .filter((client) => client.completedCuts > 0 || client.rewards.length > 0)
      .map((client) => ({
        ...client,
        earnedRewards: Math.floor(client.completedCuts / CHRISTMAS_CUT_GOAL),
        usedRewards: client.rewards.length,
        availableRewards: active ? Math.max(0, Math.floor(client.completedCuts / CHRISTMAS_CUT_GOAL) - client.rewards.length) : 0,
      }))
      .sort((a, b) => b.availableRewards - a.availableRewards || b.completedCuts - a.completedCuts)

    return NextResponse.json(
      {
        campaign: CHRISTMAS_CAMPAIGN_KEY,
        startDate: CHRISTMAS_CAMPAIGN_START,
        endDate: CHRISTMAS_CAMPAIGN_END,
        active,
        startsLater: today < CHRISTMAS_CAMPAIGN_START,
        cutGoal: CHRISTMAS_CUT_GOAL,
        eligibleClients,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    )
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
