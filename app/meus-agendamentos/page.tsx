"use client"

export const dynamic = "force-dynamic"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  Calendar,
  Clock,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
  XCircle,
  PlusCircle,
  Crown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { ClientHeader } from "@/components/client/client-header"
import { ClientBottomNav } from "@/components/client/client-bottom-nav"
import { getCurrentUser, syncCurrentUser, getAppointments, updateAppointment, getBusinessSettings, getVipPlans } from "@/lib/store"
import type { Appointment, BusinessSettings, VipPlan } from "@/lib/types"

const statusConfig = {
  pending: { label: "Pendente", color: "text-[#FFD500]", bg: "bg-[#FFD500]/15", icon: AlertCircle },
  confirmed: { label: "Confirmado", color: "text-green-400", bg: "bg-green-500/15", icon: CheckCircle2 },
  cancelled: { label: "Cancelado", color: "text-red-400", bg: "bg-red-500/15", icon: XCircle },
  completed: { label: "Concluído", color: "text-[#A5A5A5]", bg: "bg-[#1B1B1B]", icon: CheckCircle2 },
}

export default function MyAppointmentsPage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [vipPlans, setVipPlans] = useState<VipPlan[]>([])
  const [user, setUser] = useState<ReturnType<typeof getCurrentUser>>(null)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    const load = async () => {
      const currentUser = await syncCurrentUser()
      if (!currentUser) {
        router.push("/login")
        return
      }
      setUser(currentUser)
      const [data, bizSettings, vips] = await Promise.all([
        getAppointments(),
        getBusinessSettings(),
        getVipPlans(),
      ])
      setSettings(bizSettings)
      const all = data.filter((a) => a.clientEmail === currentUser.email)
      setAppointments(all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()))
      setVipPlans(
        vips
          .filter((v) => v.clientEmail === currentUser.email)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      )
      setMounted(true)
    }
    load()
  }, [router])

  useEffect(() => {
    if (!user) return
    let active = true
    const refreshAppointments = async () => {
      try {
        const data = await getAppointments()
        if (!active) return
        setAppointments(
          data
            .filter((appointment) => appointment.clientEmail === user.email)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
        )
      } catch {
        // Keep the last loaded appointments if the network is temporarily unavailable.
      }
    }
    const interval = window.setInterval(refreshAppointments, 10000)
    window.addEventListener("focus", refreshAppointments)
    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener("focus", refreshAppointments)
    }
  }, [user])

  const handleCancel = async (id: string) => {
    await updateAppointment(id, { status: "cancelled" })
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a))
    )
    toast.success("Reserva cancelada com sucesso")
  }

  if (!mounted || !user) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-28 md:pb-12">
      <ClientHeader />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Meus Agendamentos</h2>
            <p className="text-sm text-[#A5A5A5]">
              Gerencie suas reservas e planos mensais.
            </p>
          </div>
          <div className="flex gap-2.5">
            <Button asChild className="bg-[#FFD500] text-[#050505] font-extrabold rounded-xl btn-yellow-glow">
              <Link href="/agendar">
                <PlusCircle className="mr-2 h-4 w-4" />
                Agendar
              </Link>
            </Button>
            <Button asChild variant="outline" className="border-[#242424] bg-[#111111] text-white hover:bg-[#1B1B1B] rounded-xl">
              <Link href="/vip">
                <Crown className="mr-2 h-4 w-4 text-[#FFD500]" />
                Plano {settings?.vipPlanName || "VIP"}
              </Link>
            </Button>
          </div>
        </div>

        {/* Planos VIP do cliente */}
        {vipPlans.length > 0 && (
          <div className="mb-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5] mb-3">
              Meus Planos Mensais
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {vipPlans.map((plan) => (
                <div key={plan.id} className="bg-[#111111] border border-[#FFD500]/40 rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-[#FFD500] uppercase flex items-center gap-1">
                      <Crown className="h-3.5 w-3.5" />
                      {plan.planType === "completo" ? "Plano Completo" : "Plano Simples"}
                    </span>
                    <p className="font-bold text-base mt-0.5">
                      {plan.month} {plan.year} • {plan.fixedTime}
                    </p>
                    <p className="text-xs text-[#A5A5A5]">
                      Sábados fixos • R$ {plan.price.toFixed(2).replace(".", ",")}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                    plan.status === "active"
                      ? "bg-green-500/15 text-green-400"
                      : plan.status === "pending"
                      ? "bg-[#FFD500]/15 text-[#FFD500]"
                      : "bg-[#1B1B1B] text-[#A5A5A5]"
                  }`}>
                    {plan.status === "active" ? "Ativo" : plan.status === "pending" ? "Pendente" : plan.status === "cancelled" ? "Cancelado" : "Expirado"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {appointments.length === 0 ? (
          <div className="bg-[#111111] border border-[#242424] rounded-3xl p-12 text-center flex flex-col items-center gap-3">
            <Calendar className="h-10 w-10 text-[#A5A5A5]" />
            <h3 className="text-lg font-bold">Nenhum agendamento encontrado</h3>
            <p className="text-sm text-[#A5A5A5]">Você ainda não realizou nenhum agendamento avulso.</p>
            <Button asChild className="bg-[#FFD500] text-[#050505] font-extrabold mt-2 rounded-xl btn-yellow-glow">
              <Link href="/agendar">Agendar Agora</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {appointments.map((apt) => {
              const status = statusConfig[apt.status]
              const StatusIcon = status.icon
              const isCancellable = apt.status === "pending"
              return (
                <div
                  key={apt.id}
                  className={`bg-[#111111] border border-[#242424] rounded-3xl p-5 transition-all ${
                    apt.status === "cancelled" || apt.status === "completed" ? "opacity-60" : "hover:border-[#FFD500]/40"
                  }`}
                >
                  <div className="flex justify-between items-start mb-4 gap-3">
                    <div>
                      <span className="text-xs font-bold text-[#FFD500] uppercase tracking-wider block">
                        {apt.services.map((s) => s.name).join(" • ")}
                      </span>
                      <h3 className="text-lg font-extrabold mt-0.5 capitalize">
                        {new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR", {
                          day: "numeric",
                          month: "long",
                        })}
                      </h3>
                    </div>
                    <span className="text-xl font-black text-[#FFD500] shrink-0">
                      R$ {apt.totalPrice.toFixed(2).replace(".", ",")}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
                    <div className="flex items-center gap-2.5 bg-[#1B1B1B] p-2.5 rounded-xl">
                      <Calendar className="h-4 w-4 text-[#FFD500] shrink-0" />
                      <div>
                        <p className="text-[10px] text-[#A5A5A5] uppercase font-bold">Data</p>
                        <p className="font-bold capitalize">
                          {new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR", {
                            weekday: "short",
                            day: "2-digit",
                            month: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 bg-[#1B1B1B] p-2.5 rounded-xl">
                      <Clock className="h-4 w-4 text-[#FFD500] shrink-0" />
                      <div>
                        <p className="text-[10px] text-[#A5A5A5] uppercase font-bold">Horário</p>
                        <p className="font-bold">{apt.time}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 bg-[#1B1B1B] p-2.5 rounded-xl">
                      <UserIcon className="h-4 w-4 text-[#FFD500] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-[#A5A5A5] uppercase font-bold">Profissional</p>
                        <p className="font-bold truncate">{apt.barber}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 bg-[#1B1B1B] p-2.5 rounded-xl">
                      <StatusIcon className={`h-4 w-4 ${status.color} shrink-0`} />
                      <div>
                        <p className="text-[10px] text-[#A5A5A5] uppercase font-bold">Status</p>
                        <p className={`font-bold ${status.color}`}>{status.label}</p>
                      </div>
                    </div>
                  </div>

                  {isCancellable && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full text-red-400 border-red-500/25 bg-red-500/5 hover:bg-red-500/15 rounded-xl text-xs font-bold"
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Cancelar Reserva
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-[#111111] border-[#242424] text-white">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Cancelar Reserva?</AlertDialogTitle>
                          <AlertDialogDescription className="text-[#A5A5A5]">
                            Tem certeza que deseja cancelar esta reserva? Esta ação não pode ser desfeita.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="bg-[#1B1B1B] border-[#242424] text-white">Não, manter</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleCancel(apt.id)}
                            className="bg-red-600 hover:bg-red-700 text-white"
                          >
                            Sim, cancelar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>
      <ClientBottomNav />
    </div>
  )
}
