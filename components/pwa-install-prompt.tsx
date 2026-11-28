"use client"

import { useState, useEffect } from "react"
import { X, Download, Share, PlusSquare } from "lucide-react"
import { Button } from "@/components/ui/button"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export function PWAInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    // 1. Check if already installed/standalone
    const checkStandalone = window.matchMedia("(display-mode: standalone)").matches || 
                           (window.navigator as any).standalone === true
    setIsStandalone(checkStandalone)

    // 2. Check if iOS
    const checkIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    setIsIOS(checkIOS)

    // 3. Listen for Android/Chrome prompt
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      if (!checkStandalone) {
        setShowPrompt(true)
      }
    }

    window.addEventListener("beforeinstallprompt", handler)

    // 4. For iOS, we show it manually if not standalone
    if (checkIOS && !checkStandalone) {
      const dismissed = sessionStorage.getItem("pwa-prompt-dismissed")
      if (!dismissed) {
        setShowPrompt(true)
      }
    }

    return () => window.removeEventListener("beforeinstallprompt", handler)
  }, [])

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === "accepted") {
        setShowPrompt(false)
      }
      setDeferredPrompt(null)
    }
  }

  const handleClose = () => {
    setShowPrompt(false)
    sessionStorage.setItem("pwa-prompt-dismissed", "true")
  }

  if (isStandalone || !showPrompt) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-5 duration-500">
      <div className="bg-background/95 border border-primary/20 backdrop-blur-md shadow-2xl rounded-2xl p-4 md:p-5 max-w-lg mx-auto flex flex-col gap-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/icon-192.png"
              alt="Barbearia Rodrigues"
              className="w-12 h-12 rounded-xl border border-[#FFD500]/30 shrink-0 object-cover"
            />
            <div>
              <h3 className="font-bold text-foreground text-sm md:text-base">Instalar App Rodrigues</h3>
              <p className="text-muted-foreground text-xs md:text-sm">
                Acesse mais rápido e agende direto da tela inicial.
              </p>
            </div>
          </div>
          <button 
            onClick={handleClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isIOS ? (
          <div className="bg-muted/50 rounded-lg p-3 flex flex-col gap-2 border border-border">
            <p className="text-[10px] md:text-xs text-muted-foreground font-medium uppercase tracking-wider">Como instalar no iPhone:</p>
            <div className="flex items-center gap-2 text-xs md:text-sm text-foreground">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/20 text-[10px] font-bold">1</span>
              <span>Toque em <Share className="inline-block w-4 h-4 mx-1 text-primary" /> Compartilhar</span>
            </div>
            <div className="flex items-center gap-2 text-xs md:text-sm text-foreground">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/20 text-[10px] font-bold">2</span>
              <span>Selecione <PlusSquare className="inline-block w-4 h-4 mx-1 text-primary" /> "Adicionar à Tela de Início"</span>
            </div>
          </div>
        ) : (
          <Button 
            onClick={handleInstall} 
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-5 rounded-xl shadow-lg shadow-primary/20"
          >
            Baixar Agora
          </Button>
        )}
      </div>
    </div>
  )
}
