"use client"

export const dynamic = "force-dynamic"

import { useState, useEffect } from "react"
import { CheckCircle2, XCircle, MessageCircle, Clock, Crown, Scissors } from "lucide-react"
import { toast } from "sonner"
import { getVipPlans, updateVipPlan, getBusinessSettings, getEffectivePlanTiers, DEFAULT_PLAN_TIERS } from "@/lib/store"
import type { VipPlan, BusinessSettings } from "@/lib/types"

const statusConfig = {
  pending: { label: "Pendente", color: "text-amber-500", bg: "bg-amber-500/10" },
  active: { label: "Ativo", color: "text-green-500", bg: "bg-green-500/10" },
  expired: { label: "Expirado", color: "text-muted-foreground", bg: "bg-muted" },
  cancelled: { label: "Cancelado", color: "text-destructive", bg: "bg-destructive/10" },
}

function getPlanLabel(plan: VipPlan, settings: BusinessSettings | null) {
  const tiers = getEffectivePlanTiers(settings)

  if (plan.planType === "simples") {
    return `PLANO 1 - ${tiers.simples.name.toUpperCase()}`
  }
  if (plan.planType === "completo") {
    return `PLANO 2 - ${tiers.completo.name.toUpperCase()}`
  }

  return "Plano VIP (Legado)"
}

function getPlanIcon(plan: VipPlan) {
  if (plan.planType === "completo") return <Crown className="h-4 w-4 text-primary" />
  return <Scissors className="h-4 w-4 text-blue-500" />
}

export default function AdminVipPage() {
  const [plans, setPlans] = useState<VipPlan[]>([])
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    const load = async () => {
      const [data, bizSettings] = await Promise.all([
        getVipPlans(),
        getBusinessSettings()
      ])
      setSettings(bizSettings)
      setPlans(
        data.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      )
    }
    load()
  }, [])


  const approvePlan = async (plan: VipPlan) => {
    await updateVipPlan(plan.id, { status: "active" })
    setPlans((prev) =>
      prev.map((p) => (p.id === plan.id ? { ...p, status: "active" } : p))
    )
    const phone = plan.clientWhatsapp.replace(/\D/g, "")
    const planLabel = getPlanLabel(plan, settings)
    const msg = encodeURIComponent(
      `Parabens! Seu ${planLabel} na Barbearia Rodrigues foi APROVADO!\nMes: ${plan.month} ${plan.year}\nHorario fixo: ${plan.fixedTime} (Sabados)\nValor: R$ ${plan.price.toFixed(2).replace(".", ",")}\nAproveite!`
    )
    window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank")
    toast.success(`${planLabel} aprovado!`)
  }

  const rejectPlan = async (plan: VipPlan) => {
    await updateVipPlan(plan.id, { status: "cancelled" })
    setPlans((prev) =>
      prev.map((p) => (p.id === plan.id ? { ...p, status: "cancelled" } : p))
    )
    const phone = plan.clientWhatsapp.replace(/\D/g, "")
    const planLabel = getPlanLabel(plan, settings)
    const msg = encodeURIComponent(
      `Sua solicitacao de ${planLabel} na Barbearia Rodrigues nao foi aprovada.\nEntre em contato para mais informacoes.`
    )
    window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank")
    toast.success(`${planLabel} rejeitado`)
  }


  const pendingPlans = plans.filter((p) => p.status === "pending")
  const otherPlans = plans.filter((p) => p.status !== "pending")

  return (
    <div suppressHydrationWarning>
      <header className="px-4 md:px-8 py-4 border-b border-primary/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sticky top-0 bg-background/90 backdrop-blur-xl z-10" suppressHydrationWarning>
        <div>
          <h2 className="text-lg md:text-xl font-bold">Planos Mensais</h2>
          <p className="text-xs md:text-sm text-muted-foreground">
            Gerencie as assinaturas mensais dos clientes
          </p>
        </div>
        {pendingPlans.length > 0 && (
          <span className="bg-amber-500/10 text-amber-500 px-3 py-1 rounded-full text-xs md:text-sm font-bold w-fit">
            {pendingPlans.length} pendente{pendingPlans.length > 1 ? "s" : ""}
          </span>
        )}
      </header>
      <div className="p-4 md:p-8 max-w-5xl mx-auto w-full flex flex-col gap-6 md:gap-8" suppressHydrationWarning>
        {/* Pending */}
        {pendingPlans.length > 0 && (
          <section>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              Aguardando Aprovação
            </h3>
            <div className="flex flex-col gap-4">
              {pendingPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="bg-card border border-amber-500/20 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      {getPlanIcon(plan)}
                      <span className="font-bold text-lg">{plan.clientName}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">{plan.clientEmail}</span>
                    <span className="text-sm text-muted-foreground">{plan.clientWhatsapp}</span>
                    <span className={`mt-1 inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full border w-fit ${plan.planType === "simples"
                      ? "bg-blue-500/10 text-blue-500 border-blue-500/20"
                      : "bg-primary/10 text-primary border-primary/20"
                      }`}>
                      {getPlanLabel(plan, settings)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 w-full md:w-auto text-center bg-[#1B1B1B] md:bg-transparent p-3 md:p-0 rounded-xl">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold">
                        Mês
                      </span>
                      <span className="font-bold text-xs sm:text-sm">
                        {plan.month} {plan.year}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold">
                        Horário
                      </span>
                      <span className="font-bold text-xs sm:text-sm">{plan.fixedTime}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold">
                        Valor
                      </span>
                      <span className="font-bold text-xs sm:text-sm text-primary">
                        R$ {plan.price.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    <button
                      onClick={() => approvePlan(plan)}
                      className="flex-1 md:flex-none p-3 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-foreground rounded-lg transition-all flex items-center justify-center"
                      title="Aprovar"
                    >
                      <CheckCircle2 className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => rejectPlan(plan)}
                      className="flex-1 md:flex-none p-3 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground rounded-lg transition-all flex items-center justify-center"
                      title="Rejeitar"
                    >
                      <XCircle className="h-5 w-5" />
                    </button>
                    <a
                      href={`https://wa.me/55${plan.clientWhatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 md:flex-none p-3 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-foreground rounded-lg transition-all flex items-center justify-center"
                      title="WhatsApp"
                    >
                      <MessageCircle className="h-5 w-5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* All Plans */}
        <section>
          <h3 className="text-lg font-bold mb-4">Todos os Planos</h3>
          {otherPlans.length === 0 && pendingPlans.length === 0 ? (
            <div className="bg-card border border-border rounded-xl p-12 text-center text-muted-foreground">
              Nenhum plano mensal encontrado.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {otherPlans.map((plan) => {
                const status = statusConfig[plan.status]
                return (
                  <div
                    key={plan.id}
                    className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                        {plan.clientName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{plan.clientName}</span>
                          <span className="text-xs text-muted-foreground">
                            {plan.month} {plan.year} às {plan.fixedTime}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          {getPlanIcon(plan)}
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${plan.planType === "simples"
                            ? "bg-blue-500/10 text-blue-500 border-blue-500/20"
                            : "bg-primary/10 text-primary border-primary/20"
                            }`}>
                            {getPlanLabel(plan, settings)}
                          </span>
                          <span className="text-xs text-muted-foreground font-medium">
                            R$ {plan.price.toFixed(2).replace(".", ",")}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${status.bg} ${status.color}`}>
                      {status.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
