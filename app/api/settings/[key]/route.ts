import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/api-auth"

// GET /api/settings/[key]
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params
    const setting = await prisma.setting.findUnique({ where: { id: key } })
    return NextResponse.json(setting?.data ?? null)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PUT /api/settings/[key]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { response } = await requireAdmin(request)
    if (response) return response
    const { key } = await params
    const data = await request.json()
    const setting = await prisma.setting.upsert({
      where: { id: key },
      update: { data },
      create: { id: key, data },
    })
    return NextResponse.json(setting.data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
