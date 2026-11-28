"use client"

import { useState, useEffect, useMemo } from "react"
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  Banknote,
  Wallet,
  Calendar,
} from "lucide-react"
import { getAppointments, getVipPlans, getBusinessSettings } from "@/lib/store"
import type { Appointment, VipPlan, BusinessSettings } from "@/lib/types"

export default function AdminFinanceiroPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [vipPlans, setVipPlans] = useState<VipPlan[]>([])
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [period, setPeriod] = useState<"week" | "month" | "all">("month")
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const [apts, vips, bizSettings] = await Promise.all([
        getAppointments(),
        getVipPlans(),
        getBusinessSettings()
      ])
      setSettings(bizSettings)
      setAppointments(
        apts.filter((a) => a.status !== "cancelled" && a.clientName && a.clientName.trim() !== "")
      )
      setVipPlans(vips.filter((p) => p.status === "active"))
    }
    load()
  }, [])

  const filteredAppointments = useMemo(() => {
    const now = new Date()
    return appointments.filter((a) => {
      const aptDate = new Date(a.date + "T12:00:00")
      if (period === "week") {
        const weekAgo = new Date(now)
        weekAgo.setDate(weekAgo.getDate() - 7)
        return aptDate >= weekAgo
      }
      if (period === "month") {
        return (
          aptDate.getMonth() === now.getMonth() &&
          aptDate.getFullYear() === now.getFullYear()
        )
      }
      return true
    })
  }, [appointments, period])

  const totalRevenue = filteredAppointments.reduce(
    (sum, a) => sum + a.totalPrice,
    0
  )
  const vipRevenue = vipPlans.reduce((sum, p) => sum + p.price, 0)
  const totalServices = filteredAppointments.length

  const paymentBreakdown = useMemo(() => {
    const breakdown: Record<string, { count: number; total: number }> = {}
    filteredAppointments.forEach((a) => {
      const method = a.paymentMethod || "Nao informado"
      if (!breakdown[method]) breakdown[method] = { count: 0, total: 0 }
      breakdown[method].count++
      breakdown[method].total += a.totalPrice
    })
    return Object.entries(breakdown).sort((a, b) => b[1].total - a[1].total)
  }, [filteredAppointments])

  const monthlyStats = useMemo(() => {
    const stats: Record<string, { total: number; count: number; date: Date }> = {}
    appointments.forEach((a) => {
      const d = new Date(a.date + "T12:00:00")
      const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`
      if (!stats[key]) stats[key] = { total: 0, count: 0, date: new Date(d.getFullYear(), d.getMonth(), 1) }
      stats[key].total += a.totalPrice
      stats[key].count++
    })
    return Object.entries(stats).sort((a, b) => b[0].localeCompare(a[0]))
  }, [appointments])

  const clientRevenue = useMemo(() => {
    const revenue: Record<string, { total: number; count: number; name: string }> = {}
    appointments.forEach((a) => {
      const key = a.clientEmail || a.clientWhatsapp || a.clientName
      if (!revenue[key]) revenue[key] = { total: 0, count: 0, name: a.clientName }
      revenue[key].total += a.totalPrice
      revenue[key].count++
    })
    return Object.values(revenue).sort((a, b) => b.total - a.total)
  }, [appointments])

  const dayBreakdown = useMemo(() => {
    if (!selectedMonth) return []
    const [year, month] = selectedMonth.split("-").map(Number)
    const stats: Record<string, { total: number; count: number; date: string }> = {}

    appointments.filter(a => {
      const d = new Date(a.date + "T12:00:00")
      return d.getFullYear() === year && (d.getMonth() + 1) === month
    }).forEach(a => {
      const key = a.date
      if (!stats[key]) stats[key] = { total: 0, count: 0, date: a.date }
      stats[key].total += a.totalPrice
      stats[key].count++
    })
    return Object.values(stats).sort((a, b) => a.date.localeCompare(b.date))
  }, [appointments, selectedMonth])

  const serviceBreakdown = useMemo(() => {
    const breakdown: Record<string, { count: number; total: number }> = {}
    filteredAppointments.forEach((a) => {
      a.services.forEach((s) => {
        if (!breakdown[s.name]) breakdown[s.name] = { count: 0, total: 0 }
        breakdown[s.name].count++
        breakdown[s.name].total += s.price
      })
    })
    return Object.entries(breakdown).sort((a, b) => b[1].total - a[1].total)
  }, [filteredAppointments])

  const paymentIcons: Record<string, React.ReactNode> = {
    pix: <Wallet className="h-4 w-4" />,
    cartao: <CreditCard className="h-4 w-4" />,
    dinheiro: <Banknote className="h-4 w-4" />,
  }

  const periodLabels: Record<string, string> = {
    week: "Ultima Semana",
    month: "Este Mes",
    all: "Todos os Periodos",
  }

  return (
    <div suppressHydrationWarning>
      <header className="px-4 md:px-8 py-4 border-b border-[#242424] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky top-0 bg-[#050505]/90 backdrop-blur-xl z-10" suppressHydrationWarning>
        <div>
          <h2 className="text-lg md:text-xl font-extrabold flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-[#FFD500]" />
            Financeiro
          </h2>
          <p className="text-xs md:text-sm text-[#A5A5A5]">
            Resumo financeiro - {periodLabels[period]}
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#111111] border border-[#242424] rounded-xl p-1 w-full sm:w-auto">
          {(["week", "month", "all"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all ${period === p
                ? "bg-[#FFD500] text-[#050505]"
                : "text-[#A5A5A5] hover:text-white"
                }`}
            >
              {p === "week" ? "Semana" : p === "month" ? "Mês" : "Tudo"}
            </button>
          ))}
        </div>
      </header>

      <div className="p-4 md:p-8 max-w-6xl mx-auto w-full flex flex-col gap-6 md:gap-8" suppressHydrationWarning>
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
          <div className="bg-primary border border-primary p-6 rounded-xl shadow-lg shadow-primary/20">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-primary-foreground/20 text-primary-foreground">
                <DollarSign className="h-5 w-5" />
              </div>
              <TrendingUp className="h-4 w-4 text-primary-foreground/60" />
            </div>
            <p className="text-sm font-medium text-primary-foreground/70">
              Faturamento Total
            </p>
            <h3 className="text-3xl font-extrabold text-primary-foreground tracking-tight mt-1">
              R$ {totalRevenue.toFixed(2).replace(".", ",")}
            </h3>
          </div>

          <div className="bg-primary/5 border border-primary/10 p-6 rounded-xl hover:border-primary/40 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-primary/20 text-primary">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              Total Servicos
            </p>
            <h3 className="text-3xl font-extrabold tracking-tight mt-1">
              {totalServices}
            </h3>
          </div>

          <div className="bg-primary/5 border border-primary/10 p-6 rounded-xl hover:border-primary/40 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-primary/20 text-primary">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              Ticket Medio
            </p>
            <h3 className="text-3xl font-extrabold tracking-tight mt-1">
              R${" "}
              {totalServices > 0
                ? (totalRevenue / totalServices).toFixed(2).replace(".", ",")
                : "0,00"}
            </h3>
          </div>

          <div className="bg-primary/5 border border-primary/10 p-6 rounded-xl hover:border-primary/40 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-primary/20 text-primary">
                <Wallet className="h-5 w-5" />
              </div>
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              Receita {settings?.vipPlanName || "VIP"}
            </p>
            <h3 className="text-3xl font-extrabold tracking-tight mt-1">
              R$ {vipRevenue.toFixed(2).replace(".", ",")}
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Monthly Report */}
          <div className="bg-card border border-primary/10 rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-6">Faturamento por Mes</h3>
            <div className="flex flex-col gap-4">
              {monthlyStats.map(([key, data]) => {
                const isSelected = selectedMonth === key
                return (
                  <div key={key} className="flex flex-col">
                    <button
                      onClick={() => setSelectedMonth(isSelected ? null : key)}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-all ${isSelected ? "border-primary bg-primary/5" : "border-primary/5 hover:border-primary/30"}`}
                    >
                      <div className="flex flex-col text-left">
                        <span className="font-bold capitalize">
                          {data.date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                        </span>
                        <span className="text-xs text-muted-foreground">{data.count} atendimentos</span>
                      </div>
                      <span className="font-extrabold text-primary">R$ {data.total.toFixed(2).replace(".", ",")}</span>
                    </button>

                    {isSelected && dayBreakdown.length > 0 && (
                      <div className="mt-3 ml-4 pl-4 border-l-2 border-primary/20 flex flex-col gap-2 animate-in slide-in-from-top-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Dias com Atendimento</span>
                        {dayBreakdown.map((day) => (
                          <div key={day.date} className="flex items-center justify-between text-sm py-1">
                            <span className="text-muted-foreground capitalize">
                              {new Date(day.date + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", weekday: "short" })}
                            </span>
                            <div className="flex items-center gap-4">
                              <span className="text-[10px] font-medium bg-primary/10 px-1.5 rounded">{day.count} atend.</span>
                              <span className="font-bold">R$ {day.total.toFixed(2).replace(".", ",")}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Client Ranking */}
          <div className="bg-card border border-primary/10 rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-6">Ranking de Clientes (Faturamento)</h3>
            <div className="flex flex-col gap-4">
              {clientRevenue.slice(0, 10).map((c, idx) => (
                <div key={c.name} className="flex items-center justify-between p-3 bg-primary/5 rounded-xl">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-primary w-6 h-6 rounded-full flex items-center justify-center bg-primary/10">{idx + 1}</span>
                    <div>
                      <p className="text-sm font-bold">{c.name}</p>
                      <p className="text-[10px] text-muted-foreground">{c.count} agendamentos realizados</p>
                    </div>
                  </div>
                  <span className="font-bold text-primary">R$ {c.total.toFixed(2).replace(".", ",")}</span>
                </div>
              ))}
              {clientRevenue.length === 0 && <p className="text-center py-8 text-muted-foreground text-sm">Sem dados de clientes.</p>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Payment Breakdown */}
          <div className="bg-card border border-primary/10 rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-6">
              Formas de Pagamento
            </h3>
            {paymentBreakdown.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                Nenhum dado disponivel.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {paymentBreakdown.map(([method, data]) => {
                  const pct =
                    totalRevenue > 0
                      ? ((data.total / totalRevenue) * 100).toFixed(1)
                      : "0"
                  return (
                    <div key={method}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-primary/10 text-primary rounded-lg">
                            {paymentIcons[method.toLowerCase()] || (
                              <CreditCard className="h-4 w-4" />
                            )}
                          </div>
                          <span className="font-medium text-sm capitalize">
                            {method}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({data.count}x)
                          </span>
                        </div>
                        <span className="font-bold text-sm">
                          R$ {data.total.toFixed(2).replace(".", ",")}
                        </span>
                      </div>
                      <div className="w-full bg-primary/10 rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                          }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {pct}% do total
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Service Breakdown */}
          <div className="bg-card border border-primary/10 rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-6">Servicos Mais Vendidos</h3>
            {serviceBreakdown.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                Nenhum dado disponivel.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {serviceBreakdown.map(([name, data], idx) => {
                  const maxTotal = serviceBreakdown[0][1].total
                  const pct =
                    maxTotal > 0
                      ? ((data.total / maxTotal) * 100).toFixed(0)
                      : "0"
                  return (
                    <div key={name}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-primary bg-primary/10 w-6 h-6 rounded-full flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-sm">{name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({data.count}x)
                          </span>
                        </div>
                        <span className="font-bold text-sm text-primary">
                          R$ {data.total.toFixed(2).replace(".", ",")}
                        </span>
                      </div>
                      <div className="w-full bg-primary/10 rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-card border border-primary/10 rounded-2xl p-6">
          <h3 className="text-lg font-bold mb-6">Ultimas Transacoes</h3>
          {filteredAppointments.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-8">
              Nenhuma transacao no periodo.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredAppointments
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime()
                )
                .slice(0, 15)
                .map((apt) => (
                  <div
                    key={apt.id}
                    className="flex items-center justify-between py-3 border-b border-primary/5 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                        {apt.clientName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <span className="text-sm font-bold">
                          {apt.clientName}
                        </span>
                        <p className="text-xs text-muted-foreground">
                          {apt.services.map((s) => s.name).join(", ")} -{" "}
                          {new Date(
                            apt.date + "T12:00:00"
                          ).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-primary">
                        R$ {apt.totalPrice.toFixed(2).replace(".", ",")}
                      </span>
                      <p className="text-[10px] text-muted-foreground capitalize">
                        {apt.paymentMethod}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
