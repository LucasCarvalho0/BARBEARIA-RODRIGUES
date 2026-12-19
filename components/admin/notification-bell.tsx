"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Bell, Check, LoaderCircle } from "lucide-react"

type NotificationItem = {
  id: string
  title: string
  message: string
  status: string
  readAt: string | null
  createdAt: string
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value))
}

function deliveryLabel(status: string) {
  const labels: Record<string, string> = {
    pending: "Aguardando envio",
    sent: "Enviada",
    partial: "Entrega parcial",
    failed: "Falha no envio",
    no_subscriptions: "Sem dispositivos ativos",
  }
  return labels[status] || status
}

export function NotificationBell() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/notifications", { cache: "no-store" })
      if (!response.ok) return
      const data = await response.json()
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
    } catch {
      // O painel continua utilizável se a consulta do histórico falhar.
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 30_000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const markAllRead = async () => {
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    })
    await refresh()
  }

  const openNotification = async (notification: NotificationItem) => {
    if (!notification.readAt) {
      await fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notification.id }),
      })
    }
    setOpen(false)
    await refresh()
    router.push(notification.title.includes("plano VIP") ? "/admin/vip" : "/admin/agendamentos")
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notificações${unreadCount ? `, ${unreadCount} não lidas` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#242424] bg-[#111111] text-[#FFD500] transition-colors hover:border-[#FFD500]/50"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1 text-center text-[10px] font-extrabold leading-5 text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section className="fixed inset-x-3 top-[4.5rem] z-[60] w-auto overflow-hidden rounded-2xl border border-[#242424] bg-[#0B0B0B] text-white shadow-2xl lg:absolute lg:inset-x-auto lg:right-0 lg:top-12 lg:w-[min(24rem,calc(100vw-2rem))]">
          <header className="flex items-center justify-between border-b border-[#242424] px-4 py-3">
            <div>
              <h2 className="text-sm font-extrabold">Notificações</h2>
              <p className="text-[11px] text-[#A5A5A5]">Histórico do painel</p>
            </div>
            <button type="button" disabled={!unreadCount} onClick={() => void markAllRead()} className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FFD500] disabled:opacity-40">
              <Check className="h-3.5 w-3.5" /> Lidas
            </button>
          </header>
          <div className="max-h-[calc(100dvh-5.5rem)] overflow-y-auto lg:max-h-[min(65vh,28rem)]">
            {loading ? (
              <div className="flex items-center justify-center gap-2 p-8 text-xs text-[#A5A5A5]"><LoaderCircle className="h-4 w-4 animate-spin" />Carregando</div>
            ) : notifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#A5A5A5]">Nenhuma notificação recebida.</p>
            ) : notifications.map((notification) => (
              <button
                key={notification.id}
                type="button"
                onClick={() => void openNotification(notification)}
                className={`block w-full border-b border-[#242424] px-4 py-3 text-left transition-colors hover:bg-white/5 ${notification.readAt ? "" : "bg-[#FFD500]/[0.04]"}`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">{notification.title}</span>
                  {!notification.readAt && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#FFD500]" />}
                </span>
                <span className="mt-1 block whitespace-pre-line text-xs leading-relaxed text-[#C4C4C4]">{notification.message}</span>
                <span className="mt-1 block text-[10px] text-[#FFD500]">{deliveryLabel(notification.status)}</span>
                <span className="mt-2 block text-[10px] text-[#777]">{formatDate(notification.createdAt)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
