"use client"

import { useState, useEffect, useCallback, useMemo, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  Star,
  CreditCard,
  Banknote,
  Smartphone,
  Wallet,
  Sun,
  Sunrise,
  Moon,
  Clock,
  Crown,
  Copy,
  Check,
  X,
  MapPin,
  Phone,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { ClientHeader } from "@/components/client/client-header"
import { ClientBottomNav } from "@/components/client/client-bottom-nav"
import {
  syncCurrentUser,
  getServices,
  getTimeSlotAvailability,
  saveAppointment,
  getBusinessSettings,
  getBlockedDates,
  updateUserProfile,
  getChristmasPromotionProgress,
} from "@/lib/store"
import { CHRISTMAS_CAMPAIGN_KEY, isChristmasCutService } from "@/lib/christmas-promotion"
import { getServiceImage } from "@/lib/service-images"
import { generateId } from "@/lib/utils"
import type { Service, User, BusinessSettings } from "@/lib/types"

const STEPS = ["Serviços", "Data & Hora", "Pagamento"]
const WEEKDAYS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"]

type PaymentMethod = "pix" | "credit" | "debit" | "cash"

const paymentOptions: { value: PaymentMethod; label: string; icon: typeof CreditCard }[] = [
  { value: "pix", label: "Pix", icon: Smartphone },
  { value: "credit", label: "Crédito", icon: CreditCard },
  { value: "debit", label: "Débito", icon: Wallet },
  { value: "cash", label: "Dinheiro", icon: Banknote },
]

function isDateOpenForBusiness(
  date: Date,
  settings: BusinessSettings,
  blockedDates: string[]
): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (date < today) return false

  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  const dateStr = `${y}-${m}-${d}`

  if (blockedDates.includes(dateStr)) return false

  const special = settings.specialDates?.find((sd) => sd.date === dateStr)
  if (special) return special.isOpen

  const dayConfig = settings.workingHours?.[date.getDay()]
  return Boolean(dayConfig?.isOpen)
}

function BookingContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedServiceId = searchParams.get("service")
  const isChristmasPromo = searchParams.get("promotion") === CHRISTMAS_CAMPAIGN_KEY

  const [mounted, setMounted] = useState(false)
  const [step, setStep] = useState(0)
  const [selectedServices, setSelectedServices] = useState<Service[]>([])
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedTime, setSelectedTime] = useState<string>("")
  const [selectedPeriod, setSelectedPeriod] = useState<"Manhã" | "Tarde" | "Noite">("Manhã")
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix")
  const [allSlots, setAllSlots] = useState<string[]>([])
  const [bookedSlots, setBookedSlots] = useState<string[]>([])
  const [slotLoadError, setSlotLoadError] = useState(false)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [savingAppointment, setSavingAppointment] = useState(false)
  const [services, setServices] = useState<Service[]>([])
  const [blockedDates, setBlockedDates] = useState<string[]>([])
  const [user, setUser] = useState<User | null>(null)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [copiedPix, setCopiedPix] = useState(false)
  const [missingPhoneModalOpen, setMissingPhoneModalOpen] = useState(false)
  const [modalPhoneInput, setModalPhoneInput] = useState("")
  const [savingPhone, setSavingPhone] = useState(false)

  const [viewMonth, setViewMonth] = useState(() => {
    if (isChristmasPromo) return new Date(2026, 11, 1)
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), 1)
  })

  useEffect(() => {
    const init = async () => {
      const currentUser = await syncCurrentUser()
      if (!currentUser) {
        router.push("/login")
        return
      }
      setUser(currentUser)

      const [fetchedServices, bizSettings, blocked] = await Promise.all([
        getServices(),
        getBusinessSettings(),
        getBlockedDates(),
      ])
      const activeServices = fetchedServices.filter((s) => s.active)
      setSettings(bizSettings)
      setServices(activeServices)
      setBlockedDates(blocked)

      if (isChristmasPromo) {
        try {
          const progress = await getChristmasPromotionProgress()
          if (!progress.active || progress.availableRewards < 1) {
            toast.error("Você não tem um corte grátis disponível neste momento.")
            router.replace("/inicio")
            return
          }
        } catch {
          toast.error("Não foi possível confirmar seu prêmio. Tente novamente.")
          router.replace("/inicio")
          return
        }
      }

      if (preselectedServiceId) {
        const found = activeServices.find((s) => s.id === preselectedServiceId)
        if (found) setSelectedServices([found])
      }
      setMounted(true)
    }
    init()
  }, [router, preselectedServiceId, isChristmasPromo])

  const loadSlots = useCallback(async (date: Date, silent = false) => {
    if (!silent) setLoadingSlots(true)
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, "0")
    const d = String(date.getDate()).padStart(2, "0")
    const dateStr = `${y}-${m}-${d}`
    try {
      const availability = await getTimeSlotAvailability(dateStr)
      setAllSlots(availability.allSlots)
      setBookedSlots(availability.bookedSlots)
      setSlotLoadError(false)
      setSelectedTime((current) => availability.bookedSlots.includes(current) ? "" : current)

      if (!silent) {
        if (availability.allSlots.some((time) => Number(time.split(":")[0]) < 12)) setSelectedPeriod("Manhã")
        else if (availability.allSlots.some((time) => { const hour = Number(time.split(":")[0]); return hour >= 12 && hour < 18 })) setSelectedPeriod("Tarde")
        else if (availability.allSlots.some((time) => Number(time.split(":")[0]) >= 18)) setSelectedPeriod("Noite")
      }
    } catch {
      setAllSlots([])
      setBookedSlots([])
      setSlotLoadError(true)
      setSelectedTime("")
      if (!silent) toast.error("Não foi possível atualizar os horários. Tente novamente.")
    } finally {
      if (!silent) setLoadingSlots(false)
    }
  }, [])

  useEffect(() => {
    if (!selectedDate) return
    loadSlots(selectedDate)
    const refreshSlots = () => loadSlots(selectedDate, true)
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshSlots()
    }
    const interval = window.setInterval(refreshSlots, 15000)
    window.addEventListener("focus", refreshSlots)
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener("focus", refreshSlots)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [selectedDate, loadSlots])

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear()
    const month = viewMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7
    const cells: (Date | null)[] = []
    for (let i = 0; i < startOffset; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(year, month, d))
    }
    while (cells.length % 7 !== 0) cells.push(null)
    return cells
  }, [viewMonth])

  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0)
  const totalDuration = selectedServices.reduce((sum, s) => sum + s.duration, 0)

  const toggleService = (service: Service) => {
    if (isChristmasPromo && !isChristmasCutService(service.name)) {
      toast.error("O prêmio pode ser usado em um serviço de corte.")
      return
    }
    setSelectedServices((prev) =>
      prev.find((s) => s.id === service.id)
        ? prev.filter((s) => s.id !== service.id)
        : isChristmasPromo ? [service] : [...prev, service]
    )
  }

  const canAdvance = () => {
    if (step === 0) return isChristmasPromo
      ? selectedServices.length === 1 && isChristmasCutService(selectedServices[0].name)
      : selectedServices.length > 0
    if (step === 1) return selectedDate !== null && selectedTime !== ""
    return true
  }

  const formatWhatsApp = (value: string) => {
    const digits = value.replace(/\D/g, "")
    if (digits.length <= 2) return digits
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`
  }

  const handleConfirm = async () => {
    if (!user || !selectedDate) return

    if (!user.whatsapp || user.whatsapp.trim().length < 10) {
      setModalPhoneInput(user.whatsapp || "")
      setMissingPhoneModalOpen(true)
      return
    }

    await executeBooking(user.whatsapp)
  }

  const executeBooking = async (phone: string) => {
    if (!user || !selectedDate || savingAppointment) return
    const y = selectedDate.getFullYear()
    const m = String(selectedDate.getMonth() + 1).padStart(2, "0")
    const d = String(selectedDate.getDate()).padStart(2, "0")

    const appointment = {
      id: generateId(),
      clientName: user.name,
      clientEmail: user.email,
      clientWhatsapp: phone,
      barber: "Caique Rodrigues",
      services: selectedServices,
      date: `${y}-${m}-${d}`,
      time: selectedTime,
      totalPrice: isChristmasPromo ? 0 : totalPrice,
      paymentMethod: isChristmasPromo ? "promo_natal_2026" as const : paymentMethod,
      ...(isChristmasPromo ? { promotion: CHRISTMAS_CAMPAIGN_KEY } : {}),
      status: "pending" as const,
      createdAt: new Date().toISOString(),
    }

    try {
      setSavingAppointment(true)
      await saveAppointment(appointment)
      setConfirmed(true)
      toast.success("Reserva realizada com sucesso!")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro desconhecido"
      if (/reservado|ocupado|prêmio|promoção|corte grátis/i.test(message)) {
        toast.error("Esse horário acabou de ser reservado. Escolha outro horário.")
        setSelectedTime("")
        setStep(1)
        await loadSlots(selectedDate)
      } else {
        toast.error(`Não foi possível realizar a reserva: ${message}`)
      }
    } finally {
      setSavingAppointment(false)
    }
  }

  const handleSavePhoneAndBook = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    const digits = modalPhoneInput.replace(/\D/g, "")
    if (digits.length < 10) {
      toast.error("Informe um número de WhatsApp válido com DDD")
      return
    }
    setSavingPhone(true)
    try {
      const updated = await updateUserProfile(user.id, { whatsapp: modalPhoneInput.trim() })
      setUser((prev) => (prev ? { ...prev, whatsapp: updated.whatsapp } : prev))
      toast.success("WhatsApp salvo!")
      setMissingPhoneModalOpen(false)
      await executeBooking(updated.whatsapp)
    } catch {
      toast.error("Erro ao salvar WhatsApp. Tente novamente.")
    } finally {
      setSavingPhone(false)
    }
  }

  const copyPix = () => {
    if (!settings?.pixKey) return
    navigator.clipboard.writeText(settings.pixKey)
    setCopiedPix(true)
    toast.success("Chave Pix copiada!")
    setTimeout(() => setCopiedPix(false), 2500)
  }

  const periodSlots = allSlots.filter((time) => {
    const h = parseInt(time.split(":")[0])
    if (selectedPeriod === "Manhã") return h < 12
    if (selectedPeriod === "Tarde") return h >= 12 && h < 18
    return h >= 18
  })

  if (!mounted || !user || !settings) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (confirmed) {
    return (
      <div className="min-h-screen bg-[#050505] text-white pb-28 md:pb-12">
        <ClientHeader />
        <main className="max-w-xl mx-auto px-4 py-12 animate-fade-up">
          <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-5 text-center">
            <div className="w-20 h-20 bg-[#FFD500]/15 rounded-full flex items-center justify-center animate-pulse-glow">
              <CheckCircle2 className="h-10 w-10 text-[#FFD500]" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Reserva Realizada!</h2>
              <p className="text-sm text-[#A5A5A5] mt-1">
                Sua solicitação foi registrada e está aguardando confirmação.
              </p>
            </div>
            <div className="w-full bg-[#1B1B1B] border border-[#242424] rounded-2xl p-5 space-y-3 text-left text-sm">
              <div className="flex justify-between">
                <span className="text-[#A5A5A5]">Data</span>
                <span className="font-bold capitalize">
                  {selectedDate?.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "long" })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A5A5A5]">Horário</span>
                <span className="font-bold text-[#FFD500]">{selectedTime}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#A5A5A5]">Serviços</span>
                <span className="font-bold text-right">{selectedServices.map((s) => s.name).join(", ")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A5A5A5]">Pagamento</span>
                <span className="font-bold">{isChristmasPromo ? "Especial de Natal — grátis" : paymentOptions.find((p) => p.value === paymentMethod)?.label}</span>
              </div>
              <div className="pt-3 border-t border-[#242424] flex justify-between items-center">
                <span className="font-bold text-[#A5A5A5]">Total</span>
                <span className="font-black text-xl text-[#FFD500]">
                  R$ {(isChristmasPromo ? 0 : totalPrice).toFixed(2).replace(".", ",")}
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <Button
                onClick={() => router.push("/meus-agendamentos")}
                className="flex-1 h-12 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold btn-yellow-glow"
              >
                Meus Agendamentos
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setConfirmed(false)
                  setStep(0)
                  setSelectedServices([])
                  setSelectedDate(null)
                  setSelectedTime("")
                }}
                className="flex-1 h-12 rounded-xl border-[#242424] bg-[#1B1B1B] text-white hover:bg-[#242424]"
              >
                Novo Agendamento
              </Button>
            </div>
          </div>
        </main>
        <ClientBottomNav />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-44 md:pb-28">
      <ClientHeader />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 flex flex-col gap-6 animate-fade-up">
        {/* Stepper Header */}
        <div className="flex items-center justify-between gap-2 bg-[#111111] border border-[#242424] rounded-2xl p-2">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              disabled={idx > step && !canAdvance()}
              onClick={() => idx < step && setStep(idx)}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                idx === step
                  ? "bg-[#FFD500] text-[#050505]"
                  : idx < step
                  ? "text-[#FFD500] hover:bg-[#1B1B1B]"
                  : "text-[#A5A5A5]/60 cursor-default"
              }`}
            >
              <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px]">
                {idx < step ? "✓" : idx + 1}
              </span>
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {/* STEP 0: SERVICES (Reference Screen 2) */}
        {step === 0 && (
          <section className="flex flex-col gap-5 animate-fade-in">
            {/* Barbershop Hero Showcase Card (Reference Screen 2) */}
            <div className="bg-[#111111] border border-[#242424] rounded-3xl overflow-hidden">
              <div className="relative h-44 sm:h-52 w-full">
                <Image
                  src="https://images.unsplash.com/photo-1593702275687-f8b402bf1fb5?q=80&w=1600&auto=format&fit=crop"
                  alt={settings.name}
                  fill
                  priority
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/30 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-[#FFD500] text-xs font-bold mb-1">
                      <BadgeCheck className="h-4 w-4" /> Profissional: Caique Rodrigues
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-white">{settings.name}</h2>
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-[#FFD500] text-[#050505] font-black text-xs flex items-center gap-1 shrink-0">
                    <Star className="h-3.5 w-3.5 fill-[#050505]" /> 5.0
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-2 border-t border-[#242424] text-xs text-[#A5A5A5]">
                <span className="flex items-center gap-1.5 truncate">
                  <MapPin className="h-3.5 w-3.5 text-[#FFD500] shrink-0" />
                  {settings.address}
                </span>
                <Link
                  href="/vip"
                  className="px-3 py-1 rounded-lg bg-[#1B1B1B] border border-[#FFD500]/40 text-[#FFD500] font-bold shrink-0 hover:bg-[#FFD500] hover:text-[#050505] transition-colors flex items-center gap-1"
                >
                  <Crown className="h-3 w-3" /> Planos VIP
                </Link>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-extrabold">Selecione os Serviços</h3>
              <p className="text-xs text-[#A5A5A5]">Toque para selecionar um ou mais serviços</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {services.map((service) => {
                const isSelected = Boolean(selectedServices.find((s) => s.id === service.id))
                return (
                  <button
                    key={service.id}
                    onClick={() => toggleService(service)}
                    className={`group flex items-center gap-3.5 p-3 rounded-2xl border-2 transition-all duration-200 text-left active:scale-[0.98] ${
                      isSelected
                        ? "border-[#FFD500] bg-[#FFD500]/10 shadow-[0_0_20px_rgba(255,213,0,0.12)]"
                        : "border-[#242424] bg-[#111111] hover:border-[#FFD500]/40"
                    }`}
                  >
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#1B1B1B]">
                      <Image
                        src={getServiceImage(service.name)}
                        alt={service.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-sm sm:text-base text-white truncate">{service.name}</h4>
                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                            isSelected
                              ? "bg-[#FFD500] border-[#FFD500] text-[#050505]"
                              : "border-[#A5A5A5]/40"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                      </div>
                      <p className="text-xs text-[#A5A5A5] line-clamp-1 mt-0.5">{service.description}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-base font-black text-[#FFD500]">
                          R$ {service.price.toFixed(2).replace(".", ",")}
                        </span>
                        <span className="text-[11px] text-[#A5A5A5] flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {service.duration} min
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {/* STEP 1: CALENDAR & TIME SLOTS (Reference Screen 3) */}
        {step === 1 && (
          <section className="flex flex-col gap-6 animate-fade-in">
            {/* Calendar Card */}
            <div className="bg-[#111111] border border-[#242424] rounded-3xl p-4 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-extrabold capitalize">
                  {viewMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    disabled={isChristmasPromo}
                    onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                    className="w-9 h-9 rounded-xl bg-[#1B1B1B] border border-[#242424] flex items-center justify-center hover:border-[#FFD500] transition-colors disabled:opacity-30"
                    aria-label="Mês anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    disabled={isChristmasPromo}
                    onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                    className="w-9 h-9 rounded-xl bg-[#1B1B1B] border border-[#242424] flex items-center justify-center hover:border-[#FFD500] transition-colors disabled:opacity-30"
                    aria-label="Próximo mês"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1.5 mb-2">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="text-center text-[10px] font-bold text-[#A5A5A5] py-1">
                    {day}
                  </div>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-1.5">
                {calendarDays.map((date, idx) => {
                  if (!date) {
                    return <div key={`empty-${idx}`} className="aspect-square rounded-xl bg-[#0B0B0B]/50" />
                  }

                  const isOpen = isDateOpenForBusiness(date, settings, blockedDates) && (!isChristmasPromo || (date.getFullYear() === 2026 && date.getMonth() === 11))
                  const isSelected =
                    selectedDate &&
                    selectedDate.getFullYear() === date.getFullYear() &&
                    selectedDate.getMonth() === date.getMonth() &&
                    selectedDate.getDate() === date.getDate()

                  return (
                    <button
                      key={date.toISOString()}
                      disabled={!isOpen}
                      onClick={() => {
                        setSelectedDate(date)
                        setSelectedTime("")
                      }}
                      className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs sm:text-sm font-bold transition-all relative ${
                        isSelected
                          ? "bg-[#FFD500] text-[#050505] font-black scale-105 shadow-[0_0_20px_rgba(255,213,0,0.35)]"
                          : isOpen
                          ? "bg-[#1B1B1B] text-white border border-[#242424] hover:border-[#FFD500] active:scale-95"
                          : "bg-blocked-stripes text-[#A5A5A5]/35 border border-[#1B1B1B] cursor-not-allowed"
                      }`}
                    >
                      <span>{date.getDate()}</span>
                      {isOpen && !isSelected && (
                        <span className="w-1 h-1 rounded-full bg-[#FFD500] mt-0.5" />
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center gap-4 mt-4 pt-3 border-t border-[#242424] text-[11px] text-[#A5A5A5]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFD500]" /> Selecionado
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#1B1B1B] border border-[#242424]" /> Disponível
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blocked-stripes border border-[#242424]" /> Fechado
                </span>
              </div>
            </div>

            {/* Available Slots */}
            {selectedDate && (
              <div className="bg-[#111111] border border-[#242424] rounded-3xl p-4 sm:p-6 space-y-4 animate-fade-up">
                <div>
                  <h3 className="text-base font-extrabold">Horários Disponíveis</h3>
                  <p className="text-xs text-[#A5A5A5] capitalize">
                    {selectedDate.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
                  </p>
                </div>

                {/* Period Filter Tabs (Morning / Afternoon / Night) */}
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "Manhã", icon: Sunrise },
                      { key: "Tarde", icon: Sun },
                      { key: "Noite", icon: Moon },
                    ] as const
                  ).map(({ key, icon: Icon }) => {
                    const active = selectedPeriod === key
                    return (
                      <button
                        key={key}
                        onClick={() => setSelectedPeriod(key)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          active
                            ? "border-[#FFD500] bg-[#FFD500]/15 text-[#FFD500]"
                            : "border-[#242424] bg-[#1B1B1B] text-[#A5A5A5] hover:text-white"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {key}
                      </button>
                    )
                  })}
                </div>

                {loadingSlots ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="h-11 rounded-xl bg-[#1B1B1B] animate-pulse" />
                    ))}
                  </div>
                ) : slotLoadError ? (
                  <p className="text-center text-xs text-red-300 py-6 border border-dashed border-red-500/40 rounded-2xl">
                    Não foi possível confirmar os horários. Atualize a página e tente novamente.
                  </p>
                ) : periodSlots.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {periodSlots.map((time) => {
                      const active = selectedTime === time
                      const booked = bookedSlots.includes(time)
                      return (
                        <button
                          key={time}
                          type="button"
                          disabled={booked}
                          aria-label={booked ? `${time}, horário já reservado` : `${time}, disponível`}
                          title={booked ? "Horário já reservado" : "Selecionar horário"}
                          onClick={() => !booked && setSelectedTime(time)}
                          className={`py-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                            booked
                              ? "bg-red-500/10 border border-red-500/40 text-red-400 cursor-not-allowed"
                              : active
                              ? "bg-[#FFD500] text-[#050505] font-black shadow-[0_0_16px_rgba(255,213,0,0.3)]"
                              : "bg-[#1B1B1B] border border-[#242424] text-white hover:border-[#FFD500]/60 active:scale-95"
                          }`}
                        >
                          <span className="inline-flex items-center justify-center gap-1.5">
                            {time}
                            {booked && <X className="h-3.5 w-3.5" aria-hidden="true" />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-center text-xs text-[#A5A5A5] py-6 border border-dashed border-[#242424] rounded-2xl">
                    Nenhum horário disponível neste período. Tente outro turno.
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {/* STEP 2: PAYMENT */}
        {step === 2 && (
          <section className="flex flex-col gap-5 animate-fade-in">
            {isChristmasPromo && <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100"><strong>Seu prêmio de Natal</strong><p className="mt-1 text-xs text-red-100/80">Este agendamento é um corte grátis conquistado com 10 cortes concluídos. Escolha a data e o horário em dezembro.</p></div>}
            <div className="bg-[#111111] border border-[#242424] rounded-3xl p-5 space-y-3 text-sm">
              <h3 className="font-extrabold text-base">Resumo do Agendamento</h3>
              <div className="flex justify-between text-[#A5A5A5]">
                <span>Serviços ({selectedServices.length})</span>
                <span className="text-white font-semibold text-right">{selectedServices.map((s) => s.name).join(" + ")}</span>
              </div>
              <div className="flex justify-between text-[#A5A5A5]">
                <span>Data e Hora</span>
                <span className="text-white font-semibold capitalize">
                  {selectedDate?.toLocaleDateString("pt-BR")} às {selectedTime}
                </span>
              </div>
              <div className="flex justify-between text-[#A5A5A5]">
                <span>Duração estimada</span>
                <span className="text-white font-semibold">{totalDuration} min</span>
              </div>
              <div className="pt-3 border-t border-[#242424] flex justify-between items-center">
                <span className="font-bold text-[#A5A5A5]">{isChristmasPromo ? "Valor do prêmio" : "Total"}</span>
                <span className="text-2xl font-black text-[#FFD500]">
                  R$ {(isChristmasPromo ? 0 : totalPrice).toFixed(2).replace(".", ",")}
                </span>
              </div>
            </div>

            {!isChristmasPromo && <>
            <div>
              <h3 className="text-base font-extrabold mb-3">Forma de Pagamento</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {paymentOptions.map((opt) => {
                  const active = paymentMethod === opt.value
                  return (
                    <button
                      key={opt.value}
                      onClick={() => setPaymentMethod(opt.value)}
                      className={`flex flex-col items-center gap-2.5 p-5 rounded-2xl border-2 transition-all active:scale-95 ${
                        active
                          ? "border-[#FFD500] bg-[#FFD500]/10 text-[#FFD500]"
                          : "border-[#242424] bg-[#111111] text-[#A5A5A5] hover:border-[#FFD500]/40"
                      }`}
                    >
                      <opt.icon className="h-6 w-6" />
                      <span className="font-bold text-xs">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {paymentMethod === "pix" && settings.pixKey && (
              <div className="bg-[#111111] border border-[#FFD500]/40 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="min-w-0 text-center sm:text-left">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD500]">Chave Pix da Barbearia</p>
                  <p className="font-mono text-sm font-bold text-white break-all mt-1">{settings.pixKey}</p>
                </div>
                <Button
                  type="button"
                  onClick={copyPix}
                  variant="outline"
                  className="border-[#FFD500]/50 bg-[#1B1B1B] text-[#FFD500] hover:bg-[#FFD500] hover:text-[#050505] font-bold rounded-xl shrink-0"
                >
                  {copiedPix ? <Check className="h-4 w-4 mr-1.5" /> : <Copy className="h-4 w-4 mr-1.5" />}
                  {copiedPix ? "Copiada!" : "Copiar Pix"}
                </Button>
              </div>
            )}
            </>}
          </section>
        )}
      </main>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-[76px] md:bottom-0 left-0 right-0 bg-[#050505]/95 backdrop-blur-xl border-t border-[#242424] py-3 px-4 z-40">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
              <div>
            <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">{isChristmasPromo ? "Corte grátis" : "Total"}</span>
            <span className="text-lg sm:text-xl font-black text-[#FFD500]">
              R$ {(isChristmasPromo ? 0 : totalPrice).toFixed(2).replace(".", ",")}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1 max-w-sm justify-end">
            {step > 0 && (
              <Button
                variant="outline"
                onClick={() => setStep(step - 1)}
                className="h-11 px-4 rounded-xl border-[#242424] bg-[#111111] text-white hover:bg-[#1B1B1B]"
              >
                Voltar
              </Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button
                disabled={!canAdvance()}
                onClick={() => setStep(step + 1)}
                className="flex-1 h-11 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold uppercase tracking-wider text-xs btn-yellow-glow disabled:opacity-40"
              >
                Continuar
              </Button>
            ) : (
              <Button
                onClick={handleConfirm}
                disabled={savingAppointment}
                className="flex-1 h-11 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold uppercase tracking-wider text-xs btn-yellow-glow disabled:opacity-50"
              >
                {savingAppointment ? "Agendando..." : isChristmasPromo ? "Agendar corte grátis" : "Confirmar Reserva"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Modal para preenchimento obrigatório de WhatsApp se ainda não tiver */}
      <Dialog open={missingPhoneModalOpen} onOpenChange={setMissingPhoneModalOpen}>
        <DialogContent className="bg-[#111111] border-[#242424] text-white max-w-md">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-[#FFD500]/15 text-[#FFD500] flex items-center justify-center mb-2 mx-auto sm:mx-0">
              <Phone className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-extrabold text-white">
              Informe seu WhatsApp
            </DialogTitle>
            <DialogDescription className="text-xs text-[#A5A5A5] leading-relaxed">
              Para confirmar sua reserva, a barbearia precisa do seu WhatsApp. Assim podemos enviar o lembrete e avisar sobre qualquer imprevisto.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSavePhoneAndBook} className="flex flex-col gap-4 mt-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="modal-phone" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                Número de WhatsApp
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                <Input
                  id="modal-phone"
                  type="tel"
                  autoFocus
                  placeholder="(24) 99999-9999"
                  value={modalPhoneInput}
                  onChange={(e) => setModalPhoneInput(formatWhatsApp(e.target.value))}
                  maxLength={15}
                  className="pl-10 h-12 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMissingPhoneModalOpen(false)}
                className="flex-1 h-11 rounded-xl border-[#242424] bg-[#1B1B1B] text-white hover:bg-[#242424]"
              >
                Voltar
              </Button>
              <Button
                type="submit"
                disabled={savingPhone}
                className="flex-1 h-11 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold uppercase tracking-wider text-xs btn-yellow-glow"
              >
                {savingPhone ? "Salvando..." : "Salvar e Reservar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ClientBottomNav />
    </div>
  )
}

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050505] flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <BookingContent />
    </Suspense>
  )
}
