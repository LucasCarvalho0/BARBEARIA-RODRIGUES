"use client"

export const dynamic = "force-dynamic"

import { useEffect, useState } from "react"
import { Settings, Save, Store, Clock, Phone, MessageCircle, Instagram, MapPin, AlignLeft, Trash2, Zap, Plus, Calendar, Crown, Scissors, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DEFAULT_PLAN_TIERS } from "@/lib/store"
import type { PlanTierConfig } from "@/lib/types"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { getBusinessSettings, saveBusinessSettings } from "@/lib/store"
import { generateId } from "@/lib/utils"
import type { BusinessSettings, WorkingDay } from "@/lib/types"

const daysOfWeek = [
    "Domingo",
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado",
]

export default function AdminConfiguracoesPage() {
    const [settings, setSettings] = useState<BusinessSettings | null>(null)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        const load = async () => {
            const data = await getBusinessSettings()
            setSettings(data)
        }
        load()
    }, [])

    const handleSave = async () => {
        if (!settings) return
        setIsSaving(true)
        try {
            await saveBusinessSettings(settings)
            toast.success("Configurações salvas com sucesso!")
        } catch (error: any) {
            const errorMsg = error.message || (typeof error === 'string' ? error : JSON.stringify(error))
            toast.error(`Erro ao salvar: ${errorMsg}`)
            console.error("Save Settings Error:", error)
        } finally {
            setIsSaving(false)
        }
    }


    const updateProfile = (field: keyof BusinessSettings, value: string) => {
        if (!settings) return
        setSettings({ ...settings, [field]: value })
    }

    const updateWorkingDay = (dayIndex: number, updates: Partial<WorkingDay>) => {
        if (!settings) return
        setSettings({
            ...settings,
            workingHours: {
                ...settings.workingHours,
                [dayIndex]: { ...settings.workingHours[dayIndex], ...updates },
            },
        })
    }

    const updatePlanTier = (tier: "simples" | "completo", updates: Partial<PlanTierConfig>) => {
        if (!settings) return
        const currentTiers = settings.planTiers || DEFAULT_PLAN_TIERS
        setSettings({
            ...settings,
            planTiers: {
                ...currentTiers,
                [tier]: { ...currentTiers[tier], ...updates },
            },
        })
    }

    const updatePlanIncludes = (tier: "simples" | "completo", index: number, value: string) => {
        if (!settings) return
        const currentTiers = settings.planTiers || DEFAULT_PLAN_TIERS
        const newIncludes = [...currentTiers[tier].includes]
        newIncludes[index] = value
        updatePlanTier(tier, { includes: newIncludes })
    }

    const addPlanInclude = (tier: "simples" | "completo") => {
        if (!settings) return
        const currentTiers = settings.planTiers || DEFAULT_PLAN_TIERS
        updatePlanTier(tier, { includes: [...currentTiers[tier].includes, ""] })
    }

    const removePlanInclude = (tier: "simples" | "completo", index: number) => {
        if (!settings) return
        const currentTiers = settings.planTiers || DEFAULT_PLAN_TIERS
        const newIncludes = currentTiers[tier].includes.filter((_, i) => i !== index)
        updatePlanTier(tier, { includes: newIncludes })
    }

    if (!settings) return (
        <div className="p-8 flex items-center justify-center min-h-[400px]">
            <div className="animate-pulse text-primary font-bold">Carregando configurações...</div>
        </div>
    )

    return (
        <div suppressHydrationWarning className="flex-1 flex flex-col min-h-screen">
            <header className="px-4 md:px-8 py-4 border-b border-primary/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky top-0 bg-background/90 backdrop-blur-xl z-10" suppressHydrationWarning>
                <div>
                    <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
                        <Settings className="h-5 w-5 text-primary" />
                        Configurações
                    </h2>
                    <p className="text-xs md:text-sm text-muted-foreground">
                        Gerencie as informações da sua barbearia e horários de atendimento
                    </p>
                </div>
                <Button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="bg-primary text-primary-foreground font-bold w-full sm:w-auto"
                >
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? "Salvando..." : "Salvar Alterações"}
                </Button>
            </header>

            <div className="flex-1 p-4 md:p-8 custom-scrollbar" suppressHydrationWarning>
                <div className="max-w-4xl mx-auto space-y-8 pb-12" suppressHydrationWarning>
                    {/* Perfil Section */}
                    <section className="space-y-6" suppressHydrationWarning>
                        <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                            <Store className="h-5 w-5 text-primary" />
                            <h3 className="text-lg font-bold uppercase tracking-wider text-primary/80">Perfil da Barbearia</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" suppressHydrationWarning>
                            <div className="space-y-2">
                                <Label htmlFor="name" className="flex items-center gap-2">Nome Comercial</Label>
                                <Input
                                    id="name"
                                    value={settings.name}
                                    onChange={(e) => updateProfile("name", e.target.value)}
                                    placeholder="Nome da sua barbearia"
                                    className="bg-primary/5 border-primary/10"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="phone">Telefone</Label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="phone"
                                        value={settings.phone}
                                        onChange={(e) => updateProfile("phone", e.target.value)}
                                        placeholder="(11) 99999-9999"
                                        className="bg-primary/5 border-primary/10 pl-10"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="whatsapp">WhatsApp (Link Direto)</Label>
                                <div className="relative">
                                    <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="whatsapp"
                                        value={settings.whatsapp}
                                        onChange={(e) => updateProfile("whatsapp", e.target.value)}
                                        placeholder="(11) 99999-9999"
                                        className="bg-primary/5 border-primary/10 pl-10"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="instagram">Instagram (Login/Link)</Label>
                                <div className="relative">
                                    <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="instagram"
                                        value={settings.instagram || ""}
                                        onChange={(e) => updateProfile("instagram", e.target.value)}
                                        placeholder="@barbeariarodrigues"
                                        className="bg-primary/5 border-primary/10 pl-10"
                                    />
                                </div>
                            </div>

                            <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="pixKey">Chave PIX para Planos Mensais</Label>
                                <div className="relative">
                                    <Zap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="pixKey"
                                        value={settings.pixKey}
                                        onChange={(e) => updateProfile("pixKey" as any, e.target.value)}
                                        placeholder="E-mail, CPF ou Celular"
                                        className="bg-primary/5 border-primary/10 pl-10"
                                    />
                                </div>
                            </div>


                            <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="address" className="flex items-center gap-2">
                                    <MapPin className="h-4 w-4 text-primary" /> Endereço Completo
                                </Label>
                                <Input
                                    id="address"
                                    value={settings.address}
                                    onChange={(e) => updateProfile("address", e.target.value)}
                                    placeholder="Rua, Número, Bairro, Cidade - Estado"
                                    className="bg-primary/5 border-primary/10"
                                />
                            </div>

                            <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="description" className="flex items-center gap-2">
                                    <AlignLeft className="h-4 w-4 text-primary" /> Descrição Curta
                                </Label>
                                <Textarea
                                    id="description"
                                    value={settings.description}
                                    onChange={(e) => updateProfile("description", e.target.value)}
                                    placeholder="Uma breve apresentação para seus clientes"
                                    className="bg-primary/5 border-primary/10 min-h-[100px]"
                                />
                            </div>
                        </div>
                    </section>

                    {/* Planos Mensais Section */}
                    <section className="space-y-6" suppressHydrationWarning>
                        <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                            <Crown className="h-5 w-5 text-primary" />
                            <h3 className="text-lg font-bold uppercase tracking-wider text-primary/80">Planos Mensais</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" suppressHydrationWarning>
                            {/* Plano Simples */}
                            <div className="bg-card border border-blue-500/20 rounded-2xl p-6 space-y-4">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                                        <Scissors className="h-5 w-5 text-blue-500" />
                                    </div>
                                    <h4 className="font-bold text-lg">Plano 1 — Simples</h4>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Nome do Plano</Label>
                                    <Input
                                        value={(settings.planTiers || DEFAULT_PLAN_TIERS).simples.name}
                                        onChange={(e) => updatePlanTier("simples", { name: e.target.value })}
                                        className="bg-background border-primary/10 h-9"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Subtítulo</Label>
                                    <Input
                                        value={(settings.planTiers || DEFAULT_PLAN_TIERS).simples.subtitle}
                                        onChange={(e) => updatePlanTier("simples", { subtitle: e.target.value })}
                                        className="bg-background border-primary/10 h-9"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Valor (R$)</Label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">R$</span>
                                        <Input
                                            type="number"
                                            value={(settings.planTiers || DEFAULT_PLAN_TIERS).simples.price}
                                            onChange={(e) => updatePlanTier("simples", { price: Number(e.target.value) })}
                                            className="bg-background border-primary/10 h-9 pl-10"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">O que inclui</Label>
                                    <div className="space-y-2">
                                        {(settings.planTiers || DEFAULT_PLAN_TIERS).simples.includes.map((item, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <Input
                                                    value={item}
                                                    onChange={(e) => updatePlanIncludes("simples", idx, e.target.value)}
                                                    className="bg-background border-primary/10 h-8 text-sm flex-1"
                                                />
                                                <button
                                                    onClick={() => removePlanInclude("simples", idx)}
                                                    className="p-1 text-destructive hover:bg-destructive/10 rounded"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </div>
                                        ))}
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full h-8 text-xs border-dashed"
                                            onClick={() => addPlanInclude("simples")}
                                        >
                                            <Plus className="h-3 w-3 mr-1" /> Adicionar item
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            {/* Plano Completo */}
                            <div className="bg-card border border-primary/20 rounded-2xl p-6 space-y-4">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                        <Crown className="h-5 w-5 text-primary" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-lg">Plano 2 — Completo</h4>
                                        <span className="text-[10px] font-bold text-primary uppercase">Popular</span>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Nome do Plano</Label>
                                    <Input
                                        value={(settings.planTiers || DEFAULT_PLAN_TIERS).completo.name}
                                        onChange={(e) => updatePlanTier("completo", { name: e.target.value })}
                                        className="bg-background border-primary/10 h-9"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Subtítulo</Label>
                                    <Input
                                        value={(settings.planTiers || DEFAULT_PLAN_TIERS).completo.subtitle}
                                        onChange={(e) => updatePlanTier("completo", { subtitle: e.target.value })}
                                        className="bg-background border-primary/10 h-9"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Valor (R$)</Label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">R$</span>
                                        <Input
                                            type="number"
                                            value={(settings.planTiers || DEFAULT_PLAN_TIERS).completo.price}
                                            onChange={(e) => updatePlanTier("completo", { price: Number(e.target.value) })}
                                            className="bg-background border-primary/10 h-9 pl-10"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">O que inclui</Label>
                                    <div className="space-y-2">
                                        {(settings.planTiers || DEFAULT_PLAN_TIERS).completo.includes.map((item, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <Input
                                                    value={item}
                                                    onChange={(e) => updatePlanIncludes("completo", idx, e.target.value)}
                                                    className="bg-background border-primary/10 h-8 text-sm flex-1"
                                                />
                                                <button
                                                    onClick={() => removePlanInclude("completo", idx)}
                                                    className="p-1 text-destructive hover:bg-destructive/10 rounded"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </div>
                                        ))}
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full h-8 text-xs border-dashed"
                                            onClick={() => addPlanInclude("completo")}
                                        >
                                            <Plus className="h-3 w-3 mr-1" /> Adicionar item
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Datas Especiais Section */}
                    <section className="space-y-6" suppressHydrationWarning>
                        <div className="flex items-center justify-between pb-2 border-b border-primary/10">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-5 w-5 text-primary" />
                                <h3 className="text-lg font-bold uppercase tracking-wider text-primary/80">Datas Especiais / Feriados</h3>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                className="border-primary/20 text-primary hover:bg-primary/5 h-8 font-bold"
                                onClick={() => {
                                    const newDate = {
                                        id: generateId(),
                                        date: new Date().toISOString().split('T')[0],
                                        name: "Novo Feriado",
                                        isOpen: false,
                                        start: "09:00",
                                        end: "14:00"
                                    }
                                    setSettings({
                                        ...settings,
                                        specialDates: [...(settings.specialDates || []), newDate]
                                    })
                                }}
                            >
                                <Plus className="h-3 w-3 mr-1" /> Add Data
                            </Button>
                        </div>

                        <div className="space-y-4">
                            {settings.specialDates?.length === 0 ? (
                                <div className="p-8 text-center bg-primary/5 rounded-2xl border border-dashed border-primary/20 text-muted-foreground text-sm">
                                    Nenhuma data especial configurada.
                                </div>
                            ) : (
                                settings.specialDates?.map((sd, idx) => (
                                    <div key={sd.id} className="bg-card border border-primary/10 rounded-xl p-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                                            <div className="flex-1 w-full space-y-2">
                                                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Descrição</Label>
                                                <Input
                                                    value={sd.name}
                                                    onChange={(e) => {
                                                        const newDates = [...settings.specialDates]
                                                        newDates[idx].name = e.target.value
                                                        setSettings({ ...settings, specialDates: newDates })
                                                    }}
                                                    placeholder="Ex: Natal, Reforma, etc."
                                                    className="bg-background border-primary/10 h-9"
                                                />
                                            </div>
                                            <div className="w-full sm:w-48 space-y-2">
                                                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Data</Label>
                                                <Input
                                                    type="date"
                                                    value={sd.date}
                                                    onChange={(e) => {
                                                        const newDates = [...settings.specialDates]
                                                        newDates[idx].date = e.target.value
                                                        setSettings({ ...settings, specialDates: newDates })
                                                    }}
                                                    className="bg-background border-primary/10 h-9"
                                                />
                                            </div>
                                            <div className="flex items-center gap-3 pt-6">
                                                <Switch
                                                    checked={sd.isOpen}
                                                    onCheckedChange={(checked) => {
                                                        const newDates = [...settings.specialDates]
                                                        newDates[idx].isOpen = checked
                                                        setSettings({ ...settings, specialDates: newDates })
                                                    }}
                                                />
                                                <span className={`text-xs font-bold uppercase ${sd.isOpen ? "text-primary" : "text-muted-foreground"}`}>
                                                    {sd.isOpen ? "Aberto" : "Fechado"}
                                                </span>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="mt-6 text-destructive hover:bg-destructive/10"
                                                onClick={() => {
                                                    const newDates = settings.specialDates.filter(d => d.id !== sd.id)
                                                    setSettings({ ...settings, specialDates: newDates })
                                                }}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>

                                        {sd.isOpen && (
                                            <div className="flex flex-wrap items-center gap-4 p-3 bg-primary/5 rounded-lg border border-primary/10 animate-in zoom-in-95 duration-200">
                                                <div className="flex items-center gap-2">
                                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Das</Label>
                                                    <Input
                                                        type="time"
                                                        value={sd.start}
                                                        onChange={(e) => {
                                                            const newDates = [...settings.specialDates]
                                                            newDates[idx].start = e.target.value
                                                            setSettings({ ...settings, specialDates: newDates })
                                                        }}
                                                        className="bg-background border-primary/10 h-8 w-28 text-xs"
                                                    />
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Até</Label>
                                                    <Input
                                                        type="time"
                                                        value={sd.end}
                                                        onChange={(e) => {
                                                            const newDates = [...settings.specialDates]
                                                            newDates[idx].end = e.target.value
                                                            setSettings({ ...settings, specialDates: newDates })
                                                        }}
                                                        className="bg-background border-primary/10 h-8 w-28 text-xs"
                                                    />
                                                </div>
                                                <p className="text-[10px] text-muted-foreground italic ml-auto">Estes horários substituem o padrão desta data.</p>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </section>

                    {/* Horários Section */}
                    <section className="space-y-6" suppressHydrationWarning>
                        <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                            <Clock className="h-5 w-5 text-primary" />
                            <h3 className="text-lg font-bold uppercase tracking-wider text-primary/80">Horários de Funcionamento</h3>
                        </div>

                        <div className="bg-card border border-primary/10 rounded-2xl overflow-hidden shadow-sm" suppressHydrationWarning>
                            <div className="divide-y divide-primary/5">
                                {daysOfWeek.map((dayName, idx) => {
                                    const dayConfig = settings.workingHours[idx]
                                    return (
                                        <div key={dayName} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-primary/5 transition-colors">
                                            <div className="flex items-center gap-4 min-w-[140px]">
                                                <Switch
                                                    checked={dayConfig.isOpen}
                                                    onCheckedChange={(checked) => updateWorkingDay(idx, { isOpen: checked })}
                                                />
                                                <span className={`font-bold text-sm ${dayConfig.isOpen ? "text-primary" : "text-muted-foreground line-through"}`}>
                                                    {dayName}
                                                </span>
                                            </div>

                                            {dayConfig.isOpen ? (
                                                <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-300">
                                                    <Input
                                                        type="time"
                                                        value={dayConfig.start}
                                                        onChange={(e) => updateWorkingDay(idx, { start: e.target.value })}
                                                        className="bg-background border-primary/10 h-9 w-32 text-xs"
                                                    />
                                                    <span className="text-muted-foreground text-xs font-bold uppercase">até</span>
                                                    <Input
                                                        type="time"
                                                        value={dayConfig.end}
                                                        onChange={(e) => updateWorkingDay(idx, { end: e.target.value })}
                                                        className="bg-background border-primary/10 h-9 w-32 text-xs"
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground font-medium uppercase tracking-tighter">Estabelecimento Fechado</span>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
