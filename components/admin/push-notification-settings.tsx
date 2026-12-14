"use client"

import { useEffect, useState } from "react"
import { Bell, BellOff, CheckCircle2, LoaderCircle, Send } from "lucide-react"

type PushConfig = { configured: boolean; publicKey: string; activeCount: number }

function decodeVapidKey(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4)
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/")
  const raw = window.atob(base64)
  const bytes = Uint8Array.from(raw, (character) => character.charCodeAt(0))
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
}

function isPushServiceError(cause: unknown) {
  return cause instanceof Error && cause.name === "AbortError" && /push service error/i.test(cause.message)
}

export function PushNotificationSettings() {
  const [config, setConfig] = useState<PushConfig | null>(null)
  const [active, setActive] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default")
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    const iOS = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    setIsStandalone(standalone)
    setIsIOS(iOS)
    setPermission("Notification" in window ? Notification.permission : "unsupported")

    void (async () => {
      try {
        const response = await fetch("/api/admin/push-subscription", { cache: "no-store" })
        if (!response.ok) throw new Error("Não foi possível carregar as configurações de notificações.")
        const data: PushConfig = await response.json()
        setConfig(data)
        const registration = await navigator.serviceWorker?.getRegistration()
        const subscription = await registration?.pushManager?.getSubscription()
        if (subscription) {
          const endpoint = subscription.endpoint
          const status = await fetch(`/api/admin/push-subscription?endpoint=${encodeURIComponent(endpoint)}`, { cache: "no-store" })
          if (status.ok) setActive((await status.json()).active === true)
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Não foi possível carregar as notificações.")
      }
    })()
  }, [])

  const activate = async () => {
    setError("")
    setMessage("")
    if (!config?.configured || !config.publicKey) {
      setError("As chaves VAPID ainda não foram configuradas no servidor.")
      return
    }
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setError("Este navegador não oferece suporte a notificações Push.")
      return
    }
    if (isIOS && !isStandalone) {
      setError("No iPhone, abra esta página pelo ícone da Barbearia Rodrigues na Tela de Início. Se ainda não instalou, use Compartilhar > Adicionar à Tela de Início no Safari.")
      return
    }

    setBusy(true)
    try {
      // A chamada acontece diretamente no toque do botão, como exigido pelo iOS.
      const permissionRequest = Notification.permission === "default"
        ? Notification.requestPermission()
        : Promise.resolve(Notification.permission)
      const granted = await permissionRequest
      setPermission(granted)
      if (granted !== "granted") {
        setError(granted === "denied"
          ? "Permissão negada. No iPhone, abra Ajustes > Notificações > Barbearia Rodrigues e permita notificações."
          : "Permissão de notificações não concedida.")
        return
      }

      const registration = await navigator.serviceWorker.ready
      let subscription = await registration.pushManager.getSubscription()
      if (!subscription) {
        const applicationServerKey = decodeVapidKey(config.publicKey)
        const subscribe = () => registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        })
        try {
          subscription = await subscribe()
        } catch (cause) {
          if (!isPushServiceError(cause)) throw cause

          // A push provider can fail transiently. Check whether it created the
          // subscription despite the error, then make one bounded retry.
          await new Promise((resolve) => window.setTimeout(resolve, 1200))
          subscription = await registration.pushManager.getSubscription()
          if (!subscription) subscription = await subscribe()
        }
      }
      const response = await fetch("/api/admin/push-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Não foi possível registrar este dispositivo.")
      setActive(true)
      setMessage("Notificações ativadas neste dispositivo.")
    } catch (cause) {
      setError(isPushServiceError(cause)
        ? "O serviço de notificações do navegador não conseguiu registrar este aparelho. Confira a conexão e tente novamente. No iPhone, abra o app instalado na Tela de Início; no Android, use um navegador atualizado e mantenha os serviços de notificações do sistema ativos."
        : cause instanceof Error ? cause.message : "Não foi possível ativar as notificações.")
    } finally {
      setBusy(false)
    }
  }

  const deactivate = async () => {
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const registration = await navigator.serviceWorker.getRegistration()
      const subscription = await registration?.pushManager?.getSubscription()
      if (subscription) {
        const response = await fetch("/api/admin/push-subscription", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        })
        if (!response.ok) throw new Error("Não foi possível desativar as notificações no servidor.")
        await subscription.unsubscribe()
      }
      setActive(false)
      setMessage("Notificações desativadas neste dispositivo.")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível desativar as notificações.")
    } finally {
      setBusy(false)
    }
  }

  const sendTest = async () => {
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const response = await fetch("/api/admin/notifications", { method: "POST" })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Não foi possível enviar o teste.")
      setMessage("Solicitação de teste registrada. Confira o dispositivo e o histórico do painel.")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível enviar o teste.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-2xl border border-[#FFD500]/20 bg-[#111111] p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFD500]/10 text-[#FFD500]"><Bell className="h-5 w-5" /></div>
          <div>
            <h3 className="font-extrabold text-white">Notificações neste dispositivo</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#A5A5A5]">Receba um aviso quando um cliente criar um agendamento. A permissão é controlada pelo iOS e pelo navegador.</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ${active ? "bg-emerald-500/10 text-emerald-300" : "bg-white/5 text-[#A5A5A5]"}`}>
                {active ? <CheckCircle2 className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                {active ? "Ativadas" : "Desativadas"}
              </span>
              {permission === "denied" && <span className="text-amber-200">Permissão bloqueada pelo navegador</span>}
              {config && !config.configured && <span className="text-amber-200">Aguardando configuração VAPID</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:min-w-52">
          <button type="button" onClick={() => void activate()} disabled={busy || active || !config?.configured} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#FFD500] px-4 text-xs font-extrabold text-[#050505] disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
            Ativar notificações
          </button>
          <button type="button" onClick={() => void deactivate()} disabled={busy || !active} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#333] bg-[#1B1B1B] px-4 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
            <BellOff className="h-4 w-4" /> Desativar notificações
          </button>
          <button type="button" onClick={() => void sendTest()} disabled={busy || !active} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#FFD500]/30 px-4 text-xs font-bold text-[#FFD500] disabled:cursor-not-allowed disabled:opacity-50">
            <Send className="h-4 w-4" /> Enviar notificação de teste
          </button>
        </div>
      </div>

      {isIOS && !isStandalone && <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-relaxed text-amber-100">No iPhone, o Web Push exige iOS 16.4 ou superior e que o app esteja instalado na Tela de Início e aberto pelo ícone. No Safari, use Compartilhar &gt; Adicionar à Tela de Início.</p>}
      {permission === "denied" && <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-relaxed text-amber-100">Para permitir novamente no iPhone: Ajustes &gt; Notificações &gt; Barbearia Rodrigues. Em outros navegadores, altere a permissão nas configurações do site.</p>}
      {message && <p role="status" className="mt-3 text-xs text-emerald-300">{message}</p>}
      {error && <p role="alert" className="mt-3 text-xs text-red-300">{error}</p>}
    </section>
  )
}
