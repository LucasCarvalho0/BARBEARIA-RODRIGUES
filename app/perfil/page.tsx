"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { User as UserIcon, Mail, Phone, Crown, CalendarDays, LogOut, Scissors, MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ClientHeader } from "@/components/client/client-header"
import { ClientBottomNav } from "@/components/client/client-bottom-nav"
import { getCurrentUser, setCurrentUser, getBusinessSettings, getVipPlans } from "@/lib/store"
import type { User, BusinessSettings, VipPlan } from "@/lib/types"

export default function ClientProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [activeVip, setActiveVip] = useState<VipPlan | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const load = async () => {
      const current = getCurrentUser()
      if (!current) {
        router.push("/login")
        return
      }
      setUser(current)
      const [biz, plans] = await Promise.all([getBusinessSettings(), getVipPlans()])
      setSettings(biz)
      setActiveVip(plans.find((p) => p.clientEmail === current.email && p.status === "active") || null)
      setMounted(true)
    }
    load()
  }, [router])

  const handleLogout = () => {
    setCurrentUser(null)
    router.push("/")
  }

  if (!mounted || !user) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const initials = user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
  const rawPhone = (settings?.whatsapp || settings?.phone || "24998597539").replace(/\D/g, "")
  const barberPhone = rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-28 md:pb-12">
      <ClientHeader />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 flex flex-col gap-6 animate-fade-up">
        <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FFD500] text-[#050505] font-black text-xl flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold truncate">{user.name}</h2>
            <p className="text-xs text-[#A5A5A5]">Cliente Barbearia Rodrigues</p>
            {activeVip && (
              <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full bg-[#FFD500]/15 text-[#FFD500] text-[10px] font-bold uppercase">
                <Crown className="h-3 w-3" /> Plano Ativo ({activeVip.month})
              </span>
            )}
          </div>
        </div>

        <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">Meus Dados</h3>
          <div className="flex items-center gap-3 text-sm">
            <UserIcon className="h-4 w-4 text-[#FFD500]" />
            <span>{user.name}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Mail className="h-4 w-4 text-[#FFD500]" />
            <span className="truncate">{user.email}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Phone className="h-4 w-4 text-[#FFD500]" />
            <span>{user.whatsapp || "Não informado"}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/meus-agendamentos"
            className="bg-[#111111] border border-[#242424] hover:border-[#FFD500]/60 rounded-2xl p-4 flex items-center gap-3 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#1B1B1B] flex items-center justify-center text-[#FFD500]">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Agendamentos</p>
              <p className="text-xs text-[#A5A5A5]">Ver reservas e histórico</p>
            </div>
          </Link>

          <Link
            href="/vip"
            className="bg-[#111111] border border-[#242424] hover:border-[#FFD500]/60 rounded-2xl p-4 flex items-center gap-3 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#1B1B1B] flex items-center justify-center text-[#FFD500]">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Planos Mensais</p>
              <p className="text-xs text-[#A5A5A5]">Simples & VIP aos sábados</p>
            </div>
          </Link>

          <Link
            href="/agendar"
            className="bg-[#111111] border border-[#242424] hover:border-[#FFD500]/60 rounded-2xl p-4 flex items-center gap-3 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#1B1B1B] flex items-center justify-center text-[#FFD500]">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Novo Corte</p>
              <p className="text-xs text-[#A5A5A5]">Escolher serviço e horário</p>
            </div>
          </Link>

          <a
            href={`https://wa.me/${barberPhone}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#111111] border border-[#242424] hover:border-green-500/60 rounded-2xl p-4 flex items-center gap-3 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-green-500/15 flex items-center justify-center text-green-400">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm">WhatsApp</p>
              <p className="text-xs text-[#A5A5A5]">Falar com a barbearia</p>
            </div>
          </a>
        </div>

        <Button
          onClick={handleLogout}
          variant="outline"
          className="w-full h-12 rounded-2xl border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 font-bold"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sair da Conta
        </Button>
      </main>

      <ClientBottomNav />
    </div>
  )
}
