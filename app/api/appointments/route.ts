import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { processPushQueue } from "@/lib/push-queue"
import { getCurrentBusinessDateTime, getDefaultWorkingDay, getWorkingDaySlots } from "@/lib/scheduling"
import type { SpecialDate, WorkingDay } from "@/lib/types"
import { forbiddenResponse, getRequestUser, unauthorizedResponse } from "@/lib/api-auth"
import {
  appointmentHasChristmasCut,
  CHRISTMAS_CUT_GOAL,
  getChristmasCampaign,
} from "@/lib/christmas-promotion"

class AppointmentSlotConflict extends Error {}
class ChristmasRewardUnavailable extends Error {}

// GET /api/appointments
export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorizedResponse()
    const appointments = await prisma.appointment.findMany({
      ...(user.role === "admin" ? {} : { where: { userId: user.id } }),
      orderBy: { createdAt: "desc" },
    })
    return NextResponse.json(appointments)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/appointments — cria novo agendamento
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorizedResponse()
    if (user.role !== "client") return forbiddenResponse()
    const body = await request.json()
    if (!Array.isArray(body.services) || body.services.length === 0) {
      return NextResponse.json({ error: "Selecione pelo menos um serviço" }, { status: 400 })
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date) || !/^\d{2}:\d{2}$/.test(body.time)) {
      return NextResponse.json({ error: "Data ou horário inválido" }, { status: 400 })
    }
    const requestedServiceIds = body.services.map((service: { id?: unknown }) => service?.id)
    if (requestedServiceIds.some((id: unknown) => typeof id !== "string")) {
      return NextResponse.json({ error: "Serviço inválido" }, { status: 400 })
    }
    const serviceIds = [...new Set(requestedServiceIds as string[])]
    const services = await prisma.service.findMany({ where: { id: { in: serviceIds }, active: true } })
    if (services.length !== serviceIds.length || services.length !== body.services.length) {
      return NextResponse.json({ error: "Um ou mais serviços não estão disponíveis" }, { status: 400 })
    }
    const campaign = getChristmasCampaign()
    const isChristmasReward = body.promotion === campaign.key
    if (body.promotion && !isChristmasReward) {
      return NextResponse.json({ error: "Promoção inválida" }, { status: 400 })
    }
    if (isChristmasReward) {
      if (!campaign.active) {
        return NextResponse.json({ error: "O Especial de Natal está encerrado" }, { status: 400 })
      }
      if (body.date < campaign.startDate || body.date > campaign.endDate) {
        return NextResponse.json({ error: "O serviço grátis deve ser agendado em dezembro" }, { status: 400 })
      }
    }

    const { appointment, notificationIds } = await prisma.$transaction(async (tx) => {
      if (isChristmasReward) {
        // Serialize reward claims for this client so rapid duplicate requests cannot spend one reward twice.
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}), hashtext(${campaign.key}))::text`
      }
      // Serialize requests for this exact slot so simultaneous customers cannot both book it.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${body.date}), hashtext(${body.time}))::text`

      const [businessSettingsRecord, blockedDatesRecord] = await Promise.all([
        tx.setting.findUnique({ where: { id: "business_settings" } }),
        tx.setting.findUnique({ where: { id: "blocked_dates" } }),
      ])
      const businessSettings = businessSettingsRecord?.data as {
        workingHours?: Record<number, WorkingDay>
        specialDates?: SpecialDate[]
      } | undefined
      const dayOfWeek = new Date(`${body.date}T12:00:00Z`).getUTCDay()
      const weeklyHours = businessSettings?.workingHours?.[dayOfWeek] ?? getDefaultWorkingDay(dayOfWeek)
      const specialDate = businessSettings?.specialDates?.find((item) => item.date === body.date)
      const configuredDay: WorkingDay = specialDate
        ? { ...weeklyHours, isOpen: specialDate.isOpen, start: specialDate.start, end: specialDate.end, lunchStart: specialDate.lunchStart, lunchEnd: specialDate.lunchEnd }
        : weeklyHours
      const blockedDates = Array.isArray(blockedDatesRecord?.data) ? blockedDatesRecord.data : []
      const current = getCurrentBusinessDateTime()
      const isPastDateOrTime = body.date < current.date || (body.date === current.date && body.time <= current.time)
      if (blockedDates.includes(body.date) || isPastDateOrTime || !configuredDay.isOpen || !getWorkingDaySlots(configuredDay).includes(body.time)) {
        throw new AppointmentSlotConflict("Esse horário está fora do expediente ou já passou do fechamento")
      }

      const booked = await tx.appointment.findFirst({
        where: { date: body.date, time: body.time, status: { not: "cancelled" } },
        select: { id: true },
      })
      if (booked) throw new AppointmentSlotConflict("Este horário acabou de ser reservado")

      if (isChristmasReward) {
        const [completedAppointments, claimedRewards] = await Promise.all([
          tx.appointment.findMany({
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
          tx.appointment.count({
            where: {
              OR: [{ userId: user.id }, { clientEmail: user.email }],
              date: { gte: campaign.startDate, lte: campaign.endDate },
              paymentMethod: campaign.paymentMethod,
              status: { not: "cancelled" },
            },
          }),
        ])
        const completedCuts = completedAppointments.filter((item) =>
          appointmentHasChristmasCut(item.services),
        ).length
        if (Math.floor(completedCuts / CHRISTMAS_CUT_GOAL) <= claimedRewards) {
          throw new ChristmasRewardUnavailable("Você ainda não tem um serviço grátis disponível")
        }
      }

      const requestedDate = new Date(`${body.date}T12:00:00Z`)
      if (requestedDate.getUTCDay() === 6) {
        const vipMonthLock = `${requestedDate.getUTCFullYear()}-${String(requestedDate.getUTCMonth() + 1).padStart(2, "0")}`
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${vipMonthLock}), hashtext(${body.time}))::text`
        const months = [
          "janeiro", "fevereiro", "marco", "abril", "maio", "junho",
          "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
        ]
        const vipPlans = await tx.vipPlan.findMany({
          where: { year: requestedDate.getUTCFullYear(), status: { in: ["active", "pending"] } },
          select: { month: true, fixedTime: true },
        })
        const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
        const vipSlotTaken = vipPlans.some(
          (plan) => normalize(plan.month) === months[requestedDate.getUTCMonth()] && plan.fixedTime === body.time,
        )
        if (vipSlotTaken) throw new AppointmentSlotConflict("Este horário está reservado para um plano VIP")
      }

      const createdAppointment = await tx.appointment.create({
        data: {
          id: typeof body.id === "string" ? body.id : undefined,
          clientName: user.name,
          clientEmail: user.email,
          clientWhatsapp: user.whatsapp || "",
          barber: "Caique Rodrigues",
          services,
          date: body.date,
          time: body.time,
          totalPrice: isChristmasReward ? 0 : services.reduce((total, service) => total + service.price, 0),
          paymentMethod: isChristmasReward
            ? campaign.paymentMethod
            : ["pix", "credit", "debit", "cash"].includes(body.paymentMethod) ? body.paymentMethod : "pix",
          status: "pending",
          createdAt: new Date().toISOString(),
          userId: user.id,
        },
      })

      const administrators = await tx.user.findMany({
        where: { role: "admin" },
        select: {
          id: true,
          pushSubscriptions: { where: { status: "active" }, select: { id: true } },
        },
      })
      const formattedDate = new Date(`${body.date}T00:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "UTC" })
      const serviceNames = services.map((service) => service.name).join(", ")
      const message = `Cliente: ${createdAppointment.clientName}\nData: ${formattedDate}\nHorário: ${createdAppointment.time}\nServiço: ${serviceNames}`
      const notifications = await Promise.all(administrators.map((administrator) =>
        tx.notification.create({
          data: {
            adminUserId: administrator.id,
            appointmentId: createdAppointment.id,
            title: "Novo agendamento recebido!",
            message,
            status: administrator.pushSubscriptions.length ? "pending" : "no_subscriptions",
            ...(administrator.pushSubscriptions.length ? {
              deliveries: {
                create: administrator.pushSubscriptions.map((subscription) => ({ subscriptionId: subscription.id })),
              },
            } : {}),
          },
          select: { id: true },
        }),
      ))

      return { appointment: createdAppointment, notificationIds: notifications.map(({ id }) => id) }
    })

    for (const notificationId of notificationIds) {
      try {
        await processPushQueue({ notificationId, limit: 5 })
      } catch (error) {
        console.error("[web-push] Envio imediato falhou; a entrega continua na fila", { notificationId, error })
      }
    }

    return NextResponse.json(appointment, { status: 201 })
  } catch (error: any) {
    if (error instanceof AppointmentSlotConflict) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    if (error instanceof ChristmasRewardUnavailable) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
