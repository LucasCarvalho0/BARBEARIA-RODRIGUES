import { prisma } from "@/lib/prisma"
import { configureWebPush, errorStatusCode, isWebPushConfigured } from "@/lib/web-push"

const MAX_ATTEMPTS = 5
const STALE_LOCK_MS = 5 * 60 * 1000
const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000, 3 * 60 * 60_000]
const CONCURRENCY = 5

type ProcessOptions = { notificationId?: string; limit?: number }

export async function processPushQueue({ notificationId, limit = 50 }: ProcessOptions = {}) {
  if (!isWebPushConfigured()) return { processed: 0, configured: false }
  const push = configureWebPush()
  const now = new Date()
  const staleBefore = new Date(now.getTime() - STALE_LOCK_MS)
  const due = await prisma.notificationDelivery.findMany({
    where: {
      ...(notificationId ? { notificationId } : {}),
      OR: [
        { status: "pending", nextAttemptAt: { lte: now } },
        { status: "sending", lockedAt: { lt: staleBefore } },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: Math.min(Math.max(limit, 1), 100),
    select: { id: true },
  })

  let processed = 0
  for (let index = 0; index < due.length; index += CONCURRENCY) {
    const results = await Promise.all(due.slice(index, index + CONCURRENCY).map(({ id }) => sendOne(id, push)))
    processed += results.filter(Boolean).length
  }
  return { processed, configured: true }
}

async function sendOne(id: string, push: ReturnType<typeof configureWebPush>) {
  const claimed = await prisma.notificationDelivery.updateMany({
    where: {
      id,
      OR: [
        { status: "pending", nextAttemptAt: { lte: new Date() } },
        { status: "sending", lockedAt: { lt: new Date(Date.now() - STALE_LOCK_MS) } },
      ],
    },
    data: { status: "sending", lockedAt: new Date(), attemptCount: { increment: 1 } },
  })
  if (claimed.count === 0) return false

  const delivery = await prisma.notificationDelivery.findUnique({
    where: { id },
    include: { subscription: true, notification: true },
  })
  if (!delivery) return false

  if (!delivery.subscription || delivery.subscription.status !== "active") {
    await prisma.notificationDelivery.update({
      where: { id },
      data: { status: "failed", lockedAt: null, lastError: "Inscrição inativa ou removida" },
    })
    await refreshNotificationStatus(delivery.notificationId)
    return true
  }

  const payload = JSON.stringify({
    title: delivery.notification.title,
    body: delivery.notification.message,
    icon: "/icon-512.png",
    badge: "/notification-badge.png",
    url: delivery.notification.title.toLowerCase().includes("plano vip") ? "/admin/vip" : "/admin/agendamentos",
    notificationId: delivery.notification.id,
  })

  try {
    await push.sendNotification(
      {
        endpoint: delivery.subscription.endpoint,
        keys: { p256dh: delivery.subscription.p256dh, auth: delivery.subscription.auth },
      },
      payload,
      { TTL: 60 * 60, urgency: "high", timeout: 12_000 },
    )
    await prisma.notificationDelivery.update({
      where: { id },
      data: { status: "sent", lockedAt: null, sentAt: new Date(), lastError: null },
    })
  } catch (error) {
    const statusCode = errorStatusCode(error)
    const message = error instanceof Error ? error.message.slice(0, 1000) : "Falha desconhecida no Web Push"
    if (statusCode === 404 || statusCode === 410) {
      await prisma.$transaction([
        prisma.pushSubscription.update({ where: { id: delivery.subscription.id }, data: { status: "expired" } }),
        prisma.notificationDelivery.update({
          where: { id },
          data: { status: "failed", lockedAt: null, lastError: `Inscrição expirada (HTTP ${statusCode})` },
        }),
      ])
    } else if (delivery.attemptCount >= MAX_ATTEMPTS) {
      await prisma.notificationDelivery.update({
        where: { id },
        data: { status: "failed", lockedAt: null, lastError: message },
      })
    } else {
      const delay = RETRY_DELAYS_MS[Math.min(Math.max(delivery.attemptCount - 1, 0), RETRY_DELAYS_MS.length - 1)]
      await prisma.notificationDelivery.update({
        where: { id },
        data: {
          status: "pending",
          lockedAt: null,
          nextAttemptAt: new Date(Date.now() + delay),
          lastError: message,
        },
      })
    }
    console.error("[web-push] Falha ao entregar notificação", {
      notificationId: delivery.notificationId,
      deliveryId: id,
      statusCode,
      message,
    })
  }

  await refreshNotificationStatus(delivery.notificationId)
  return true
}

async function refreshNotificationStatus(notificationId: string) {
  const deliveries = await prisma.notificationDelivery.findMany({
    where: { notificationId },
    select: { status: true },
  })
  const sent = deliveries.filter((delivery) => delivery.status === "sent").length
  const pending = deliveries.some((delivery) => delivery.status === "pending" || delivery.status === "sending")
  const failed = deliveries.some((delivery) => delivery.status === "failed")
  const status = pending ? "pending" : failed && sent ? "partial" : failed ? "failed" : "sent"
  await prisma.notification.update({ where: { id: notificationId }, data: { status } })
}
