import { NextResponse } from "next/server"
import { getRequestUser, unauthorizedResponse } from "@/lib/api-auth"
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
    if (!user || user.role !== "client") return unauthorizedResponse()

    const [completed, promoAppointments] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          OR: [{ userId: user.id }, { clientEmail: user.email }],
          date: { gte: CHRISTMAS_CAMPAIGN_START, lte: CHRISTMAS_CAMPAIGN_END },
          status: "completed",
          paymentMethod: { not: CHRISTMAS_PAYMENT_METHOD },
        },
        select: { services: true },
      }),
      prisma.appointment.findMany({
        where: {
          OR: [{ userId: user.id }, { clientEmail: user.email }],
          date: { gte: CHRISTMAS_CAMPAIGN_START, lte: CHRISTMAS_CAMPAIGN_END },
          paymentMethod: CHRISTMAS_PAYMENT_METHOD,
          status: { not: "cancelled" },
        },
        select: { date: true, time: true, status: true },
        orderBy: [{ date: "asc" }, { time: "asc" }],
      }),
    ])

    const completedCuts = completed.filter((appointment) =>
      appointmentHasChristmasCut(appointment.services),
    ).length
    const earnedRewards = Math.floor(completedCuts / CHRISTMAS_CUT_GOAL)
    const today = getSaoPauloDate()

    return NextResponse.json(
      {
        campaign: CHRISTMAS_CAMPAIGN_KEY,
        startDate: CHRISTMAS_CAMPAIGN_START,
        endDate: CHRISTMAS_CAMPAIGN_END,
        active: today >= CHRISTMAS_CAMPAIGN_START && today <= CHRISTMAS_CAMPAIGN_END,
        startsLater: today < CHRISTMAS_CAMPAIGN_START,
        completedCuts,
        cutGoal: CHRISTMAS_CUT_GOAL,
        cutProgress: completedCuts % CHRISTMAS_CUT_GOAL,
        earnedRewards,
        usedRewards: promoAppointments.length,
        availableRewards: Math.max(0, earnedRewards - promoAppointments.length),
        rewards: promoAppointments,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    )
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
