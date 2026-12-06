import { NextResponse } from "next/server"
import { getRequestUser, unauthorizedResponse } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import {
  appointmentHasChristmasCut,
  CHRISTMAS_CUT_GOAL,
  getChristmasCampaign,
} from "@/lib/christmas-promotion"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user || user.role !== "client") return unauthorizedResponse()

    const campaign = getChristmasCampaign()
    const [completed, promoAppointments] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          AND: [
            { OR: [{ userId: user.id }, { clientEmail: user.email }] },
            { date: { gte: campaign.startDate, lte: campaign.endDate } },
            { status: { in: ["confirmed", "completed"] } },
            { paymentMethod: { not: campaign.paymentMethod } },
          ],
        },
        select: { services: true },
      }),
      prisma.appointment.findMany({
        where: {
          OR: [{ userId: user.id }, { clientEmail: user.email }],
          date: { gte: campaign.startDate, lte: campaign.endDate },
          paymentMethod: campaign.paymentMethod,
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
    return NextResponse.json(
      {
        campaign: campaign.key,
        startDate: campaign.startDate,
        endDate: campaign.endDate,
        active: campaign.active,
        startsLater: campaign.startsLater,
        completedCuts,
        cutGoal: CHRISTMAS_CUT_GOAL,
        cutProgress: completedCuts % CHRISTMAS_CUT_GOAL,
        earnedRewards,
        usedRewards: promoAppointments.length,
        availableRewards: campaign.active ? Math.max(0, earnedRewards - promoAppointments.length) : 0,
        rewards: promoAppointments,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    )
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
