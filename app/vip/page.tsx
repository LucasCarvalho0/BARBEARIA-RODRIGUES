"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Info,
  Crown,
  Scissors,
  MessageCircle,
  QrCode,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { ClientHeader } from "@/components/client/client-header"
import { ClientBottomNav } from "@/components/client/client-bottom-nav"
import {
  getCurrentUser,
  syncCurrentUser,
  saveVipPlan,
  getVipPlans,
  getVipOccupiedSlots,
  getBusinessSettings,
  getSlotsForWorkingDay,
  getEffectivePlanTiers,
} from "@/lib/store"
import type { VipPlan, BusinessSettings } from "@/lib/types"
import { generateId } from "@/lib/utils"
import type { PlanTierId } from "@/lib/store"

const MONTHS = [
  "Janeiro", "Fevereiro", "Marco", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
]

function VipContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialPlan = searchParams.get("plan") as PlanTierId | null

  const [mounted, setMounted] = useState(false)
  const [user, setUser] = useState<ReturnType<typeof getCurrentUser>>(null)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<PlanTierId | null>(
    initialPlan === "simples" || initialPlan === "completo" ? initialPlan : null
  )
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null)
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear())
  const [selectedTime, setSelectedTime] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const [copiedPix, setCopiedPix] = useState(false)
  const [existingPlans, setExistingPlans] = useState<VipPlan[]>([])
  const [occupiedSlots, setOccupiedSlots] = useState<string[]>([])
  const [timeSlots, setTimeSlots] = useState<string[]>([])

  useEffect(() => {
    const load = async () => {
      const currentUser = await syncCurrentUser()
      if (!currentUser) {
        router.push("/login")
        return
      }
      setUser(currentUser)

      const [plansData, settingsData] = await Promise.all([
        getVipPlans(),
        getBusinessSettings(),
      ])

      setExistingPlans(plansData.filter((p) => p.clientEmail === currentUser.email))
      setSettings(settingsData)

      const saturdayHours = settingsData.workingHours[6]
      if (saturdayHours && saturdayHours.isOpen) {
        setTimeSlots(getSlotsForWorkingDay(saturdayHours))
      } else {
        setTimeSlots([
          "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
          "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00",
        ])
      }

      setMounted(true)
    }
    load()
  }, [router])

  useEffect(() => {
    const loadOccupied = async () => {
      if (selectedMonth !== null) {
        const slots = await getVipOccupiedSlots(MONTHS[selectedMonth], selectedYear)
        setOccupiedSlots(slots)
      }
    }
    loadOccupied()
  }, [selectedMonth, selectedYear])

  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()
  const planTiers = getEffectivePlanTiers(settings)

  const getAvailableMonths = () => {
    const months: { month: number; year: number; label: string }[] = []
    for (let i = 0; i < 4; i++) {
      const m = (currentMonth + i) % 12
      const y = currentYear + Math.floor((currentMonth + i) / 12)
      months.push({ month: m, year: y, label: MONTHS[m] })
    }
    return months
  }

  const getBarberWhatsappUrl = (customText?: string) => {
    const rawPhone = (settings?.whatsapp || settings?.phone || "24998597539").replace(/\D/g, "")
    const phoneWithCountry = rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`
    if (!customText) return `https://wa.me/${phoneWithCountry}`
    return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(customText)}`
  }

  const handleSubmit = async () => {
    if (!user || selectedMonth === null || !selectedTime || !settings || !selectedPlan) return

    const tier = planTiers[selectedPlan]
    const monthLabel = MONTHS[selectedMonth]

    try {
      await saveVipPlan({
        id: generateId(),
        clientName: user.name,
        clientEmail: user.email,
        clientWhatsapp: user.whatsapp,
        month: monthLabel,
        year: selectedYear,
        fixedTime: selectedTime,
        price: tier.price,
        status: "pending",
        createdAt: new Date().toISOString(),
        planType: selectedPlan,
        usedCuts: 0,
        usedBarba: 0,
        usedPigmentacao: 0,
      })

      setSubmitted(true)
      toast.success(`${tier.name} solicitado! Abrindo WhatsApp...`)

      const msg =
        `Olá! Acabei de realizar o pagamento via Pix do *${tier.name}* na ${settings.name || "Barbearia Rodrigues"}.\n` +
        `Nome: ${user.name}\n` +
        `Mês: ${monthLabel} ${selectedYear}\n` +
        `Horário fixo (Sábados): ${selectedTime}\n` +
        `Valor: R$ ${tier.price.toFixed(2).replace(".", ",")}\n` +
        `Segue o comprovante para confirmação!`

      window.open(getBarberWhatsappUrl(msg), "_blank")
    } catch (error: any) {
      const msg = error.message || "Erro desconhecido"
      toast.error(`Erro ao solicitar plano: ${msg}`)
    }
  }

  const copyPixKey = () => {
    if (!settings) return
    navigator.clipboard.writeText(settings.pixKey)
    setCopiedPix(true)
    toast.success("Chave Pix copiada!")
    setTimeout(() => setCopiedPix(false), 2500)
  }

  if (!mounted || !user || !settings) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const currentTier = selectedPlan ? planTiers[selectedPlan] : null

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-28 md:pb-12">
      <ClientHeader />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8 animate-fade-up">
        {!submitted ? (
          <>
            {/* Step 1: Choose Plan */}
            <section className="flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-[#FFD500] text-[#050505] flex items-center justify-center font-black text-sm">
                  1
                </span>
                <div>
                  <h2 className="text-xl font-extrabold uppercase tracking-tight">Escolha seu Plano Mensal</h2>
                  <p className="text-xs text-[#A5A5A5]">Válido para os sábados do mês com horário fixo garantido.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Plano Simples */}
                <button
                  onClick={() => setSelectedPlan("simples")}
                  className={`relative text-left rounded-3xl border-2 p-6 transition-all duration-200 active:scale-[0.99] ${
                    selectedPlan === "simples"
                      ? "border-[#FFD500] bg-[#FFD500]/10 shadow-[0_0_24px_rgba(255,213,0,0.15)]"
                      : "border-[#242424] bg-[#111111] hover:border-[#FFD500]/50"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#1B1B1B] border border-[#242424] flex items-center justify-center">
                      <Scissors className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg text-white">{planTiers.simples.name}</h4>
                      <p className="text-xs text-[#A5A5A5]">{planTiers.simples.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1 mb-4">
                    <span className="text-[#A5A5A5] text-sm">R$</span>
                    <span className="text-4xl font-black text-white">{planTiers.simples.price}</span>
                    <span className="text-[#A5A5A5] text-sm">/mês</span>
                  </div>
                  <ul className="space-y-2">
                    {planTiers.simples.includes.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-sm text-[#A5A5A5]">
                        <CheckCircle2 className="h-4 w-4 text-[#FFD500] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  {selectedPlan === "simples" && (
                    <CheckCircle2 className="h-6 w-6 text-[#FFD500] absolute top-4 right-4" />
                  )}
                </button>

                {/* Plano VIP / Completo */}
                <button
                  onClick={() => setSelectedPlan("completo")}
                  className={`relative text-left rounded-3xl border-2 p-6 transition-all duration-200 active:scale-[0.99] ${
                    selectedPlan === "completo"
                      ? "border-[#FFD500] bg-gradient-to-br from-[#FFD500]/15 to-[#111111] shadow-[0_0_28px_rgba(255,213,0,0.2)]"
                      : "border-[#FFD500]/40 bg-gradient-to-br from-[#1B1B1B] to-[#111111] hover:border-[#FFD500]"
                  }`}
                >
                  <span className="absolute -top-3 right-5 bg-[#FFD500] text-[#050505] text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
                    VIP • Popular
                  </span>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#FFD500] flex items-center justify-center">
                      <Crown className="h-5 w-5 text-[#050505]" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg text-white">{planTiers.completo.name}</h4>
                      <p className="text-xs text-[#A5A5A5]">{planTiers.completo.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1 mb-4">
                    <span className="text-[#FFD500] text-sm">R$</span>
                    <span className="text-4xl font-black text-[#FFD500]">{planTiers.completo.price}</span>
                    <span className="text-[#A5A5A5] text-sm">/mês</span>
                  </div>
                  <ul className="space-y-2">
                    {planTiers.completo.includes.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-sm text-white/90">
                        <CheckCircle2 className="h-4 w-4 text-[#FFD500] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  {selectedPlan === "completo" && (
                    <CheckCircle2 className="h-6 w-6 text-[#FFD500] absolute top-4 right-4" />
                  )}
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#111111] border border-[#242424] flex items-start gap-3">
                <Info className="h-4 w-4 text-[#FFD500] shrink-0 mt-0.5" />
                <p className="text-xs text-[#A5A5A5] leading-relaxed">
                  O plano é mensal e garante seu horário fixo todos os sábados do mês escolhido. Após o Pix, seu pedido fica <strong className="text-[#FFD500]">pendente</strong> até o barbeiro confirmar o recebimento.
                </p>
              </div>
            </section>

            {selectedPlan && (
              <>
                {/* Step 2: Month */}
                <section className="flex flex-col gap-4 animate-fade-up">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#FFD500] text-[#050505] flex items-center justify-center font-black text-sm">
                      2
                    </span>
                    <h3 className="text-lg font-extrabold uppercase tracking-tight">Escolha o Mês</h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {getAvailableMonths().map(({ month, year, label }) => {
                      const active = selectedMonth === month && selectedYear === year
                      return (
                        <button
                          key={`${month}-${year}`}
                          onClick={() => {
                            setSelectedMonth(month)
                            setSelectedYear(year)
                            setSelectedTime("")
                          }}
                          className={`p-4 rounded-2xl border-2 font-bold text-center transition-all active:scale-95 ${
                            active
                              ? "border-[#FFD500] bg-[#FFD500] text-[#050505]"
                              : "border-[#242424] bg-[#111111] text-white hover:border-[#FFD500]/50"
                          }`}
                        >
                          <span className="block text-sm font-extrabold">{label}</span>
                          <span className={`block text-[11px] ${active ? "text-[#050505]/70" : "text-[#A5A5A5]"}`}>
                            {year}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </section>

                {selectedMonth !== null && (
                  <>
                    {/* Step 3: Time */}
                    <section className="flex flex-col gap-4 animate-fade-up">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-[#FFD500] text-[#050505] flex items-center justify-center font-black text-sm">
                          3
                        </span>
                        <div>
                          <h3 className="text-lg font-extrabold uppercase tracking-tight">Horário Fixo (Sábados)</h3>
                          <p className="text-xs text-[#A5A5A5]">
                            Recorrente todos os sábados de {MONTHS[selectedMonth]} {selectedYear}.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                        {timeSlots.map((time) => {
                          const isOccupied = occupiedSlots.includes(time)
                          const isSelected = selectedTime === time
                          return (
                            <button
                              key={time}
                              disabled={isOccupied}
                              onClick={() => setSelectedTime(time)}
                              className={`py-3 rounded-xl border font-bold text-sm transition-all active:scale-95 ${
                                isSelected
                                  ? "border-[#FFD500] bg-[#FFD500] text-[#050505] font-black shadow-[0_0_16px_rgba(255,213,0,0.3)]"
                                  : isOccupied
                                  ? "opacity-30 cursor-not-allowed bg-[#111111] border-[#1B1B1B] line-through"
                                  : "border-[#242424] bg-[#111111] text-white hover:border-[#FFD500]/50"
                              }`}
                            >
                              <span>{time}</span>
                              {isOccupied && <X aria-hidden="true" className="ml-1 inline h-3.5 w-3.5 align-[-2px]" />}
                            </button>
                          )
                        })}
                      </div>
                    </section>

                    {/* Step 4: Payment Pix */}
                    <section className="flex flex-col gap-4 pt-4 border-t border-[#242424] animate-fade-up">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-[#FFD500] text-[#050505] flex items-center justify-center font-black text-sm">
                          4
                        </span>
                        <h3 className="text-lg font-extrabold uppercase tracking-tight">Pagamento via Pix</h3>
                      </div>

                      <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-center">
                        <div className="w-36 h-36 rounded-2xl bg-[#1B1B1B] border border-[#242424] flex flex-col items-center justify-center shrink-0">
                          <QrCode className="h-12 w-12 text-[#FFD500] mb-2" />
                          <span className="text-[11px] font-bold text-[#A5A5A5]">Pagamento Pix</span>
                        </div>

                        <div className="flex-1 w-full flex flex-col gap-4 text-center md:text-left">
                          <div>
                            <p className="text-xs font-bold text-[#A5A5A5] uppercase tracking-wider">
                              {currentTier?.name} • {MONTHS[selectedMonth]} {selectedYear} {selectedTime && `• ${selectedTime}`}
                            </p>
                            <p className="text-3xl font-black text-[#FFD500] mt-1">
                              R$ {currentTier?.price},00
                            </p>
                          </div>

                          <div className="bg-[#1B1B1B] border border-[#242424] rounded-xl px-4 py-3 text-xs font-mono break-all">
                            <span className="text-[#A5A5A5] mr-1.5">Chave Pix:</span>
                            <span className="font-bold text-white">{settings.pixKey}</span>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2.5">
                            <Button
                              variant="outline"
                              onClick={copyPixKey}
                              className="flex-1 h-12 rounded-xl border-[#242424] bg-[#1B1B1B] text-white hover:border-[#FFD500] hover:text-[#FFD500] font-bold"
                            >
                              {copiedPix ? <Check className="mr-2 h-4 w-4 text-green-400" /> : <Copy className="mr-2 h-4 w-4" />}
                              {copiedPix ? "Chave Copiada!" : "Copiar Chave Pix"}
                            </Button>
                            <Button
                              onClick={handleSubmit}
                              disabled={selectedMonth === null || !selectedTime}
                              className="flex-1 h-12 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold btn-yellow-glow disabled:opacity-40"
                            >
                              <CheckCircle2 className="mr-2 h-4 w-4" />
                              Já realizei o pagamento
                            </Button>
                          </div>
                        </div>
                      </div>
                    </section>
                  </>
                )}
              </>
            )}

            {/* Existing plans */}
            {existingPlans.length > 0 && (
              <div className="rounded-3xl bg-[#111111] border border-[#242424] p-5">
                <h3 className="font-bold text-xs uppercase tracking-wider text-[#A5A5A5] mb-3">
                  Minhas Assinaturas
                </h3>
                <div className="flex flex-col gap-2.5">
                  {existingPlans.map((plan) => (
                    <div key={plan.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-[#1B1B1B] rounded-2xl">
                      <div>
                        <span className="font-bold text-sm">{plan.month} {plan.year}</span>
                        <span className="text-xs text-[#A5A5A5] ml-2">às {plan.fixedTime}</span>
                        {plan.planType && (
                          <span className="ml-2 text-[10px] font-bold text-[#FFD500] bg-[#FFD500]/15 px-2 py-0.5 rounded-full">
                            {planTiers[plan.planType]?.name || plan.planType}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          plan.status === "active"
                            ? "bg-green-500/15 text-green-400"
                            : plan.status === "pending"
                            ? "bg-[#FFD500]/15 text-[#FFD500]"
                            : "bg-[#242424] text-[#A5A5A5]"
                        }`}>
                          {plan.status === "active" ? "Ativo" : plan.status === "pending" ? "Pendente" : plan.status === "expired" ? "Expirado" : "Cancelado"}
                        </span>
                        {plan.status === "active" && (
                          <a
                            href={getBarberWhatsappUrl()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 text-white text-[11px] font-bold hover:bg-green-700"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-6 py-10 text-center animate-fade-up">
            <div className="w-20 h-20 bg-[#FFD500]/15 rounded-full flex items-center justify-center animate-pulse-glow">
              <Clock className="h-10 w-10 text-[#FFD500]" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Aguardando Confirmação</h2>
              <p className="text-sm text-[#A5A5A5] max-w-md mt-2">
                Sua solicitação está <strong className="text-[#FFD500]">PENDENTE</strong>. Envie o comprovante no WhatsApp para o barbeiro confirmar seu Pix.
              </p>
            </div>
            <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 w-full max-w-md text-left space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#A5A5A5]">Plano</span>
                <span className="font-bold">{currentTier?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A5A5A5]">Mês</span>
                <span className="font-bold">{selectedMonth !== null && MONTHS[selectedMonth]} {selectedYear}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A5A5A5]">Horário fixo</span>
                <span className="font-bold">{selectedTime} (Sábados)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A5A5A5]">Valor</span>
                <span className="font-black text-[#FFD500]">R$ {currentTier?.price},00</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#242424]">
                <span className="text-[#A5A5A5]">Status</span>
                <span className="text-[#FFD500] font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-[#FFD500] rounded-full animate-pulse" />
                  Pendente
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
              <a
                href={getBarberWhatsappUrl(
                  `Olá! Acabei de fazer o Pix do *${currentTier?.name}*.\nNome: ${user.name}\nMês: ${selectedMonth !== null ? MONTHS[selectedMonth] : ""} ${selectedYear}\nHorário fixo (Sábados): ${selectedTime}\nValor: R$ ${currentTier?.price},00\nSegue o comprovante!`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-12 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar Comprovante no WhatsApp
              </a>
              <Button
                onClick={() => router.push("/meus-agendamentos")}
                className="flex-1 h-12 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold btn-yellow-glow"
              >
                Ver Agendamentos
              </Button>
            </div>
          </div>
        )}
      </main>
      <ClientBottomNav />
    </div>
  )
}

export default function VipPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050505] flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <VipContent />
    </Suspense>
  )
}
