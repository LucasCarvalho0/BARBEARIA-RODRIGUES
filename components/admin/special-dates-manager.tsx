"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Plus, Save, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { getBusinessSettings, saveBusinessSettings } from "@/lib/store"
import { generateId } from "@/lib/utils"
import type { BusinessSettings, SpecialDate } from "@/lib/types"

const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
const isPastDate = (date: Date) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}
const hourOptions = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`)

function HourSelector({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  const [expanded, setExpanded] = useState(false)

  return <div className="space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    <button id={id} type="button" aria-expanded={expanded} onClick={() => setExpanded((current) => !current)} className="flex w-full items-center justify-between rounded-md border bg-background px-3 py-2 text-sm font-medium">
      <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" />{value}</span>
      <span className="text-xs text-muted-foreground">{expanded ? "Fechar opções" : "Escolher horário"}</span>
    </button>
    {expanded && <div className="grid max-h-52 grid-cols-4 gap-1.5 overflow-y-auto rounded-lg border bg-background p-2 sm:grid-cols-6">
      {hourOptions.map((hour) => {
        const selected = value === hour
        return <button key={hour} type="button" aria-pressed={selected} onClick={() => { onChange(hour); setExpanded(false) }} className={`flex items-center justify-center gap-1 rounded-md border px-1 py-2 text-xs font-semibold transition-colors ${selected ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-red-500/20 bg-red-500/5 text-red-600 hover:bg-red-500/10 dark:text-red-400"}`}>
          {selected ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}{hour}
        </button>
      })}
    </div>}
  </div>
}

export function SpecialDatesManager() {
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [savedDates, setSavedDates] = useState<SpecialDate[]>([])
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    const business = await getBusinessSettings()
    setSettings(business)
    setSavedDates(business.specialDates || [])
  }, [])

  useEffect(() => { void load() }, [load])

  const monthCells = useMemo(() => {
    const year = month.getFullYear()
    const monthIndex = month.getMonth()
    const cells: (Date | null)[] = Array.from({ length: new Date(year, monthIndex, 1).getDay() }, () => null)
    for (let day = 1; day <= new Date(year, monthIndex + 1, 0).getDate(); day++) cells.push(new Date(year, monthIndex, day))
    while (cells.length % 7) cells.push(null)
    return cells
  }, [month])

  const selected = settings?.specialDates?.find((item) => item.date === selectedDate) || null

  const selectDate = (date: Date) => {
    if (!settings) return
    const key = dateKey(date)
    setSelectedDate(key)
    if (settings.specialDates.some((item) => item.date === key)) return
    const weekly = settings.workingHours[date.getDay()]
    const exception: SpecialDate = {
      id: generateId(), date: key, name: "Exceção de horário",
      isOpen: weekly?.isOpen ?? false,
      start: weekly?.start ?? "09:00",
      end: weekly?.end ?? "15:00",
    }
    setSettings({ ...settings, specialDates: [...settings.specialDates, exception] })
  }

  const updateSelected = (updates: Partial<SpecialDate>) => {
    if (!settings || !selectedDate) return
    setSettings({
      ...settings,
      specialDates: settings.specialDates.map((item) => item.date === selectedDate ? { ...item, ...updates } : item),
    })
  }

  const handleSave = async () => {
    if (!settings) return
    setSaving(true)
    try {
      await saveBusinessSettings(settings)
      setSavedDates(settings.specialDates)
      toast.success("Exceções de datas salvas. O calendário dos clientes foi atualizado.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar as datas.")
    } finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!settings || !selected) return
    const nextSettings = { ...settings, specialDates: settings.specialDates.filter((item) => item.id !== selected.id) }
    const wasSaved = savedDates.some((item) => item.id === selected.id)
    setDeleting(true)
    try {
      if (wasSaved) await saveBusinessSettings(nextSettings)
      setSettings(nextSettings)
      setSavedDates(nextSettings.specialDates)
      setSelectedDate(null)
      toast.success(wasSaved ? "Exceção excluída permanentemente." : "Exceção removida.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir a exceção.")
    } finally { setDeleting(false) }
  }

  if (!settings) return <div className="p-8 text-center text-sm text-muted-foreground">Carregando horários...</div>

  return <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-widest font-bold text-primary">Agenda</p>
        <h1 className="text-2xl sm:text-3xl font-black mt-1">Datas especiais e feriados</h1>
        <p className="text-sm text-muted-foreground mt-1">Abra, feche ou ajuste o horário de uma data sem alterar os outros dias da semana.</p>
      </div>
      <Button onClick={handleSave} disabled={saving} className="gap-2"><Save className="h-4 w-4" />{saving ? "Salvando..." : "Salvar alterações"}</Button>
    </header>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
      <section className="rounded-2xl border border-primary/10 bg-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="font-bold">Selecione o mês e o dia</h2><p className="text-xs text-muted-foreground mt-1">Dias marcados têm uma exceção configurada.</p></div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="icon" aria-label="Mês anterior" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
            <Button type="button" variant="outline" size="icon" aria-label="Próximo mês" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="text-center font-bold capitalize">{month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</div>
        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => <div key={day} className="py-1 text-center text-[10px] font-bold text-muted-foreground">{day}</div>)}
          {monthCells.map((date, index) => {
            if (!date) return <div key={`empty-${index}`} />
            const key = dateKey(date)
            const past = isPastDate(date)
            const exception = settings.specialDates.find((item) => item.date === key)
            const weeklyOpen = Boolean(settings.workingHours[date.getDay()]?.isOpen)
            const open = exception ? exception.isOpen : weeklyOpen
            const active = selectedDate === key
            return <button key={key} type="button" disabled={past} onClick={() => selectDate(date)}
              aria-label={`${date.toLocaleDateString("pt-BR")}, ${exception ? (open ? "exceção aberta" : "exceção fechada") : (open ? "segue horário semanal aberto" : "segue horário semanal fechado")}`}
              className={`aspect-square rounded-xl border text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${active ? "border-primary bg-primary text-primary-foreground" : exception ? (open ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300" : "border-red-500/40 bg-red-500/10 text-red-300") : "border-border bg-background hover:border-primary/50"}`}>{date.getDate()}</button>
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Exceção aberta</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-400" /> Exceção fechada</span>
          <span>Sem marca: segue horário semanal</span>
        </div>
      </section>

      {selected ? <section className="rounded-2xl border border-primary/20 bg-card p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="font-bold">{new Date(`${selected.date}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h2><p className="text-xs text-muted-foreground mt-1">A alteração vale somente nesta data.</p></div>
          <CalendarDays className="h-5 w-5 text-primary shrink-0" />
        </div>
        <div className="space-y-1.5"><Label htmlFor="exception-name">Descrição</Label><Input id="exception-name" value={selected.name} onChange={(event) => updateSelected({ name: event.target.value })} placeholder="Ex.: Feriado, horário reduzido" /></div>
        <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
          <Label htmlFor="exception-open" className="font-bold">{selected.isOpen ? "Aberto nesta data" : "Bloqueado / fechado nesta data"}</Label>
          <Switch id="exception-open" checked={selected.isOpen} onCheckedChange={(isOpen) => updateSelected({ isOpen })} />
        </div>
        {selected.isOpen && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <HourSelector id="exception-start" label="Abre às" value={selected.start} onChange={(start) => updateSelected({ start })} />
          <HourSelector id="exception-end" label="Fecha às" value={selected.end} onChange={(end) => updateSelected({ end })} />
          <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-xl border p-3">
            <div><Label htmlFor="exception-lunch" className="font-bold">Pausa para almoço</Label><p className="text-xs text-muted-foreground mt-1">Os horários dentro desse intervalo não aparecerão para agendamento.</p></div>
            <Switch id="exception-lunch" checked={Boolean(selected.lunchStart && selected.lunchEnd)} onCheckedChange={(enabled) => updateSelected(enabled ? { lunchStart: "12:00", lunchEnd: "13:00" } : { lunchStart: undefined, lunchEnd: undefined })} />
          </div>
          {selected.lunchStart && selected.lunchEnd && <>
            <HourSelector id="exception-lunch-start" label="Início do almoço" value={selected.lunchStart} onChange={(lunchStart) => updateSelected({ lunchStart })} />
            <HourSelector id="exception-lunch-end" label="Fim do almoço / retorno" value={selected.lunchEnd} onChange={(lunchEnd) => updateSelected({ lunchEnd })} />
          </>}
        </div>}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={handleDelete} disabled={deleting || saving} className="text-destructive hover:bg-destructive/10 gap-2"><Trash2 className="h-4 w-4" />{deleting ? "Excluindo..." : "Excluir exceção"}</Button>
          <Button type="button" onClick={handleSave} disabled={saving || deleting} className="gap-2"><Save className="h-4 w-4" />{saving ? "Salvando..." : "Salvar esta data"}</Button>
        </div>
      </section> : <section className="rounded-2xl border border-dashed border-primary/20 min-h-48 p-6 flex flex-col items-center justify-center text-center gap-3 text-muted-foreground">
        <Plus className="h-6 w-6 text-primary" /><p className="text-sm">Clique em uma data para criar uma exceção. Você poderá bloquear o dia ou definir um horário diferente.</p>
      </section>}
    </div>

    <section className="rounded-xl border border-primary/10 bg-primary/5 p-4 text-sm text-muted-foreground">
      <strong className="text-foreground">Como funciona:</strong> os horários em Configurações são o padrão semanal. Uma exceção neste calendário substitui o padrão apenas para a data selecionada. O cliente verá a mudança na agenda após salvar.
    </section>
  </div>
}
