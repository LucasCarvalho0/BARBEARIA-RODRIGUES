import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/api-auth"
import { getVapidPublicKey, isWebPushConfigured } from "@/lib/web-push"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const { user, response } = await requireAdmin(request)
  if (response || !user) return response

  const endpoint = new URL(request.url).searchParams.get("endpoint")
  if (endpoint) {
    const subscription = await prisma.pushSubscription.findFirst({
      where: { endpoint, adminUserId: user.id },
      select: { status: true },
    })
    return NextResponse.json({ active: subscription?.status === "active", status: subscription?.status ?? "unregistered" })
  }

  const activeCount = await prisma.pushSubscription.count({ where: { adminUserId: user.id, status: "active" } })
  return NextResponse.json({ configured: isWebPushConfigured(), publicKey: getVapidPublicKey(), activeCount })
}

export async function POST(request: Request) {
  const { user, response } = await requireAdmin(request)
  if (response || !user) return response

  try {
    const body = await request.json()
    const endpoint = body?.endpoint
    const p256dh = body?.keys?.p256dh
    const auth = body?.keys?.auth
    if (typeof endpoint !== "string" || endpoint.length > 8192 || typeof p256dh !== "string" || p256dh.length > 256 || typeof auth !== "string" || auth.length > 256) {
      return NextResponse.json({ error: "Inscrição Push inválida" }, { status: 400 })
    }
    let endpointUrl: URL
    try { endpointUrl = new URL(endpoint) } catch { return NextResponse.json({ error: "Endpoint inválido" }, { status: 400 }) }
    if (endpointUrl.protocol !== "https:") return NextResponse.json({ error: "O endpoint deve usar HTTPS" }, { status: 400 })

    const existing = await prisma.pushSubscription.findUnique({ where: { endpoint } })
    if (existing && existing.adminUserId !== user.id) {
      return NextResponse.json({ error: "Esta inscrição pertence a outra conta administrativa" }, { status: 409 })
    }
    const subscription = existing
      ? await prisma.pushSubscription.update({
          where: { id: existing.id },
          data: { p256dh, auth, status: "active" },
          select: { id: true, status: true },
        })
      : await prisma.pushSubscription.create({
          data: { adminUserId: user.id, endpoint, p256dh, auth },
          select: { id: true, status: true },
        })
    return NextResponse.json(subscription, { status: existing ? 200 : 201 })
  } catch (error) {
    console.error("[web-push] Não foi possível salvar a inscrição", error)
    return NextResponse.json({ error: "Não foi possível ativar as notificações" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const { user, response } = await requireAdmin(request)
  if (response || !user) return response
  try {
    const body = await request.json()
    if (typeof body?.endpoint !== "string") return NextResponse.json({ error: "Endpoint inválido" }, { status: 400 })
    await prisma.pushSubscription.updateMany({
      where: { endpoint: body.endpoint, adminUserId: user.id },
      data: { status: "inactive" },
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[web-push] Não foi possível desativar a inscrição", error)
    return NextResponse.json({ error: "Não foi possível desativar as notificações" }, { status: 500 })
  }
}
