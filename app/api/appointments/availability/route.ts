import { NextResponse } from "next/server"
import { getRequestUser, unauthorizedResponse } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorizedResponse()

    const date = new URL(request.url).searchParams.get("date") || ""
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: "Data inválida" }, { status: 400 })
    }

    const appointments = await prisma.appointment.findMany({
      where: { date, status: { not: "cancelled" } },
      select: { time: true },
    })
    const bookedSlots = new Set(appointments.map(({ time }) => time))

    const requestedDate = new Date(`${date}T12:00:00Z`)
    if (requestedDate.getUTCDay() === 6) {
      const months = [
        "janeiro", "fevereiro", "marco", "abril", "maio", "junho",
        "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
      ]
      const vipPlans = await prisma.vipPlan.findMany({
        where: { year: requestedDate.getUTCFullYear(), status: { in: ["active", "pending"] } },
        select: { month: true, fixedTime: true },
      })
      const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
      vipPlans
        .filter((plan) => normalize(plan.month) === months[requestedDate.getUTCMonth()])
        .forEach((plan) => bookedSlots.add(plan.fixedTime))
    }

    return NextResponse.json(
      { bookedSlots: Array.from(bookedSlots) },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    )
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
