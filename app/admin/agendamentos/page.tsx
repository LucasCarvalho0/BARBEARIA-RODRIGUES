"use client"

export const dynamic = "force-dynamic"

import { useState, useEffect } from "react"
import {
  Search,
  MessageCircle,
  Pencil,
  X,
  Filter,
  CalendarDays,
  ChevronDown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { getAppointments, updateAppointment, deleteAppointment } from "@/lib/store"
import type { Appointment } from "@/lib/types"

const statusLabels: Record<string, string> = {
  confirmed: "Confirmado",
  pending: "Pendente",
  cancelled: "Cancelado",
  completed: "Concluido",
}

const statusColors: Record<string, string> = {
  confirmed: "text-green-500 bg-green-500/10",
  pending: "text-amber-500 bg-amber-500/10",
  cancelled: "text-red-500 bg-red-500/10",
  completed: "text-muted-foreground bg-muted",
}

const dotColors: Record<string, string> = {
  confirmed: "bg-green-500 animate-pulse",
  pending: "bg-amber-500",
  cancelled: "bg-red-500",
  completed: "bg-muted-foreground",
}

export default function AdminAgendamentosPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; apt: Appointment | null }>({
    open: false,
    apt: null,
  })
  const [cancelDialog, setCancelDialog] = useState<{ open: boolean; id: string }>({
    open: false,
    id: "",
  })
  const [cancelReason, setCancelReason] = useState("")
  const [editDialog, setEditDialog] = useState<{
    open: boolean
    id: string
    time: string
    obs: string
  }>({ open: false, id: "", time: "", obs: "" })

  useEffect(() => {
    const load = async () => {
      const data = await getAppointments()
      setAppointments(
        data.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      )
    }
    load()
  }, [])

  const confirmAppointment = (apt: Appointment) => {
    setConfirmDialog({ open: true, apt })
  }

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
        `Sua reserva na Barbearia Rodrigues foi confirmada.\nData: ${new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR")}\nHorario: ${apt.time}\nChegue com 10 minutos de antecedencia.`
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
        `Sua reserva na Barbearia Rodrigues foi cancelada.\nMotivo: ${cancelReason || "Nao informado"}\nEntre em contato para reagendar.`
      )
      if (phone) window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank")
    }
    setCancelDialog({ open: false, id: "" })
    setCancelReason("")
    toast.success("Agendamento cancelado")
  }

  const handleEdit = async () => {
    await updateAppointment(editDialog.id, { time: editDialog.time })
    setAppointments((prev) =>
      prev.map((a) => (a.id === editDialog.id ? { ...a, time: editDialog.time } : a))
    )
    const apt = appointments.find((a) => a.id === editDialog.id)
    if (apt) {
      const phone = (apt.clientWhatsapp || "").replace(/\D/g, "")
      const msg = encodeURIComponent(
        `Sua reserva na Barbearia Rodrigues foi alterada.\nNovo horario: ${editDialog.time}\n${editDialog.obs ? `Observacao: ${editDialog.obs}` : ""}\nChegue com 10 minutos de antecedencia.`
      )
      if (phone) window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank")
    }
    setEditDialog({ open: false, id: "", time: "", obs: "" })
    toast.success("Agendamento alterado")
  }

  const handleDelete = async (id: string) => {
    await deleteAppointment(id)
    setAppointments((prev) => prev.filter((a) => a.id !== id))
    toast.success("Agendamento removido")
  }

  const filtered = appointments
    .filter(
      (a) =>
        (a.clientName?.toLowerCase() || "").includes(search.toLowerCase()) ||
        (a.clientWhatsapp || "").includes(search) ||
        (a.services || []).some((s) => s.name?.toLowerCase().includes(search.toLowerCase()))
    )
    .filter((a) => (statusFilter === "all" ? true : a.status === statusFilter))

  return (
    <div suppressHydrationWarning>
      {/* Header */}
      <header className="px-4 md:px-8 py-4 border-b border-primary/10 sticky top-0 bg-background/90 backdrop-blur-xl z-10" suppressHydrationWarning>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              Todos os Agendamentos
            </h2>
            <p className="text-xs md:text-sm text-muted-foreground">
              {filtered.length} agendamento{filtered.length !== 1 ? "s" : ""} encontrado{filtered.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="bg-primary/5 border-primary/10 rounded-xl pl-10 pr-4 py-2 text-sm w-full"
                placeholder="Buscar cliente..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-primary/5 border border-primary/10 rounded-lg px-2 py-2 text-sm"
              >
                <option value="all">Todos</option>
                <option value="pending">Pendentes</option>
                <option value="confirmed">Confirmados</option>
                <option value="cancelled">Cancelados</option>
                <option value="completed">Concluidos</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full" suppressHydrationWarning>

        {/* Mobile: Cards */}
        <div className="flex flex-col gap-3 md:hidden">
          {filtered.map((apt) => (
            <div key={apt.id} className="bg-card border border-primary/10 rounded-xl p-4 flex flex-col gap-3">
              {/* Top row */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-[11px] font-bold text-primary border border-primary/20 shrink-0">
                    {(apt.clientName || "??").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-sm leading-tight">{apt.clientName || "Cliente sem nome"}</p>
                    <a
                      href={apt.clientWhatsapp ? `https://wa.me/55${apt.clientWhatsapp.replace(/\D/g, "")}` : "#"}
                      target="_blank" rel="noopener noreferrer"
                      className="text-xs text-muted-foreground flex items-center gap-1 hover:text-green-500 transition-colors"
                    >
                      <MessageCircle className="h-3 w-3" />
                      {apt.clientWhatsapp || "Sem WhatsApp"}
                    </a>
                  </div>
                </div>
                <span className={`flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-1 rounded-full ${statusColors[apt.status] || ""}`}>
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[apt.status] || "bg-muted-foreground"}`} />
                  {statusLabels[apt.status] || apt.status}
                </span>
              </div>
              {/* Info */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Serviço</span>
                  <p className="font-semibold truncate">{apt.services?.map((s) => s.name).join(" & ") || "—"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Data / Hora</span>
                  <p className="font-semibold">
                    {apt.date ? new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR") : "—"} · {apt.time || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Valor</span>
                  <p className="font-bold text-primary">R$ {(apt.totalPrice || 0).toFixed(2).replace(".", ",")}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Pagamento</span>
                  <p className="font-semibold capitalize">{apt.paymentMethod || "—"}</p>
                </div>
              </div>
              {/* Actions */}
              {apt.status !== "cancelled" && apt.status !== "completed" && (
                <div className="flex gap-2 pt-1 border-t border-primary/10">
                  <button
                    onClick={() => confirmAppointment(apt)}
                    className="flex-1 py-2 text-xs font-bold bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white rounded-lg transition-all flex items-center justify-center gap-1"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Confirmar
                  </button>
                  <button
                    onClick={() => setEditDialog({ open: true, id: apt.id, time: apt.time, obs: "" })}
                    className="flex-1 py-2 text-xs font-bold bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground rounded-lg transition-all flex items-center justify-center gap-1"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Editar
                  </button>
                  <button
                    onClick={() => setCancelDialog({ open: true, id: apt.id })}
                    className="flex-1 py-2 text-xs font-bold bg-destructive/10 text-destructive hover:bg-destructive hover:text-white rounded-lg transition-all flex items-center justify-center gap-1"
                  >
                    <X className="h-3.5 w-3.5" /> Cancelar
                  </button>
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="p-12 text-center text-muted-foreground bg-card border border-primary/10 rounded-xl">
              Nenhum agendamento encontrado.
            </div>
          )}
        </div>

        {/* Desktop: Table */}
        <div className="hidden md:block bg-card border border-primary/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-primary/5 text-muted-foreground text-[11px] uppercase tracking-widest font-bold">
                  <th className="px-6 py-4">Cliente</th>
                  <th className="px-6 py-4">WhatsApp</th>
                  <th className="px-6 py-4">Servico</th>
                  <th className="px-6 py-4">Data/Horario</th>
                  <th className="px-6 py-4">Valor</th>
                  <th className="px-6 py-4">Pagamento</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-center">Acoes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {filtered.map((apt) => (
                  <tr key={apt.id} className="hover:bg-primary/5 transition-colors">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-card flex items-center justify-center text-[10px] font-bold text-primary border border-primary/20">
                          {(apt.clientName || "??").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                        </div>
                        <span className="font-bold text-sm">{apt.clientName || "Cliente sem nome"}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <a
                        href={apt.clientWhatsapp ? `https://wa.me/55${apt.clientWhatsapp.replace(/\D/g, "")}` : "#"}
                        target="_blank" rel="noopener noreferrer"
                        className={`text-muted-foreground hover:text-green-500 flex items-center gap-1 transition-colors ${!apt.clientWhatsapp && "pointer-events-none opacity-50"}`}
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span className="text-sm">{apt.clientWhatsapp || "Nao informado"}</span>
                      </a>
                    </td>
                    <td className="px-6 py-5">
                      <span className="px-2 py-1 bg-primary/10 text-primary text-[10px] font-bold rounded-lg border border-primary/20 uppercase tracking-tighter">
                        {apt.services ? apt.services.map((s) => s.name).join(" & ") : "Nao informado"}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold">
                          {apt.date ? new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR") : "Data nao informada"}
                        </span>
                        <span className="text-xs text-muted-foreground">{apt.time || "Horario nao informado"}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-sm font-bold text-primary">
                        R$ {(apt.totalPrice || 0).toFixed(2).replace(".", ",")}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-sm font-medium capitalize">{apt.paymentMethod}</span>
                    </td>
                    <td className="px-6 py-5">
                      <span className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-tight ${statusColors[apt.status]?.split(" ")[0] || "text-muted-foreground"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColors[apt.status] || "bg-muted-foreground"}`} />
                        {statusLabels[apt.status] || apt.status}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-center gap-2">
                        {apt.status !== "cancelled" && apt.status !== "completed" && (
                          <>
                            <button onClick={() => confirmAppointment(apt)} className="p-2 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-foreground transition-all rounded-lg" title="Confirmar via WhatsApp">
                              <MessageCircle className="h-4 w-4" />
                            </button>
                            <button onClick={() => setEditDialog({ open: true, id: apt.id, time: apt.time, obs: "" })} className="p-2 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all rounded-lg" title="Editar">
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button onClick={() => setCancelDialog({ open: true, id: apt.id })} className="p-2 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-all rounded-lg" title="Cancelar">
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
          {filtered.length === 0 && (
            <div className="p-12 text-center text-muted-foreground">Nenhum agendamento encontrado.</div>
          )}
          <div className="p-6 border-t border-primary/10">
            <p className="text-xs text-muted-foreground">Exibindo {filtered.length} agendamento{filtered.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </div>

      {/* Cancel Dialog */}
      <Dialog open={cancelDialog.open} onOpenChange={(open) => setCancelDialog({ ...cancelDialog, open })}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cancelar Agendamento</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4">
            <label className="text-sm font-medium">Motivo do cancelamento (opcional)</label>
            <Textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Informe o motivo..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialog({ open: false, id: "" })}>Voltar</Button>
            <Button onClick={handleCancel} className="bg-destructive text-destructive-foreground">Cancelar Agendamento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ ...editDialog, open })}>
        <DialogContent>
          <DialogHeader><DialogTitle>Alterar Agendamento</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium">Novo Horario</label>
              <select
                value={editDialog.time}
                onChange={(e) => setEditDialog({ ...editDialog, time: e.target.value })}
                className="w-full mt-1 bg-background border border-border rounded-lg px-3 py-2 text-sm"
              >
                {["09:00","09:30","10:00","10:30","11:00","11:30","13:00","13:30","14:00","14:30","15:00","15:30"].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Observacao</label>
              <Textarea value={editDialog.obs} onChange={(e) => setEditDialog({ ...editDialog, obs: e.target.value })} placeholder="Observacao sobre a alteracao..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog({ open: false, id: "", time: "", obs: "" })}>Cancelar</Button>
            <Button onClick={handleEdit} className="bg-primary text-primary-foreground">Salvar Alteracao</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog */}
      <Dialog open={confirmDialog.open} onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirmar Agendamento</DialogTitle></DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              Deseja confirmar o agendamento de <strong>{confirmDialog.apt?.clientName}</strong>?
            </p>
            <p className="text-xs text-muted-foreground mt-2 bg-primary/5 p-3 rounded-lg border border-primary/10">
              <strong>Atenção:</strong> Isso abrirá uma janela do WhatsApp para enviar a mensagem de confirmação para <strong>{confirmDialog.apt?.clientWhatsapp}</strong>.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialog({ open: false, apt: null })}>Voltar</Button>
            <Button onClick={handleActualConfirm} className="bg-green-600 hover:bg-green-700 text-white">Confirmar e Enviar WhatsApp</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
