"use client"

import { useState, useEffect } from "react"
import { X, Download, Share, PlusSquare, MoreVertical } from "lucide-react"
import { Button } from "@/components/ui/button"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const INSTALLED_KEY = "br_pwa_installed"
const DISMISSED_KEY = "br_pwa_dismissed"

export function PWAInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isIOS, setIsIOS] = useState(false)
  const [showManualGuide, setShowManualGuide] = useState(false)

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true

    if (isStandalone) {
      localStorage.setItem(INSTALLED_KEY, "true")
      return
    }

    const alreadyInstalled = localStorage.getItem(INSTALLED_KEY) === "true"
    const alreadyDismissed = localStorage.getItem(DISMISSED_KEY) === "true"
    if (alreadyInstalled || alreadyDismissed) return

    const checkIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    setIsIOS(checkIOS)

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShowPrompt(true)
    }

    const handleAppInstalled = () => {
      localStorage.setItem(INSTALLED_KEY, "true")
      setShowPrompt(false)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall)
    window.addEventListener("appinstalled", handleAppInstalled)

    // No iOS (ou mobile na primeira visita), exibe automaticamente após carregar
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    let timer: ReturnType<typeof setTimeout> | undefined
    if (checkIOS || isMobile) {
      timer = setTimeout(() => {
        if (
          localStorage.getItem(INSTALLED_KEY) !== "true" &&
          localStorage.getItem(DISMISSED_KEY) !== "true"
        ) {
          setShowPrompt(true)
        }
      }, 1200)
    }

    return () => {
      if (timer) clearTimeout(timer)
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall)
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === "accepted") {
        localStorage.setItem(INSTALLED_KEY, "true")
        setShowPrompt(false)
      }
      setDeferredPrompt(null)
      return
    }

    // iOS ou navegador sem prompt automático: mostra o guia rápido de 2 passos
    setShowManualGuide(true)
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    localStorage.setItem(DISMISSED_KEY, "true")
  }

  if (!showPrompt) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-5 duration-500">
      <div className="bg-[#111111]/95 border border-[#FFD500]/30 backdrop-blur-md shadow-2xl rounded-2xl p-4 md:p-5 max-w-md mx-auto flex flex-col gap-3.5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/icon-192.png"
              alt="Barbearia Rodrigues"
              className="w-12 h-12 rounded-xl border border-[#FFD500]/30 shrink-0 object-cover"
            />
            <div>
              <h3 className="font-extrabold text-white text-sm md:text-base leading-tight">
                Baixar App Barbearia Rodrigues
              </h3>
              <p className="text-[#A5A5A5] text-xs mt-0.5">
                Instale no seu celular para agendar com 1 toque.
              </p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            aria-label="Fechar"
            className="text-[#A5A5A5] hover:text-white transition-colors p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {(isIOS && showManualGuide) || (!isIOS && showManualGuide) ? (
          <div className="bg-[#1B1B1B] rounded-xl p-3 flex flex-col gap-2 border border-[#242424]">
            {isIOS ? (
              <>
                <p className="text-[11px] text-[#FFD500] font-bold uppercase tracking-wider">
                  Para instalar no iPhone / iPad:
                </p>
                <div className="flex items-center gap-2 text-xs text-white">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#FFD500]/20 text-[#FFD500] text-[10px] font-bold shrink-0">
                    1
                  </span>
                  <span>
                    Toque em <Share className="inline-block w-3.5 h-3.5 mx-0.5 text-[#FFD500]" /> <strong>Compartilhar</strong> na barra do navegador
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-white">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#FFD500]/20 text-[#FFD500] text-[10px] font-bold shrink-0">
                    2
                  </span>
                  <span>
                    Toque em <PlusSquare className="inline-block w-3.5 h-3.5 mx-0.5 text-[#FFD500]" /> <strong>Adicionar à Tela de Início</strong>
                  </span>
                </div>
              </>
            ) : (
              <>
                <p className="text-[11px] text-[#FFD500] font-bold uppercase tracking-wider">
                  Para instalar no Android:
                </p>
                <div className="flex items-center gap-2 text-xs text-white">
                  <MoreVertical className="w-4 h-4 text-[#FFD500] shrink-0" />
                  <span>
                    Toque no menu <strong>⋮</strong> do navegador e selecione <strong>&quot;Instalar aplicativo&quot;</strong> ou <strong>&quot;Adicionar à tela inicial&quot;</strong>.
                  </span>
                </div>
              </>
            )}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleDismiss}
            className="h-11 rounded-xl border-[#242424] bg-[#1B1B1B] text-[#A5A5A5] hover:text-white hover:bg-[#242424] text-xs font-bold"
          >
            Agora não
          </Button>
          <Button
            type="button"
            onClick={handleInstall}
            className="h-11 rounded-xl bg-[#FFD500] hover:bg-[#EBC400] text-[#050505] font-extrabold text-xs uppercase tracking-wider btn-yellow-glow flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Baixar App
          </Button>
        </div>
      </div>
    </div>
  )
}
