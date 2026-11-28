import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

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
    const services = await request.json()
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
