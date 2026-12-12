"use client"

import { useEffect, useState } from "react"
import { Download, MoreVertical, PlusSquare, Share, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const INSTALLED_KEY = "br_pwa_installed"
const DISMISSED_KEY = "br_pwa_dismissed"

function storageGet(key: string, session = false) {
  try {
    return (session ? window.sessionStorage : window.localStorage).getItem(key)
  } catch {
    return null
  }
}

function storageSet(key: string, value: string, session = false) {
  try {
    (session ? window.sessionStorage : window.localStorage).setItem(key, value)
  } catch {
    // Keep installation guidance available when browser storage is blocked.
  }
}

export function PWAInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isIOS, setIsIOS] = useState(false)
  const [isInAppBrowser, setIsInAppBrowser] = useState(false)
  const [showManualGuide, setShowManualGuide] = useState(false)

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true

    if (isStandalone) {
      storageSet(INSTALLED_KEY, "true")
      return
    }

    if (
      storageGet(INSTALLED_KEY) === "true" ||
      storageGet(DISMISSED_KEY, true) === "true"
    ) {
      return
    }

    const userAgent = navigator.userAgent
    const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1
    const checkIOS = /iPad|iPhone|iPod/i.test(userAgent) || isIPadOS
    const isMobile = /Android|iPhone|iPad|iPod/i.test(userAgent) || isIPadOS
    setIsIOS(checkIOS)
    setIsInAppBrowser(/WhatsApp|Instagram|FBAN|FBAV|Messenger|Line\//i.test(userAgent))

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault()
      if (storageGet(DISMISSED_KEY, true) === "true") return
      setDeferredPrompt(event as BeforeInstallPromptEvent)
      setShowPrompt(true)
    }

    const handleAppInstalled = () => {
      storageSet(INSTALLED_KEY, "true")
      setShowPrompt(false)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall)
    window.addEventListener("appinstalled", handleAppInstalled)

    // iOS does not expose beforeinstallprompt, so show manual install steps.
    const timer = isMobile
      ? window.setTimeout(() => {
          if (
            storageGet(INSTALLED_KEY) !== "true" &&
            storageGet(DISMISSED_KEY, true) !== "true"
          ) {
            setShowPrompt(true)
          }
        }, 900)
      : undefined

    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall)
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) {
      setShowManualGuide(true)
      return
    }

    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === "accepted") {
        storageSet(DISMISSED_KEY, "true", true)
        setShowPrompt(false)
      }
    } catch {
      setShowManualGuide(true)
    } finally {
      setDeferredPrompt(null)
    }
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    storageSet(DISMISSED_KEY, "true", true)
  }

  const handleManualInstalled = () => {
    storageSet(INSTALLED_KEY, "true")
    setShowPrompt(false)
    setShowManualGuide(false)
  }

  if (!showPrompt) return null

  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] left-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-5 duration-500">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
        className="bg-[#111111]/95 border border-[#FFD500]/30 backdrop-blur-md shadow-2xl rounded-2xl p-4 md:p-5 max-w-md mx-auto flex flex-col gap-3.5 text-white"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icon-192.png"
              alt=""
              className="w-12 h-12 rounded-xl border border-[#FFD500]/30 shrink-0 object-cover"
            />
            <div className="min-w-0">
              <h2 id="pwa-install-title" className="font-extrabold text-white text-sm md:text-base leading-tight">
                Instale o app da Barbearia Rodrigues
              </h2>
              <p className="text-[#A5A5A5] text-xs mt-0.5">
                Acesse seus agendamentos direto pela tela inicial.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Fechar aviso de instalação"
            className="text-[#A5A5A5] hover:text-white transition-colors p-1 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showManualGuide && (
          <div className="bg-[#1B1B1B] rounded-xl p-3 flex flex-col gap-2 border border-[#242424]">
            {isInAppBrowser && (
              <p className="text-xs text-amber-200 leading-relaxed">
                Abra este link no Safari ou Chrome. O navegador interno do WhatsApp e de outras redes pode bloquear a instalação.
              </p>
            )}
            {isIOS ? (
              <>
                <p className="text-[11px] text-[#FFD500] font-bold uppercase tracking-wider">
                  Para instalar no iPhone ou iPad:
                </p>
                <div className="flex items-center gap-2 text-xs text-white">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#FFD500]/20 text-[#FFD500] text-[10px] font-bold shrink-0">1</span>
                  <span>No Safari, toque em <Share className="inline-block w-3.5 h-3.5 mx-0.5 text-[#FFD500]" /> <strong>Compartilhar</strong>.</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-white">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#FFD500]/20 text-[#FFD500] text-[10px] font-bold shrink-0">2</span>
                  <span>Escolha <PlusSquare className="inline-block w-3.5 h-3.5 mx-0.5 text-[#FFD500]" /> <strong>Adicionar à Tela de Início</strong>.</span>
                </div>
              </>
            ) : (
              <>
                <p className="text-[11px] text-[#FFD500] font-bold uppercase tracking-wider">
                  Para instalar no Android:
                </p>
                <div className="flex items-center gap-2 text-xs text-white">
                  <MoreVertical className="w-4 h-4 text-[#FFD500] shrink-0" />
                  <span>No menu do Chrome, escolha <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</span>
                </div>
              </>
            )}
          </div>
        )}

        {showManualGuide ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Button type="button" variant="outline" onClick={handleDismiss} className="h-11 rounded-xl border-[#242424] bg-[#1B1B1B] text-[#A5A5A5] hover:text-white hover:bg-[#242424] text-xs font-bold">
              Fechar
            </Button>
            <Button type="button" onClick={handleManualInstalled} className="h-11 rounded-xl bg-[#FFD500] hover:bg-[#EBC400] text-[#050505] font-extrabold text-xs">
              Já adicionei
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <Button type="button" variant="outline" onClick={handleDismiss} className="h-11 rounded-xl border-[#242424] bg-[#1B1B1B] text-[#A5A5A5] hover:text-white hover:bg-[#242424] text-xs font-bold">
              Agora não
            </Button>
            <Button type="button" onClick={handleInstall} className="h-11 rounded-xl bg-[#FFD500] hover:bg-[#EBC400] text-[#050505] font-extrabold text-xs uppercase tracking-wider btn-yellow-glow flex items-center justify-center gap-1.5">
              <Download className="w-4 h-4" />
              {deferredPrompt ? "Instalar app" : "Como instalar"}
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
