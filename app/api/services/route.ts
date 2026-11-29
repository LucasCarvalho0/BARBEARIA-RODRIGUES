import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/api-auth"

// GET /api/services
export async function GET() {
  try {
    const services = await prisma.service.findMany({ orderBy: { id: "asc" } })
    return NextResponse.json(services)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/services  — upsert em lote
export async function POST(request: Request) {
  try {
    const { response } = await requireAdmin(request)
    if (response) return response
    const services = await request.json()
    if (!Array.isArray(services) || services.some((service) => !service?.id || typeof service.name !== "string" || typeof service.price !== "number" || typeof service.duration !== "number")) {
      return NextResponse.json({ error: "Lista de serviços inválida" }, { status: 400 })
    }
    const results = await Promise.all(
      services.map((s: any) =>
        prisma.service.upsert({
          where: { id: s.id },
          update: s,
          create: s,
        })
      )
    )
    return NextResponse.json(results)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
