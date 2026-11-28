"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Scissors, Menu, X } from "lucide-react"
import { getBusinessSettings } from "@/lib/store"
import type { BusinessSettings } from "@/lib/types"

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener("scroll", handleScroll)
    const load = async () => {
      const data = await getBusinessSettings()
      setSettings(data)
    }
    load()
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled
        ? "bg-background/90 backdrop-blur-md border-b border-primary/10 shadow-lg shadow-primary/5"
        : "bg-transparent"
        }`}
      suppressHydrationWarning
    >
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between" suppressHydrationWarning>
        <div className="flex items-center gap-2" suppressHydrationWarning>
          <Scissors className="h-7 w-7 text-primary" />
          <span className="text-xl font-extrabold tracking-tight uppercase">
            {settings?.name?.split(" ").slice(0, 1) || "Barbearia"} <span className="text-primary">{settings?.name?.split(" ").slice(1).join(" ") || "Rodrigues"}</span>
          </span>
        </div>
        <div className="hidden md:flex items-center gap-10" suppressHydrationWarning>
          <a href="#home" className="text-sm font-semibold hover:text-primary transition-colors uppercase tracking-widest">
            Home
          </a>
          <a href="#servicos" className="text-sm font-semibold hover:text-primary transition-colors uppercase tracking-widest">
            Servicos
          </a>
          <a href="#diferenciais" className="text-sm font-semibold hover:text-primary transition-colors uppercase tracking-widest">
            Diferenciais
          </a>
          <a href="#contato" className="text-sm font-semibold hover:text-primary transition-colors uppercase tracking-widest">
            Contato
          </a>
        </div>
        <div className="flex items-center gap-4" suppressHydrationWarning>
          <Link
            href="/login"
            className="hidden md:inline-flex bg-primary text-primary-foreground px-6 py-2.5 rounded-lg font-bold text-sm uppercase tracking-wider hover:brightness-110 transition-all"
          >
            Agendar Agora
          </Link>
          <button
            className="md:hidden p-2 text-foreground"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
            suppressHydrationWarning
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div className="md:hidden bg-background/95 backdrop-blur-md border-t border-primary/10 px-6 py-6 flex flex-col gap-4" suppressHydrationWarning>
          <a href="#home" onClick={() => setMobileOpen(false)} className="text-sm font-semibold uppercase tracking-widest py-2">Home</a>
          <a href="#servicos" onClick={() => setMobileOpen(false)} className="text-sm font-semibold uppercase tracking-widest py-2">Servicos</a>
          <a href="#diferenciais" onClick={() => setMobileOpen(false)} className="text-sm font-semibold uppercase tracking-widest py-2">Diferenciais</a>
          <a href="#contato" onClick={() => setMobileOpen(false)} className="text-sm font-semibold uppercase tracking-widest py-2">Contato</a>
          <Link
            href="/login"
            className="bg-primary text-primary-foreground px-6 py-3 rounded-lg font-bold text-sm uppercase tracking-wider text-center"
          >
            Agendar Agora
          </Link>
        </div>
      )}
    </nav>
  )
}
