"use client"

export const dynamic = "force-dynamic"

import { useState, useEffect } from "react"
import { Search, Users, Mail, Phone, Calendar, Crown, MessageCircle, Trash2, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { getUsers, getAppointments, getVipPlans, getBusinessSettings, deleteUser } from "@/lib/store"
import type { User, Appointment, VipPlan, BusinessSettings } from "@/lib/types"

interface ClientData extends User {
  totalAppointments: number
  totalSpent: number
  hasVip: boolean
  lastVisit: string | null
}

export default function AdminClientesPage() {
  const [clients, setClients] = useState<ClientData[]>([])
  const [search, setSearch] = useState("")
  const [msgDialog, setMsgDialog] = useState({ open: false, message: "" })
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    const load = async () => {
      const [users, appointments, vipPlans, bizSettings] = await Promise.all([
        getUsers(), getAppointments(), getVipPlans(), getBusinessSettings(),
      ])
      setSettings(bizSettings)
      const clientData: ClientData[] = users.map((u) => {
        const userApts = appointments.filter((a: Appointment) => a.clientEmail === u.email && a.status !== "cancelled")
        const hasVip = vipPlans.some((p: VipPlan) => p.clientEmail === u.email && p.status === "active")
        const sorted = userApts.sort((a: Appointment, b: Appointment) => new Date(b.date).getTime() - new Date(a.date).getTime())
        return { ...u, totalAppointments: userApts.length, totalSpent: userApts.reduce((sum: number, a: Appointment) => sum + a.totalPrice, 0), hasVip, lastVisit: sorted.length > 0 ? sorted[0].date : null }
      })
      setClients(clientData.sort((a, b) => b.totalAppointments - a.totalAppointments))
    }
    load()
  }, [])

  const handleDeleteClient = async (client: ClientData) => {
    if (!window.confirm(`Tem certeza que deseja excluir ${client.name}?`)) return
    try {
      await deleteUser(client.id)
      setClients(clients.filter((c) => c.id !== client.id))
      toast.success("Cliente excluído com sucesso!")
    } catch {
      toast.error("Erro ao excluir cliente.")
    }
  }

  const filtered = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.whatsapp.includes(search)
  )

  return (
    <div suppressHydrationWarning>
      {/* Header */}
      <header className="px-4 md:px-8 py-4 border-b border-primary/10 sticky top-0 bg-background/90 backdrop-blur-xl z-10" suppressHydrationWarning>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Clientes
            </h2>
            <p className="text-xs md:text-sm text-muted-foreground">
              {clients.length} cliente{clients.length !== 1 ? "s" : ""} cadastrado{clients.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="relative flex-1 md:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="bg-primary/5 border-primary/10 rounded-xl pl-10 pr-4 py-2 text-sm w-full"
              placeholder="Buscar por nome, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </header>

      <div className="p-4 md:p-8 max-w-6xl mx-auto w-full" suppressHydrationWarning>
        <div className="flex justify-end mb-4">
          <Button
            onClick={() => setMsgDialog({ open: true, message: "" })}
            className="bg-green-600 hover:bg-green-700 text-white font-bold flex items-center gap-2 rounded-xl shadow-lg shadow-green-600/20 text-sm"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Mensagem em Massa</span>
            <span className="sm:hidden">Mensagem</span>
          </Button>
        </div>

        {/* Bulk Message Dialog */}
        {msgDialog.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <div className="bg-card border border-primary/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
              <div className="p-5 border-b border-primary/10 bg-primary/5">
                <h3 className="text-lg font-bold flex items-center gap-2"><MessageCircle className="h-5 w-5 text-green-500" />Marketing via WhatsApp</h3>
                <p className="text-sm text-muted-foreground mt-1">Envie para todos os {filtered.length} clientes filtrados.</p>
              </div>
              <div className="p-5 space-y-4">
                <Textarea value={msgDialog.message} onChange={(e) => setMsgDialog({ ...msgDialog, message: e.target.value })} placeholder="Olá! Temos uma novidade para você..." className="min-h-[120px] bg-primary/5 border-primary/10 resize-none" />
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl">
                  <p className="text-xs text-destructive font-bold flex items-center gap-1"><X className="h-3 w-3" /> ATENÇÃO: Isso abrirá {filtered.length} abas do WhatsApp.</p>
                </div>
              </div>
              <div className="p-5 bg-primary/5 flex justify-end gap-3">
                <Button variant="outline" onClick={() => setMsgDialog({ open: false, message: "" })}>Cancelar</Button>
                <Button disabled={!msgDialog.message} onClick={() => {
                  if (!confirm(`Isso abrirá ${filtered.length} abas. Continuar?`)) return
                  filtered.forEach((client, i) => setTimeout(() => {
                    const phone = client.whatsapp.replace(/\D/g, "")
                    window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(msgDialog.message)}`, "_blank")
                  }, i * 1000))
                  setMsgDialog({ open: false, message: "" })
                  toast.success("Campanha iniciada!")
                }} className="bg-green-600 hover:bg-green-700 text-white font-bold">
                  Enviar para {filtered.length} Clientes
                </Button>
              </div>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-16 text-center">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Nenhum cliente encontrado</h3>
            <p className="text-sm text-muted-foreground">{clients.length === 0 ? "Os clientes aparecerao aqui conforme forem se cadastrando." : "Tente ajustar sua busca."}</p>
          </div>
        ) : (
          <>
            {/* Mobile: Cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {filtered.map((client) => (
                <div key={client.id} className="bg-card border border-primary/10 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary border border-primary/20 shrink-0">
                        {client.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="font-bold text-sm">{client.name}</span>
                          {client.hasVip && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full border border-primary/20">
                              <Crown className="h-3 w-3" /> {settings?.vipPlanName || "VIP"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{client.email}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteClient(client)} className="text-destructive hover:bg-destructive/10 rounded-xl h-8 w-8 shrink-0">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs border-t border-primary/10 pt-3">
                    <div>
                      <span className="text-muted-foreground">Agendamentos</span>
                      <p className="font-bold">{client.totalAppointments}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total</span>
                      <p className="font-bold text-primary">R$ {client.totalSpent.toFixed(2).replace(".", ",")}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Última visita</span>
                      <p className="font-semibold">
                        {client.lastVisit ? new Date(client.lastVisit + "T12:00:00").toLocaleDateString("pt-BR") : "—"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-primary/10 pt-2">
                    {client.whatsapp ? (
                      <a href={`https://wa.me/55${client.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs font-mono font-bold text-muted-foreground hover:text-green-500 transition-colors whitespace-nowrap">
                        <Phone className="h-3.5 w-3.5 text-green-500 shrink-0" /> {client.whatsapp}
                      </a>
                    ) : (
                      <span className="text-xs text-amber-500 font-semibold">Sem WhatsApp</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop: Table */}
            <div className="hidden md:block bg-card border border-primary/10 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-primary/5 text-muted-foreground text-[11px] uppercase tracking-widest font-bold">
                      <th className="px-6 py-4">Cliente</th>
                      <th className="px-6 py-4">Contato</th>
                      <th className="px-6 py-4">Agendamentos</th>
                      <th className="px-6 py-4">Total Gasto</th>
                      <th className="px-6 py-4">Ultima Visita</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Acoes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary/5">
                    {filtered.map((client) => (
                      <tr key={client.id} className="hover:bg-primary/5 transition-colors">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary border border-primary/20">
                              {client.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-sm">{client.name}</span>
                              {client.hasVip && (
                                <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full border border-primary/20">
                                  <Crown className="h-3 w-3" /> {settings?.vipPlanName || "VIP"}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <span className="text-sm flex items-center gap-1 text-muted-foreground"><Mail className="h-3 w-3" /> {client.email}</span>
                            {client.whatsapp ? (
                              <a href={`https://wa.me/55${client.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="text-sm font-mono flex items-center gap-1 text-muted-foreground hover:text-green-500 transition-colors whitespace-nowrap">
                                <Phone className="h-3 w-3 text-green-500 shrink-0" /> {client.whatsapp}
                              </a>
                            ) : (
                              <span className="text-xs text-amber-500 font-semibold">Sem WhatsApp</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-5"><div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /><span className="font-bold">{client.totalAppointments}</span></div></td>
                        <td className="px-6 py-5"><span className="font-bold text-primary">R$ {client.totalSpent.toFixed(2).replace(".", ",")}</span></td>
                        <td className="px-6 py-5"><span className="text-sm text-muted-foreground">{client.lastVisit ? new Date(client.lastVisit + "T12:00:00").toLocaleDateString("pt-BR") : "Sem visitas"}</span></td>
                        <td className="px-6 py-5">
                          {client.hasVip ? (
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">{settings?.vipPlanName || "VIP"} Ativo</span>
                          ) : client.totalAppointments > 0 ? (
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-green-500/10 text-green-500">Ativo</span>
                          ) : (
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-muted text-muted-foreground">Novo</span>
                          )}
                        </td>
                        <td className="px-6 py-5 text-right">
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteClient(client)} className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl" title="Excluir">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-6 border-t border-primary/10">
                <p className="text-xs text-muted-foreground">Exibindo {filtered.length} de {clients.length} clientes</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
