import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/api-auth"
import { processPushQueue } from "@/lib/push-queue"
import { isWebPushConfigured } from "@/lib/web-push"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const { user, response } = await requireAdmin(request)
  if (response || !user) return response
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { adminUserId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { deliveries: { select: { status: true } } },
    }),
    prisma.notification.count({ where: { adminUserId: user.id, readAt: null } }),
  ])
  return NextResponse.json({ notifications, unreadCount })
}

export async function PATCH(request: Request) {
  const { user, response } = await requireAdmin(request)
  if (response || !user) return response
  try {
    const body = await request.json()
    if (body?.all === true) {
      await prisma.notification.updateMany({ where: { adminUserId: user.id, readAt: null }, data: { readAt: new Date() } })
    } else if (typeof body?.id === "string") {
      await prisma.notification.updateMany({ where: { id: body.id, adminUserId: user.id, readAt: null }, data: { readAt: new Date() } })
    } else {
      return NextResponse.json({ error: "Informe a notificação" }, { status: 400 })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[web-push] Não foi possível marcar notificações como lidas", error)
    return NextResponse.json({ error: "Não foi possível atualizar as notificações" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const { user, response } = await requireAdmin(request)
  if (response || !user) return response
  if (!isWebPushConfigured()) {
    return NextResponse.json({ error: "Configure as variáveis VAPID para enviar notificações" }, { status: 503 })
  }

  try {
    const subscriptions = await prisma.pushSubscription.findMany({
      where: { adminUserId: user.id, status: "active" },
      select: { id: true },
    })
    if (!subscriptions.length) {
      return NextResponse.json({ error: "Ative as notificações neste dispositivo antes de enviar o teste" }, { status: 409 })
    }

    const notification = await prisma.notification.create({
      data: {
        adminUserId: user.id,
        title: "Barbearia Rodrigues",
        message: "Esta é uma notificação de teste do painel administrativo.",
        status: "pending",
        deliveries: { create: subscriptions.map(({ id }) => ({ subscriptionId: id })) },
      },
      select: { id: true },
    })
    try {
      await processPushQueue({ notificationId: notification.id, limit: 5 })
    } catch (error) {
      console.error("[web-push] O teste ficou salvo na fila para nova tentativa", { notificationId: notification.id, error })
    }
    return NextResponse.json({ ok: true, notificationId: notification.id }, { status: 202 })
  } catch (error) {
    console.error("[web-push] Não foi possível enfileirar notificação de teste", error)
    return NextResponse.json({ error: "Não foi possível enviar a notificação de teste" }, { status: 500 })
  }
}
