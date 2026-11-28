"use client"

import { useState, useEffect } from "react"
import { MapPin, Clock, Phone, Scissors, Instagram, Facebook } from "lucide-react"
import { getBusinessSettings } from "@/lib/store"
import type { BusinessSettings } from "@/lib/types"

export function ContactSection() {
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    const load = async () => {
      const data = await getBusinessSettings()
      setSettings(data)
    }
    load()
  }, [])

  if (!settings) return null

  return (
    <section className="py-24 bg-background" id="contato" suppressHydrationWarning>
      <div className="max-w-7xl mx-auto px-6" suppressHydrationWarning>
        <div className="grid lg:grid-cols-3 gap-12" suppressHydrationWarning>
          <div className="lg:col-span-1 flex flex-col gap-8" suppressHydrationWarning>
            <div suppressHydrationWarning>
              <h3 className="text-3xl font-extrabold mb-6">Localizacao & Contato</h3>
              <p className="text-muted-foreground mb-8">
                Estamos prontos para te receber no coracao da cidade.
              </p>
            </div>
            <div className="flex flex-col gap-6" suppressHydrationWarning>
              <div className="flex items-center gap-4" suppressHydrationWarning>
                <MapPin className="h-5 w-5 text-primary" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-4" suppressHydrationWarning>
                <Clock className="h-5 w-5 text-primary" />
                <span>Sabados: {settings.workingHours[6].start} as {settings.workingHours[6].end}</span>
              </div>
              <div className="flex items-center gap-4" suppressHydrationWarning>
                <Phone className="h-5 w-5 text-primary" />
                <span>{settings.phone}</span>
              </div>
            </div>
            <div className="flex gap-4 pt-4" suppressHydrationWarning>
              <a
                href={settings.instagram ? (settings.instagram.startsWith("@") ? `https://instagram.com/${settings.instagram.slice(1)}` : settings.instagram) : "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-card w-12 h-12 rounded-lg flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-all"
                aria-label="Instagram"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="bg-card w-12 h-12 rounded-lg flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-all"
                aria-label="Facebook"
              >
                <Facebook className="h-5 w-5" />
              </a>
            </div>
          </div>
          <div className="lg:col-span-2 relative h-[450px] rounded-2xl overflow-hidden border border-border" suppressHydrationWarning>
            <div className="absolute inset-0 bg-card flex items-center justify-center" suppressHydrationWarning>
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15814.75768371583!2d-34.900000!3d-8.050000!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zOMKwMDMnMDAuMCJTIDM0wrA1NCc0MC4wIlc!5e0!3m2!1spt-BR!2sbr!4v1690000000000!5m2!1spt-BR!2sbr"
                className="w-full h-full grayscale opacity-70"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={`Mapa da ${settings.name}`}
              />
              <div className="absolute bottom-6 left-6 z-20 bg-background/90 p-4 rounded-lg border border-border" suppressHydrationWarning>
                <p className="font-bold uppercase text-xs tracking-widest mb-1">Nosso Endereco</p>
                <p className="text-sm text-muted-foreground">Venha nos visitar hoje mesmo.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    const load = async () => {
      const data = await getBusinessSettings()
      setSettings(data)
    }
    load()
  }, [])

  return (
    <footer className="border-t border-border py-12" suppressHydrationWarning>
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6" suppressHydrationWarning>
        <div className="flex items-center gap-2" suppressHydrationWarning>
          <Scissors className="h-5 w-5 text-primary" />
          <span className="text-lg font-extrabold tracking-tight uppercase">
            {settings?.name?.split(" ").slice(0, 1) || "Barbearia"} <span className="text-primary">{settings?.name?.split(" ").slice(1).join(" ") || "Rodrigues"}</span>
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          &copy; {new Date().getFullYear()} {settings?.name || "Barbearia Rodrigues"}. Todos os direitos reservados.
        </p>
        <div className="flex gap-8" suppressHydrationWarning>
          <a href="#" className="text-muted-foreground hover:text-foreground text-xs uppercase font-bold tracking-widest">
            Politicas
          </a>
          <a href="#" className="text-muted-foreground hover:text-foreground text-xs uppercase font-bold tracking-widest">
            Termos
          </a>
        </div>
      </div>
    </footer>
  )
}
