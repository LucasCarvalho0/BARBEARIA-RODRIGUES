"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import {
  Bell,
  Search,
  Scissors,
  Crown,
  Calendar,
  Clock,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Star,
  User as UserIcon,
  Phone,
  AlertCircle,
  Gift,
} from "lucide-react"
import { ClientHeader } from "@/components/client/client-header"
import { ClientBottomNav } from "@/components/client/client-bottom-nav"
import {
  syncCurrentUser,
  getServices,
  getAppointments,
  getVipPlans,
  getBusinessSettings,
  getEffectivePlanTiers,
  getChristmasPromotionProgress,
} from "@/lib/store"
import type { ChristmasPromotionProgress } from "@/lib/store"
import { getServiceImage } from "@/lib/service-images"
import { getChristmasCampaign } from "@/lib/christmas-promotion"
import type { Service, Appointment, VipPlan, BusinessSettings, User } from "@/lib/types"

const MONTHS_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]

const categories = [
  { id: "all", label: "Todos", icon: Sparkles },
  { id: "corte", label: "Cortes", icon: Scissors },
  { id: "barba", label: "Barba", icon: UserIcon },
  { id: "quimica", label: "Luzes/Cor", icon: Star },
  { id: "vip", label: "VIP", icon: Crown },
]

export default function ClientHomePage() {
  const router = useRouter()
  const christmasCampaign = getChristmasCampaign()
  const [mounted, setMounted] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [vipPlans, setVipPlans] = useState<VipPlan[]>([])
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [christmas, setChristmas] = useState<ChristmasPromotionProgress | null>(null)
  const [search, setSearch] = useState("")
  const [activeCategory, setActiveCategory] = useState("all")

  useEffect(() => {
    const load = async () => {
      const currentUser = await syncCurrentUser()
      if (!currentUser) {
        router.push("/login")
        return
      }
      setUser(currentUser)

      const [srv, apts, vips, biz, promo] = await Promise.all([
        getServices(),
        getAppointments(),
        getVipPlans(),
        getBusinessSettings(),
        getChristmasPromotionProgress().catch(() => null),
      ])

      setServices(srv.filter((s) => s.active))
      setAppointments(
        apts
          .filter((a) => a.clientEmail === currentUser.email)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      )
      setVipPlans(
        vips
          .filter((p) => p.clientEmail === currentUser.email)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      )
      setSettings(biz)
      setChristmas(promo)
      setMounted(true)
    }
    load()
  }, [router])

  useEffect(() => {
    if (!user) return
    const refreshChristmasProgress = () => {
      getChristmasPromotionProgress().then(setChristmas).catch(() => {})
    }
    const interval = window.setInterval(refreshChristmasProgress, 30000)
    window.addEventListener("focus", refreshChristmasProgress)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener("focus", refreshChristmasProgress)
    }
  }, [user])

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      const matchesSearch =
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.description.toLowerCase().includes(search.toLowerCase())
      if (!matchesSearch) return false
      if (activeCategory === "all") return true
      const n = s.name.toLowerCase()
      if (activeCategory === "corte") return n.includes("máquina") || n.includes("maquina") || n.includes("tesoura") || n.includes("navalhado") || n.includes("pezinho")
      if (activeCategory === "barba") return n.includes("barba") || n.includes("sobrancelha") || n.includes("pigment")
      if (activeCategory === "quimica") return n.includes("luzes") || n.includes("nevou") || n.includes("colora")
      return true
    })
  }, [services, search, activeCategory])

  const upcomingAppointments = appointments.filter(
    (a) => a.status === "pending" || a.status === "confirmed"
  )
  const pendingCount =
    appointments.filter((a) => a.status === "pending").length +
    vipPlans.filter((p) => p.status === "pending").length

  const planTiers = getEffectivePlanTiers(settings)
  const now = new Date()
  const nextMonths = Array.from({ length: 3 }, (_, i) => {
    const m = (now.getMonth() + i) % 12
    return MONTHS_SHORT[m]
  })

  if (!mounted || !user) {
    return (
      <div className="min-h-screen bg-[#050505] p-6 space-y-6">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="h-14 bg-[#111111] rounded-2xl animate-pulse" />
          <div className="h-12 bg-[#111111] rounded-2xl animate-pulse" />
          <div className="grid grid-cols-2 gap-4">
            <div className="h-48 bg-[#111111] rounded-2xl animate-pulse" />
            <div className="h-48 bg-[#111111] rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-28 md:pb-12">
      <ClientHeader />

      <main className="max-w-5xl w-full min-w-0 mx-auto px-4 sm:px-6 pt-5 flex flex-col gap-7 animate-fade-up overflow-x-hidden">
        {/* Welcome Header (Reference Screen 1) */}
        <section className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#FFD500] text-[#050505] font-black text-base flex items-center justify-center shadow-[0_0_20px_rgba(255,213,0,0.25)] shrink-0">
              {initials}
            </div>
            <div>
              <p className="text-xs text-[#A5A5A5] font-medium">Bem-vindo</p>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight flex items-center gap-1.5">
                Olá, {user.name.split(" ")[0]} 👋
              </h2>
            </div>
          </div>

          <Link
            href="/meus-agendamentos"
            className="relative w-11 h-11 rounded-2xl bg-[#111111] border border-[#242424] flex items-center justify-center hover:border-[#FFD500]/50 transition-colors"
            aria-label="Notificações e agendamentos"
          >
            <Bell className="h-5 w-5 text-white" />
            {pendingCount > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#FFD500] ring-2 ring-[#111111]" />
            )}
          </Link>
        </section>

        {/* Alerta de WhatsApp pendente */}
        {!user.whatsapp && (
          <section className="bg-gradient-to-r from-amber-500/15 via-[#FFD500]/10 to-transparent border border-[#FFD500]/40 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-up">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFD500] text-[#050505] flex items-center justify-center shrink-0 font-bold">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  Complete seu cadastro: informe seu WhatsApp
                </p>
                <p className="text-xs text-[#A5A5A5] mt-0.5">
                  O barbeiro precisa do seu número para confirmar reservas e avisar sobre seus agendamentos.
                </p>
              </div>
            </div>
            <Link
              href="/perfil"
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0 hover:bg-[#FFD500]/90 transition-colors"
            >
              Completar Perfil <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        )}

        {christmas && (christmas.active || christmas.startsLater) && (
          <section className="rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-950/60 via-[#111111] to-[#111111] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-red-500/15 text-red-300 flex items-center justify-center shrink-0">
                <Gift className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold text-white">Especial de Natal: 10 cortes + 1 serviço grátis</p>
                <p className="text-xs text-[#A5A5A5] mt-1">A contagem e os resgates acontecem de 1º a 31 de dezembro de {christmasCampaign.year}. A cada 10 cortes confirmados pelo barbeiro, escolha um serviço grátis.</p>
                {christmas.startsLater && <p className="text-xs text-red-200 mt-2">A contagem começa em 1º de dezembro.</p>}
                {christmas.active && <>
                  <div className="mt-3 h-2 rounded-full bg-[#242424] overflow-hidden" role="progressbar" aria-valuenow={christmas.cutProgress} aria-valuemin={0} aria-valuemax={christmas.cutGoal}>
                    <div className="h-full bg-red-400 rounded-full transition-all" style={{ width: `${Math.min(100, christmas.cutProgress / christmas.cutGoal * 100)}%` }} />
                  </div>
                  <p className="text-xs text-white mt-1.5">{christmas.availableRewards > 0 ? `Você tem ${christmas.availableRewards} serviço(s) grátis para agendar.` : `${christmas.cutProgress} de ${christmas.cutGoal} cortes confirmados neste ciclo.`}</p>
                </>}
              </div>
            </div>
            {christmas.availableRewards > 0 && <Link href={`/agendar?promotion=${christmas.campaign}`} className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-red-500 text-white font-extrabold text-xs uppercase flex items-center justify-center gap-2 shrink-0 hover:bg-red-400">Agendar serviço grátis <ArrowRight className="h-4 w-4" /></Link>}
          </section>
        )}

        {/* Search Input */}
        <section className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#FFD500]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar serviço (corte, barba, luzes...)"
            className="w-full h-12 pl-11 pr-4 rounded-2xl bg-[#111111] border border-[#242424] text-sm text-white placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#FFD500] transition-colors"
          />
        </section>

        {/* Categories Row (Best Category from Reference) */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Categorias</h3>
            <Link href="/agendar" className="text-xs font-semibold text-[#FFD500] hover:underline">
              Ver todos
            </Link>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto pb-2 hide-scrollbar">
            {categories.map((cat) => {
              const Icon = cat.icon
              const isSelected = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    if (cat.id === "vip") {
                      router.push("/vip")
                      return
                    }
                    setActiveCategory(cat.id)
                  }}
                  className="flex flex-col items-center gap-2 shrink-0 group"
                >
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center border transition-all duration-200 active:scale-95 ${
                      isSelected
                        ? "bg-[#FFD500] text-[#050505] border-[#FFD500] shadow-[0_0_20px_rgba(255,213,0,0.25)]"
                        : "bg-[#111111] text-white border-[#242424] group-hover:border-[#FFD500]/50"
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      isSelected ? "text-[#FFD500]" : "text-[#A5A5A5]"
                    }`}
                  >
                    {cat.label}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Services Showcase (Reference Cards with Photos) */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Serviços Disponíveis</h3>
            <Link href="/agendar" className="text-xs font-semibold text-[#FFD500] hover:underline">
              Agendar agora
            </Link>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible">
            {filteredServices.slice(0, 6).map((service) => (
              <div
                key={service.id}
                onClick={() => router.push(`/agendar?service=${service.id}`)}
                className="min-w-[240px] sm:min-w-0 bg-[#111111] border border-[#242424] hover:border-[#FFD500]/60 rounded-3xl overflow-hidden cursor-pointer group transition-all duration-200 flex flex-col"
              >
                <div className="relative h-36 w-full overflow-hidden bg-[#1B1B1B]">
                  <Image
                    src={getServiceImage(service.name)}
                    alt={service.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#050505]/80 backdrop-blur-md text-[10px] font-bold text-[#FFD500] border border-[#242424]">
                    {service.duration} min
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-base text-white">{service.name}</h4>
                    <p className="text-xs text-[#A5A5A5] line-clamp-2 mt-1">{service.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#242424]">
                    <span className="text-lg font-extrabold text-[#FFD500]">
                      R$ {service.price.toFixed(2).replace(".", ",")}
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-[#FFD500] text-[#050505] flex items-center justify-center group-hover:bg-[#EBC400] transition-colors">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Planos Simples & VIP */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">Planos Mensais (Sábados)</h3>
              <p className="text-xs text-[#A5A5A5]">Horário fixo garantido todos os sábados do mês</p>
            </div>
            <Link href="/vip" className="text-xs font-semibold text-[#FFD500] hover:underline">
              Contratar
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Plano Simples */}
            <div className="bg-[#111111] border border-[#242424] rounded-3xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#1B1B1B] border border-[#242424] flex items-center justify-center">
                      <Scissors className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-bold text-base">{planTiers.simples.name}</h4>
                      <p className="text-xs text-[#A5A5A5]">{planTiers.simples.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-xl font-black text-white">
                    R$ {planTiers.simples.price}
                    <span className="text-xs font-normal text-[#A5A5A5]">/mês</span>
                  </span>
                </div>
                <ul className="space-y-1.5 mb-3">
                  {planTiers.simples.includes.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-xs text-[#A5A5A5]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#FFD500] shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-[#A5A5A5]">Meses disponíveis:</span>
                  {nextMonths.map((m) => (
                    <span key={m} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#1B1B1B] text-white">
                      {m}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                href="/vip?plan=simples"
                className="w-full py-2.5 rounded-xl bg-[#1B1B1B] hover:bg-[#FFD500] hover:text-[#050505] border border-[#242424] text-center text-xs font-bold uppercase tracking-wider transition-all"
              >
                Escolher Plano Simples
              </Link>
            </div>

            {/* Plano VIP / Completo */}
            <div className="bg-gradient-to-br from-[#1B1B1B] to-[#111111] border-2 border-[#FFD500]/60 rounded-3xl p-5 flex flex-col justify-between gap-4 relative overflow-hidden">
              <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#FFD500] text-[#050505] text-[10px] font-black uppercase tracking-wider">
                VIP
              </div>
              <div>
                <div className="flex items-center gap-2.5 mb-3 pr-14">
                  <div className="w-10 h-10 rounded-xl bg-[#FFD500] flex items-center justify-center">
                    <Crown className="h-5 w-5 text-[#050505]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-white">{planTiers.completo.name}</h4>
                    <p className="text-xs text-[#A5A5A5]">{planTiers.completo.subtitle}</p>
                  </div>
                </div>
                <p className="text-2xl font-black text-[#FFD500] mb-3">
                  R$ {planTiers.completo.price}
                  <span className="text-xs font-normal text-[#A5A5A5]">/mês</span>
                </p>
                <ul className="space-y-1.5 mb-3">
                  {planTiers.completo.includes.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-xs text-white/90">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#FFD500] shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/vip?plan=completo"
                className="w-full py-3 rounded-xl bg-[#FFD500] text-[#050505] text-center text-xs font-extrabold uppercase tracking-wider btn-yellow-glow"
              >
                Assinar Plano VIP
              </Link>
            </div>
          </div>
        </section>

        {/* Próximos Agendamentos e Planos */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Próximos Agendamentos</h3>
            <Link href="/meus-agendamentos" className="text-xs font-semibold text-[#FFD500] hover:underline">
              Histórico completo
            </Link>
          </div>

          {upcomingAppointments.length === 0 && vipPlans.length === 0 ? (
            <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 text-center">
              <Calendar className="h-8 w-8 text-[#A5A5A5] mx-auto mb-2" />
              <p className="text-sm font-semibold text-white">Nenhum agendamento ativo</p>
              <p className="text-xs text-[#A5A5A5] mt-1 mb-4">Escolha um horário aos sábados e garanta seu corte.</p>
              <Link
                href="/agendar"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFD500] text-[#050505] text-xs font-extrabold uppercase tracking-wider btn-yellow-glow"
              >
                Agendar agora
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {upcomingAppointments.slice(0, 4).map((apt) => (
                <div key={apt.id} className="bg-[#111111] border border-[#242424] rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#FFD500] truncate">
                      {apt.services?.map((s) => s.name).join(" + ")}
                    </p>
                    <p className="text-sm font-bold text-white mt-0.5 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#A5A5A5]" />
                      {new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR")}
                      <Clock className="h-3.5 w-3.5 text-[#A5A5A5] ml-1" />
                      {apt.time}
                    </p>
                    <p className="text-[11px] text-[#A5A5A5] capitalize mt-0.5">
                      Pagamento: {apt.paymentMethod} • R$ {apt.totalPrice.toFixed(2).replace(".", ",")}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full shrink-0 ${
                      apt.status === "confirmed"
                        ? "bg-green-500/15 text-green-400"
                        : "bg-[#FFD500]/15 text-[#FFD500]"
                    }`}
                  >
                    {apt.status === "confirmed" ? "Confirmado" : "Pendente"}
                  </span>
                </div>
              ))}

              {vipPlans.slice(0, 2).map((plan) => (
                <div key={plan.id} className="bg-[#111111] border border-[#FFD500]/30 rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#FFD500] flex items-center gap-1">
                      <Crown className="h-3.5 w-3.5" />
                      {plan.planType === "completo" ? planTiers.completo.name : planTiers.simples.name}
                    </p>
                    <p className="text-sm font-bold text-white mt-0.5">
                      {plan.month} {plan.year} • {plan.fixedTime} (Sábados)
                    </p>
                    <p className="text-[11px] text-[#A5A5A5] mt-0.5">
                      Pix • R$ {plan.price.toFixed(2).replace(".", ",")}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full shrink-0 ${
                      plan.status === "active"
                        ? "bg-green-500/15 text-green-400"
                        : plan.status === "pending"
                        ? "bg-[#FFD500]/15 text-[#FFD500]"
                        : "bg-[#1B1B1B] text-[#A5A5A5]"
                    }`}
                  >
                    {plan.status === "active" ? "Ativo" : plan.status === "pending" ? "Pendente" : plan.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <ClientBottomNav />
    </div>
  )
}
