"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { Calendar, MessageCircle } from "lucide-react"
import { getBusinessSettings } from "@/lib/store"
import type { BusinessSettings } from "@/lib/types"

export function HeroSection() {
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    const load = async () => {
      const data = await getBusinessSettings()
      setSettings(data)
    }
    load()
  }, [])

  const whatsappNumber = settings?.whatsapp?.replace(/\D/g, "") || "5524998597539"
  const whatsappMessage = encodeURIComponent(`Olá, gostaria de saber mais sobre a ${settings?.name || 'Barbearia Rodrigues'}`)

  return (
    <section className="relative min-h-screen flex items-center pt-20 overflow-hidden" id="home" suppressHydrationWarning>
      <div className="absolute inset-0 z-0" suppressHydrationWarning>
        <Image
          src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?q=80&w=2070&auto=format&fit=crop"
          alt="Interior de barbearia moderna e luxuosa"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/80 to-background/95" suppressHydrationWarning />
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-8 md:gap-12 items-center" suppressHydrationWarning>
        <div className="flex flex-col gap-6 md:gap-8" suppressHydrationWarning>
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 px-4 py-2 rounded-full w-fit" suppressHydrationWarning>
            <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
            <span className="text-primary text-[10px] md:text-xs font-bold uppercase tracking-widest">
              Estilo & Tradicao
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold leading-tight text-balance">
            Redefina seu <span className="text-primary">Visual</span> com Maestria.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-lg leading-relaxed">
            {settings?.description || "A Barbearia Rodrigues combina o classico da velha guarda com o conforto do mundo moderno. Vivencie o auge do autocuidado masculino."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4" suppressHydrationWarning>
            <Link
              href="/login"
              className="bg-primary text-primary-foreground px-8 py-4 rounded-xl font-bold text-base md:text-lg flex items-center justify-center gap-2 hover:scale-105 transition-transform"
            >
              <Calendar className="h-5 w-5" />
              <span>Agendar Horario</span>
            </Link>
            <a
              href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-foreground/10 backdrop-blur-sm border border-foreground/20 px-8 py-4 rounded-xl font-bold text-base md:text-lg flex items-center justify-center gap-2 hover:bg-foreground/20 transition-all"
            >
              <MessageCircle className="h-5 w-5 text-green-400" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
        <div className="hidden md:block relative" suppressHydrationWarning>
          <div className="absolute inset-0 bg-primary/20 blur-[120px] rounded-full" suppressHydrationWarning />
          <Image
            src="/images/hero1.png"
            alt={`Barbeiro profissional da ${settings?.name || 'Barbearia Rodrigues'}`}
            width={500}
            height={600}
            className="rounded-2xl shadow-2xl border-4 border-primary/20 relative z-10 grayscale hover:grayscale-0 transition-all duration-700"
            priority
          />
        </div>
      </div>
    </section>
  )
}
