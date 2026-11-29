import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { forbiddenResponse, getRequestUser, unauthorizedResponse } from "@/lib/api-auth"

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
    const booked = await prisma.appointment.findFirst({
      where: { date: body.date, time: body.time, status: { in: ["pending", "confirmed"] } },
      select: { id: true },
    })
    if (booked) return NextResponse.json({ error: "Este horário acabou de ser reservado" }, { status: 409 })

    const appointment = await prisma.appointment.create({
      data: {
        id: typeof body.id === "string" ? body.id : undefined,
        clientName: user.name,
        clientEmail: user.email,
        clientWhatsapp: user.whatsapp || "",
        barber: "Caique Rodrigues",
        services,
        date: body.date,
        time: body.time,
        totalPrice: services.reduce((total, service) => total + service.price, 0),
        paymentMethod: ["pix", "credit", "debit", "cash"].includes(body.paymentMethod) ? body.paymentMethod : "pix",
        status: "pending",
        createdAt: new Date().toISOString(),
        userId: user.id,
      },
    })
    return NextResponse.json(appointment, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
