import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

// GET /api/appointments
export async function GET() {
  try {
    const appointments = await prisma.appointment.findMany({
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
    const body = await request.json()
    const appointment = await prisma.appointment.create({ data: body })
    return NextResponse.json(appointment, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
