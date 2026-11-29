"use client"

import { useCallback, useEffect, useState } from "react"
import { Gift, RefreshCw, Scissors, CalendarDays, Clock, CircleCheck, Clock3 } from "lucide-react"

type Reward = { date: string; time: string; status: string; services: unknown }
type Client = { name: string; email: string; completedCuts: number; earnedRewards: number; usedRewards: number; availableRewards: number; rewards: Reward[] }
type Campaign = { active: boolean; startsLater: boolean; startDate: string; endDate: string; cutGoal: number; eligibleClients: Client[] }

const statusName: Record<string, string> = { pending: "Aguardando confirmação", confirmed: "Confirmado", completed: "Concluído", cancelled: "Cancelado" }
const dateLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })

export default function ChristmasPromotionAdminPage() {
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError("")
    try {
      const response = await fetch("/api/admin/promotions/christmas-2026", { cache: "no-store" })
      if (!response.ok) throw new Error("Não foi possível carregar os dados do especial.")
      setCampaign(await response.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar o especial.")
    } finally { if (!silent) setLoading(false) }
  }, [])
  useEffect(() => {
    void load()
    const refresh = window.setInterval(() => void load(true), 30000)
    return () => window.clearInterval(refresh)
  }, [load])

  return <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-widest font-bold text-red-300">Campanha · Dezembro 2026 · {campaign?.active ? "Em andamento" : campaign?.startsLater ? "Começa em 1º de dezembro" : "Encerrada"}</p>
        <h1 className="text-2xl sm:text-3xl font-black mt-1">Especial de Natal</h1>
        <p className="text-sm text-[#A5A5A5] mt-1">A cada 10 cortes concluídos, o cliente ganha um corte grátis.</p>
      </div>
      <button onClick={() => void load()} disabled={loading} className="h-10 px-4 rounded-xl border border-[#333] bg-[#111] text-sm font-bold flex items-center justify-center gap-2 hover:border-red-400/60 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar</button>
    </header>

    <section className="rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-950/60 to-[#111] p-4 sm:p-6 flex items-start gap-4">
      <div className="w-12 h-12 rounded-xl bg-red-500/15 text-red-300 flex items-center justify-center shrink-0"><Gift className="h-6 w-6" /></div>
      <div><h2 className="font-extrabold">Período da campanha</h2><p className="text-sm text-[#CCC] mt-1">{campaign ? `${dateLabel(campaign.startDate)} a ${dateLabel(campaign.endDate)}` : "1 a 31 de dezembro de 2026"}</p><p className="text-xs text-[#999] mt-2">A contagem começa em 1º de dezembro. Cada agendamento de corte só soma quando o barbeiro marca como concluído; pendentes e cancelados não contam. O resgate também aparece em Agendamentos.</p>{campaign && !campaign.active && <p className="text-xs text-red-200 mt-2">{campaign.startsLater ? "A campanha ainda não começou. Os cortes passam a contar em 1º de dezembro." : "Campanha encerrada: os agendamentos continuam normalmente, mas novos prêmios não podem ser resgatados."}</p>}</div>
    </section>

    {error && <div role="alert" className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-sm text-red-200">{error}</div>}
    {loading ? <div className="py-16 text-center text-sm text-[#999]">Carregando participantes…</div> : campaign && campaign.eligibleClients.length === 0 ? <div className="rounded-2xl border border-[#242424] bg-[#111] p-8 text-center"><Gift className="h-8 w-8 text-red-300 mx-auto mb-3"/><p className="font-bold">Nenhum corte concluído nesta campanha ainda</p><p className="text-sm text-[#999] mt-1">Cada cliente aparecerá aqui assim que o primeiro corte de dezembro for marcado como concluído.</p></div> : <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {campaign?.eligibleClients.map((client) => <article key={client.email} className="rounded-2xl border border-[#242424] bg-[#111] p-4 sm:p-5 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0"><h2 className="font-extrabold text-lg truncate">{client.name}</h2><p className="text-xs text-[#999] break-all">{client.email}</p></div>
          <div className="flex gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-full bg-[#202020] text-xs font-bold flex items-center gap-1"><Scissors className="h-3.5 w-3.5"/>{client.completedCuts} cortes</span>
            {client.availableRewards > 0 && <span className="px-2.5 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-200 text-xs font-extrabold">{client.availableRewards} grátis para resgatar</span>}
          </div>
        </div>
        <div className="mt-4 h-2 rounded-full bg-[#242424] overflow-hidden"><div className="h-full rounded-full bg-red-400" style={{ width: `${Math.min(100, client.completedCuts % (campaign?.cutGoal || 10) / (campaign?.cutGoal || 10) * 100)}%` }}/></div>
        <p className="text-xs text-[#999] mt-1.5">{client.availableRewards > 0 ? `${client.availableRewards} corte(s) grátis disponível(is)` : `${client.completedCuts % (campaign?.cutGoal || 10)} de ${campaign?.cutGoal} para o próximo corte grátis`} · {client.usedRewards} resgatado(s)</p>
        {client.rewards.length > 0 && <div className="mt-4 pt-4 border-t border-[#242424] space-y-2">
          <h3 className="text-xs uppercase tracking-wider text-[#999] font-bold">Agendamentos do prêmio</h3>
          {client.rewards.map((reward, index) => <div key={`${reward.date}-${reward.time}-${index}`} className="rounded-xl bg-[#191919] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <div><p className="font-bold flex items-center gap-2"><CalendarDays className="h-4 w-4 text-red-300"/>{dateLabel(reward.date)}</p><p className="text-xs text-[#999] mt-1 flex items-center gap-1"><Clock className="h-3 w-3"/>{reward.time}</p></div>
            <span className="text-xs font-semibold flex items-center gap-1 text-[#CCC]">{reward.status === "completed" ? <CircleCheck className="h-4 w-4 text-emerald-400"/> : <Clock3 className="h-4 w-4 text-amber-300"/>}{statusName[reward.status] || reward.status}</span>
          </div>)}
        </div>}
      </article>)}
    </div>}
  </div>
}
