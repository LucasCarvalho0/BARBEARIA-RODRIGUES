"use client"

export const dynamic = "force-dynamic"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import {
  Calendar,
  Users,
  Wallet,
  Crown,
  Clock,
  CheckCircle2,
  Search,
  Bell,
  MessageCircle,
  Pencil,
  X,
  TrendingUp,
} from "lucide-react"
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import {
  getAppointments,
  getUsers,
  getVipPlans,
  updateAppointment,
  getBusinessSettings,
} from "@/lib/store"
import type { Appointment, BusinessSettings, VipPlan } from "@/lib/types"

export default function AdminDashboard() {
  const router = useRouter()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [vipPlans, setVipPlans] = useState<VipPlan[]>([])
  const [totalClients, setTotalClients] = useState(0)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [search, setSearch] = useState("")
  const [cancelDialog, setCancelDialog] = useState<{ open: boolean; id: string }>({ open: false, id: "" })
  const [cancelReason, setCancelReason] = useState("")
  const [editDialog, setEditDialog] = useState<{ open: boolean; id: string; time: string; obs: string }>({
    open: false, id: "", time: "", obs: "",
  })
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; apt: Appointment | null }>({
    open: false, apt: null,
  })
  const [today, setToday] = useState("")

  useEffect(() => {
    const loadData = async () => {
      const [apts, users, vips, bizSettings] = await Promise.all([
        getAppointments(),
        getUsers(),
        getVipPlans(),
        getBusinessSettings(),
      ])

      setSettings(bizSettings)
      setVipPlans(vips)
      setAppointments(
        apts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      )
      setTotalClients(users.length)
    }
    loadData()
    setToday(new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long" }))
  }, [])

  const pendingPayments =
    appointments.filter((a) => a.status === "pending").length +
    vipPlans.filter((p) => p.status === "pending").length

  const confirmedPayments =
    appointments.filter((a) => a.status === "confirmed" || a.status === "completed").length +
    vipPlans.filter((p) => p.status === "active").length

  const activeVipCount = vipPlans.filter((p) => p.status === "active").length

  const revenue =
    appointments.filter((a) => a.status !== "cancelled").reduce((sum, a) => sum + (a.totalPrice || 0), 0) +
    vipPlans.filter((p) => p.status === "active").reduce((sum, p) => sum + (p.price || 0), 0)

  const chartData = useMemo(() => {
    const map: Record<string, { name: string; faturamento: number; agendamentos: number }> = {}
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      map[key] = {
        name: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
        faturamento: 0,
        agendamentos: 0,
      }
    }
    appointments.forEach((a) => {
      if (a.status === "cancelled" || !a.date) return
      const key = a.date.slice(0, 7)
      if (map[key]) {
        map[key].faturamento += a.totalPrice || 0
        map[key].agendamentos += 1
      }
    })
    return Object.values(map)
  }, [appointments])

  const handleActualConfirm = async () => {
    const apt = confirmDialog.apt
    if (!apt) return
    try {
      await updateAppointment(apt.id, { status: "confirmed" })
      setAppointments((prev) =>
        prev.map((a) => (a.id === apt.id ? { ...a, status: "confirmed" } : a))
      )
      const phone = (apt.clientWhatsapp || "").replace(/\D/g, "")
      const msg = encodeURIComponent(
        `Sua reserva na Barbearia Rodrigues foi confirmada.\nData: ${new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR")}\nHorário: ${apt.time}\nChegue com 10 minutos de antecedência.`
      )
      if (phone) window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank")
      setConfirmDialog({ open: false, apt: null })
      toast.success("Agendamento confirmado!")
    } catch {
      toast.error("Erro ao confirmar agendamento.")
    }
  }

  const handleCancel = async () => {
    await updateAppointment(cancelDialog.id, { status: "cancelled" })
    const apt = appointments.find((a) => a.id === cancelDialog.id)
    setAppointments((prev) =>
      prev.map((a) => (a.id === cancelDialog.id ? { ...a, status: "cancelled" } : a))
    )
    if (apt) {
      const phone = (apt.clientWhatsapp || "").replace(/\D/g, "")
      const msg = encodeURIComponent(
        `Sua reserva na Barbearia Rodrigues foi cancelada.\nMotivo: ${cancelReason || "Não informado"}\nEntre em contato para reagendar.`
      )
      if (phone) window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank")
    }
    setCancelDialog({ open: false, id: "" })
    setCancelReason("")
    toast.success("Agendamento cancelado")
  }

  const handleEdit = async () => {
    await updateAppointment(editDialog.id, { time: editDialog.time })
    const apt = appointments.find((a) => a.id === editDialog.id)
    setAppointments((prev) =>
      prev.map((a) => (a.id === editDialog.id ? { ...a, time: editDialog.time } : a))
    )
    if (apt) {
      const phone = (apt.clientWhatsapp || "").replace(/\D/g, "")
      const msg = encodeURIComponent(
        `Sua reserva na Barbearia Rodrigues foi alterada.\nNovo horário: ${editDialog.time}\n${editDialog.obs ? `Observação: ${editDialog.obs}` : ""}`
      )
      if (phone) window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank")
    }
    setEditDialog({ open: false, id: "", time: "", obs: "" })
    toast.success("Agendamento alterado")
  }

  const filteredAppointments = appointments.filter(
    (a) =>
      (a.clientName?.toLowerCase() || "").includes(search.toLowerCase()) ||
      (a.clientWhatsapp || "").includes(search)
  )

  const stats = [
    {
      label: "Faturamento Total",
      value: `R$ ${revenue.toFixed(2).replace(".", ",")}`,
      icon: Wallet,
      highlight: true,
      onClick: () => router.push("/admin/financeiro"),
    },
    {
      label: "Total Agendamentos",
      value: appointments.length,
      icon: Calendar,
      highlight: false,
      onClick: () => router.push("/admin/agendamentos"),
    },
    {
      label: "Clientes Cadastrados",
      value: totalClients,
      icon: Users,
      highlight: false,
      onClick: () => router.push("/admin/clientes"),
    },
    {
      label: "Pagamentos Pendentes",
      value: pendingPayments,
      icon: Clock,
      highlight: false,
      badge: pendingPayments > 0 ? "Ação necessária" : "",
      onClick: () => router.push("/admin/vip"),
    },
    {
      label: "Confirmados",
      value: confirmedPayments,
      icon: CheckCircle2,
      highlight: false,
      onClick: () => router.push("/admin/agendamentos"),
    },
    {
      label: `Planos ${settings?.vipPlanName || "VIP"} Ativos`,
      value: activeVipCount,
      icon: Crown,
      highlight: false,
      onClick: () => router.push("/admin/vip"),
    },
  ]

  return (
    <div suppressHydrationWarning>
      <header className="px-4 md:px-8 py-4 border-b border-[#242424] flex flex-col md:flex-row md:items-center justify-between gap-3 sticky top-0 bg-[#050505]/90 backdrop-blur-xl z-20">
        <div>
          <h2 className="text-lg md:text-xl font-extrabold">Bem-vindo, Caique</h2>
          <p className="text-xs md:text-sm text-[#A5A5A5]">
            Visão geral da barbearia • {today}
          </p>
        </div>
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
            <Input
              className="bg-[#111111] border-[#242424] rounded-xl pl-10 pr-4 text-sm text-white focus:border-[#FFD500]"
              placeholder="Buscar cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => router.push("/admin/vip")}
            className="relative p-2.5 rounded-xl bg-[#111111] border border-[#242424] text-[#A5A5A5] hover:text-[#FFD500] transition-colors"
            title="Pendências"
          >
            <Bell className="h-5 w-5" />
            {pendingPayments > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#FFD500] rounded-full" />
            )}
          </button>
        </div>
      </header>

      <div className="p-4 md:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full animate-fade-up">
        {/* 6 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
          {stats.map((stat) => (
            <button
              key={stat.label}
              onClick={stat.onClick}
              className={`p-4 md:p-5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 active:scale-[0.98] ${
                stat.highlight
                  ? "bg-[#FFD500] border-[#FFD500] text-[#050505] shadow-[0_0_24px_rgba(255,213,0,0.2)]"
                  : "bg-[#111111] border-[#242424] hover:border-[#FFD500]/50 text-white"
              }`}
            >
              <div className="flex justify-between items-start w-full">
                <div
                  className={`p-2 rounded-xl ${
                    stat.highlight
                      ? "bg-[#050505]/15 text-[#050505]"
                      : "bg-[#1B1B1B] text-[#FFD500]"
                  }`}
                >
                  <stat.icon className="h-5 w-5" />
                </div>
                {stat.badge && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400">
                    {stat.badge}
                  </span>
                )}
              </div>
              <div>
                <p className={`text-xs font-semibold ${stat.highlight ? "text-[#050505]/75" : "text-[#A5A5A5]"}`}>
                  {stat.label}
                </p>
                <h3 className="text-xl md:text-2xl font-black mt-0.5 tracking-tight">
                  {stat.value}
                </h3>
              </div>
            </button>
          ))}
        </div>

        {/* Performance Chart */}
        <div className="bg-[#111111] border border-[#242424] rounded-3xl p-5 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base md:text-lg font-extrabold flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-[#FFD500]" />
                Desempenho Mensal
              </h3>
              <p className="text-xs text-[#A5A5A5]">Faturamento de agendamentos nos últimos 6 meses</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#242424" vertical={false} />
                <XAxis dataKey="name" stroke="#A5A5A5" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#A5A5A5" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1B1B1B",
                    border: "1px solid #242424",
                    borderRadius: "12px",
                    color: "#FFFFFF",
                  }}
                />
                <Bar dataKey="faturamento" name="Faturamento (R$)" fill="#FFD500" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Appointments */}
        <div className="bg-[#111111] border border-[#242424] rounded-3xl overflow-hidden">
          <div className="p-4 md:p-5 border-b border-[#242424] flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base md:text-lg font-extrabold">Próximos Agendamentos</h3>
              <p className="text-xs text-[#A5A5A5]">Agenda em tempo real</p>
            </div>
            <Button
              onClick={() => router.push("/admin/agendamentos")}
              variant="outline"
              className="border-[#242424] bg-[#1B1B1B] text-[#FFD500] hover:bg-[#FFD500] hover:text-[#050505] rounded-xl text-xs font-bold shrink-0"
            >
              Ver Todos
            </Button>
          </div>

          {/* Mobile Cards */}
          <div className="flex flex-col divide-y divide-[#242424] md:hidden">
            {filteredAppointments.slice(0, 8).map((apt) => (
              <div key={apt.id} className="p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => router.push("/admin/agendamentos")}
                      className="font-bold text-sm text-white hover:text-[#FFD500] truncate text-left block"
                      title="Ver agendamentos"
                    >
                      {apt.clientName || "Cliente"}
                    </button>
                    {apt.clientWhatsapp ? (
                      <a
                        href={`https://wa.me/55${apt.clientWhatsapp.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#A5A5A5] hover:text-green-400 font-mono flex items-center gap-1 mt-0.5 whitespace-nowrap"
                      >
                        <MessageCircle className="h-3 w-3 text-green-400 shrink-0" />
                        {apt.clientWhatsapp}
                      </a>
                    ) : (
                      <span className="text-xs text-amber-400">Sem WhatsApp</span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                      apt.status === "confirmed"
                        ? "bg-green-500/15 text-green-400"
                        : apt.status === "pending"
                        ? "bg-[#FFD500]/15 text-[#FFD500]"
                        : apt.status === "cancelled"
                        ? "bg-red-500/15 text-red-400"
                        : "bg-[#1B1B1B] text-[#A5A5A5]"
                    }`}
                  >
                    {apt.status === "confirmed"
                      ? "Confirmado"
                      : apt.status === "pending"
                      ? "Pendente"
                      : apt.status === "cancelled"
                      ? "Cancelado"
                      : "Concluído"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="px-2 py-0.5 bg-[#1B1B1B] text-[#FFD500] font-bold rounded-md border border-[#242424] truncate">
                    {apt.services ? apt.services.map((s) => s.name).join(" & ") : "—"}
                  </span>
                  <span className="text-[#A5A5A5] font-semibold shrink-0">
                    {apt.date ? new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR") : "—"} • {apt.time}
                  </span>
                </div>
                {apt.status !== "cancelled" && (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setConfirmDialog({ open: true, apt })}
                      className="flex-1 py-2 bg-green-500/15 text-green-400 rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Confirmar
                    </button>
                    <button
                      onClick={() => setEditDialog({ open: true, id: apt.id, time: apt.time, obs: "" })}
                      className="flex-1 py-2 bg-[#FFD500]/15 text-[#FFD500] rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Editar
                    </button>
                    <button
                      onClick={() => setCancelDialog({ open: true, id: apt.id })}
                      className="flex-1 py-2 bg-red-500/15 text-red-400 rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <X className="h-3.5 w-3.5" /> Cancelar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#1B1B1B] text-[#A5A5A5] text-[11px] uppercase tracking-wider font-bold">
                  <th className="px-5 py-3.5">Cliente</th>
                  <th className="px-5 py-3.5">Serviço</th>
                  <th className="px-5 py-3.5">Data / Hora</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242424]">
                {filteredAppointments.slice(0, 8).map((apt) => (
                  <tr key={apt.id} className="hover:bg-[#1B1B1B]/50 transition-colors">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => router.push("/admin/agendamentos")}
                        className="font-bold text-sm text-white hover:text-[#FFD500] text-left block"
                        title="Ver agendamentos"
                      >
                        {apt.clientName || "Cliente"}
                      </button>
                      {apt.clientWhatsapp ? (
                        <a
                          href={`https://wa.me/55${apt.clientWhatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[#A5A5A5] hover:text-green-400 font-mono flex items-center gap-1 mt-0.5"
                        >
                          <MessageCircle className="h-3 w-3 text-green-400 shrink-0" />
                          {apt.clientWhatsapp}
                        </a>
                      ) : (
                        <span className="text-xs text-amber-400">Sem WhatsApp</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="px-2.5 py-1 bg-[#1B1B1B] text-[#FFD500] text-[11px] font-bold rounded-lg border border-[#242424]">
                        {apt.services ? apt.services.map((s) => s.name).join(" & ") : "—"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm">
                      <span className="font-bold block">
                        {apt.date ? new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR") : "—"}
                      </span>
                      <span className="text-xs text-[#A5A5A5]">{apt.time}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`text-xs font-bold uppercase ${
                          apt.status === "confirmed"
                            ? "text-green-400"
                            : apt.status === "pending"
                            ? "text-[#FFD500]"
                            : apt.status === "cancelled"
                            ? "text-red-400"
                            : "text-[#A5A5A5]"
                        }`}
                      >
                        {apt.status === "confirmed"
                          ? "Confirmado"
                          : apt.status === "pending"
                          ? "Pendente"
                          : apt.status === "cancelled"
                          ? "Cancelado"
                          : "Concluído"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {apt.status !== "cancelled" && (
                          <>
                            <button
                              onClick={() => setConfirmDialog({ open: true, apt })}
                              className="p-2 bg-green-500/15 text-green-400 hover:bg-green-500 hover:text-white transition-all rounded-lg"
                              title="Confirmar via WhatsApp"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setEditDialog({ open: true, id: apt.id, time: apt.time, obs: "" })}
                              className="p-2 bg-[#FFD500]/15 text-[#FFD500] hover:bg-[#FFD500] hover:text-[#050505] transition-all rounded-lg"
                              title="Editar"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setCancelDialog({ open: true, id: apt.id })}
                              className="p-2 bg-red-500/15 text-red-400 hover:bg-red-500 hover:text-white transition-all rounded-lg"
                              title="Cancelar"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredAppointments.length === 0 && (
            <div className="p-10 text-center text-[#A5A5A5] text-sm">Nenhum agendamento encontrado.</div>
          )}
        </div>
      </div>

      {/* Cancel Dialog */}
      <Dialog open={cancelDialog.open} onOpenChange={(open) => setCancelDialog({ ...cancelDialog, open })}>
        <DialogContent className="bg-[#111111] border-[#242424] text-white">
          <DialogHeader><DialogTitle>Cancelar Agendamento</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-3">
            <label className="text-sm font-medium text-[#A5A5A5]">Motivo do cancelamento (opcional)</label>
            <Textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Informe o motivo..." className="bg-[#1B1B1B] border-[#242424]" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialog({ open: false, id: "" })} className="border-[#242424] bg-[#1B1B1B]">Voltar</Button>
            <Button onClick={handleCancel} className="bg-red-600 hover:bg-red-700 text-white">Cancelar Agendamento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ ...editDialog, open })}>
        <DialogContent className="bg-[#111111] border-[#242424] text-white">
          <DialogHeader><DialogTitle>Alterar Agendamento</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium text-[#A5A5A5]">Novo Horário</label>
              <select
                value={editDialog.time}
                onChange={(e) => setEditDialog({ ...editDialog, time: e.target.value })}
                className="w-full mt-1 bg-[#1B1B1B] border border-[#242424] rounded-xl px-3 py-2 text-sm text-white"
              >
                {["09:00","09:30","10:00","10:30","11:00","11:30","13:00","13:30","14:00","14:30","15:00","15:30","16:00","16:30","17:00"].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-[#A5A5A5]">Observação</label>
              <Textarea value={editDialog.obs} onChange={(e) => setEditDialog({ ...editDialog, obs: e.target.value })} placeholder="Observação..." className="bg-[#1B1B1B] border-[#242424]" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog({ open: false, id: "", time: "", obs: "" })} className="border-[#242424] bg-[#1B1B1B]">Cancelar</Button>
            <Button onClick={handleEdit} className="bg-[#FFD500] text-[#050505] font-bold">Salvar Alteração</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog */}
      <Dialog open={confirmDialog.open} onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}>
        <DialogContent className="bg-[#111111] border-[#242424] text-white">
          <DialogHeader><DialogTitle>Confirmar Agendamento</DialogTitle></DialogHeader>
          <div className="py-2">
            <p className="text-sm text-[#A5A5A5]">
              Confirmar o agendamento de <strong className="text-white">{confirmDialog.apt?.clientName}</strong>?
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialog({ open: false, apt: null })} className="border-[#242424] bg-[#1B1B1B]">Voltar</Button>
            <Button onClick={handleActualConfirm} className="bg-green-600 hover:bg-green-700 text-white font-bold">Confirmar e Enviar WhatsApp</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
