"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { User as UserIcon, Mail, Phone, Crown, CalendarDays, LogOut, Scissors, MessageCircle, Lock, Eye, EyeOff, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ClientHeader } from "@/components/client/client-header"
import { ClientBottomNav } from "@/components/client/client-bottom-nav"
import { syncCurrentUser, setCurrentUser, getBusinessSettings, getVipPlans, updateUserProfile } from "@/lib/store"
import { signOut } from "@/lib/auth-client"
import { toast } from "sonner"
import type { User, BusinessSettings, VipPlan } from "@/lib/types"

export default function ClientProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [activeVip, setActiveVip] = useState<VipPlan | null>(null)
  const [mounted, setMounted] = useState(false)

  // Seção de alteração de senha
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmNewPassword, setConfirmNewPassword] = useState("")
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)
  const [hasPassword, setHasPassword] = useState(true)

  // Seção de atualização do WhatsApp
  const [whatsappInput, setWhatsappInput] = useState("")
  const [phoneLoading, setPhoneLoading] = useState(false)

  const isGoogleOnly = !hasPassword

  useEffect(() => {
    const load = async () => {
      const current = await syncCurrentUser()
      if (!current) {
        router.push("/login")
        return
      }
      setUser(current)
      setWhatsappInput(current.whatsapp || "")
      const [biz, plans, passwordStatus] = await Promise.all([
        getBusinessSettings(), getVipPlans(),
        fetch("/api/users/me/password", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).catch(() => null),
      ])
      setSettings(biz)
      setActiveVip(plans.find((p) => p.clientEmail === current.email && p.status === "active") || null)
      if (passwordStatus) setHasPassword(Boolean(passwordStatus.hasPassword))
      setMounted(true)
    }
    load()
  }, [router])

  const formatWhatsApp = (value: string) => {
    const digits = value.replace(/\D/g, "")
    if (digits.length <= 2) return digits
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`
  }

  const handleSaveWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    const digits = whatsappInput.replace(/\D/g, "")
    if (digits.length < 10) {
      toast.error("Informe um número de WhatsApp válido com DDD (mínimo 10 dígitos)")
      return
    }

    setPhoneLoading(true)
    try {
      const updated = await updateUserProfile(user.id, { whatsapp: whatsappInput.trim() })
      setUser((prev) => (prev ? { ...prev, whatsapp: updated.whatsapp } : prev))
      toast.success("WhatsApp salvo com sucesso!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar WhatsApp. Tente novamente.")
    } finally {
      setPhoneLoading(false)
    }
  }

  const handleLogout = async () => {
    setCurrentUser(null)
    try {
      await signOut()
    } catch {}
    router.push("/login")
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPassword || !confirmNewPassword) {
      toast.error("Preencha os campos de senha")
      return
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("As senhas não coincidem")
      return
    }
    if (newPassword.length < 8) {
      toast.error("A nova senha deve ter pelo menos 8 caracteres")
      return
    }

    setPwLoading(true)
    try {
      if (!isGoogleOnly && !currentPassword) {
        toast.error("Informe a senha atual")
        return
      }
      const response = await fetch("/api/users/me/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword, ...(isGoogleOnly ? {} : { currentPassword }) }),
      })
      const result = await response.json()
      if (!response.ok) {
        toast.error(result.error || "Erro ao alterar senha")
        return
      }
      setHasPassword(true)
      toast.success(isGoogleOnly ? "Senha criada. Agora você também pode entrar com e-mail e senha." : "Senha alterada com sucesso!")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmNewPassword("")
    } catch {
      toast.error("Erro ao alterar senha. Tente novamente.")
    } finally {
      setPwLoading(false)
    }
  }

  if (!mounted || !user) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const initials = user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
  const rawPhone = (settings?.whatsapp || settings?.phone || "24998597539").replace(/\D/g, "")
  const barberPhone = rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-28 md:pb-12">
      <ClientHeader />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 flex flex-col gap-6 animate-fade-up">
        {/* Avatar + Nome */}
        <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FFD500] text-[#050505] font-black text-xl flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold truncate">{user.name}</h2>
            <p className="text-xs text-[#A5A5A5]">Cliente Barbearia Rodrigues</p>
            {activeVip && (
              <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full bg-[#FFD500]/15 text-[#FFD500] text-[10px] font-bold uppercase">
                <Crown className="h-3 w-3" /> Plano Ativo ({activeVip.month})
              </span>
            )}
          </div>
        </div>

        {/* Meus Dados & WhatsApp */}
        <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">Meus Dados</h3>
            {!user.whatsapp && (
              <span className="text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                WhatsApp Obrigatório
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-sm">
            <UserIcon className="h-4 w-4 text-[#FFD500] shrink-0" />
            <span className="truncate">{user.name}</span>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <Mail className="h-4 w-4 text-[#FFD500] shrink-0" />
            <span className="truncate">{user.email}</span>
          </div>

          <form onSubmit={handleSaveWhatsApp} className="pt-3 border-t border-[#242424] flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="whatsapp-input" className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#FFD500]" />
                  WhatsApp
                </Label>
                <span className="text-[11px] text-[#A5A5A5]">Para confirmação de agendamentos</span>
              </div>
              <div className="relative">
                <Input
                  id="whatsapp-input"
                  type="tel"
                  placeholder="(24) 99999-9999"
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(formatWhatsApp(e.target.value))}
                  maxLength={15}
                  className="h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={phoneLoading}
              className="w-full h-11 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold text-sm uppercase tracking-wider btn-yellow-glow"
            >
              {phoneLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-[#050505] border-t-transparent rounded-full animate-spin" />
                  Salvando...
                </span>
              ) : user.whatsapp ? "Atualizar WhatsApp" : "Salvar WhatsApp"}
            </Button>
          </form>
        </div>

        {/* Segurança e Senha */}
        <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="h-5 w-5 text-[#FFD500]" />
            <h3 className="text-sm font-bold uppercase tracking-wider">Segurança e Senha</h3>
          </div>

          {isGoogleOnly && (
            <div className="mb-4 p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs">
              Sua conta foi criada com Google. Você pode definir uma senha abaixo.
            </div>
          )}

          <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
            {!isGoogleOnly && (
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                  Senha Atual
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                  <Input
                    type={showCurrent ? "text" : "password"}
                    placeholder="Sua senha atual"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="pl-10 pr-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
                  />
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white">
                    {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                Nova Senha
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                <Input
                  type={showNew ? "text" : "password"}
                  placeholder="Mínimo 8 caracteres"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
                />
                <button type="button" onClick={() => setShowNew(!showNew)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white">
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                Confirmar Nova Senha
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                <Input
                  type={showConfirm ? "text" : "password"}
                  placeholder="Repita a nova senha"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
                />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white">
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={pwLoading}
              className="w-full h-11 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold text-sm uppercase tracking-wider btn-yellow-glow">
              {pwLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-[#050505] border-t-transparent rounded-full animate-spin" />
                  Alterando...
                </span>
              ) : "Alterar Senha"}
            </Button>
          </form>
        </div>

        {/* Ações Rápidas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link href="/meus-agendamentos"
            className="bg-[#111111] border border-[#242424] hover:border-[#FFD500]/60 rounded-2xl p-4 flex items-center gap-3 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-[#1B1B1B] flex items-center justify-center text-[#FFD500]">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Agendamentos</p>
              <p className="text-xs text-[#A5A5A5]">Ver reservas e histórico</p>
            </div>
          </Link>

          <Link href="/vip"
            className="bg-[#111111] border border-[#242424] hover:border-[#FFD500]/60 rounded-2xl p-4 flex items-center gap-3 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-[#1B1B1B] flex items-center justify-center text-[#FFD500]">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Planos Mensais</p>
              <p className="text-xs text-[#A5A5A5]">Simples & VIP aos sábados</p>
            </div>
          </Link>

          <Link href="/agendar"
            className="bg-[#111111] border border-[#242424] hover:border-[#FFD500]/60 rounded-2xl p-4 flex items-center gap-3 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-[#1B1B1B] flex items-center justify-center text-[#FFD500]">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Novo Corte</p>
              <p className="text-xs text-[#A5A5A5]">Escolher serviço e horário</p>
            </div>
          </Link>

          <a href={`https://wa.me/${barberPhone}`} target="_blank" rel="noopener noreferrer"
            className="bg-[#111111] border border-[#242424] hover:border-green-500/60 rounded-2xl p-4 flex items-center gap-3 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-green-500/15 flex items-center justify-center text-green-400">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm">WhatsApp</p>
              <p className="text-xs text-[#A5A5A5]">Falar com a barbearia</p>
            </div>
          </a>
        </div>

        <Button onClick={handleLogout} variant="outline"
          className="w-full h-12 rounded-2xl border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 font-bold">
          <LogOut className="h-4 w-4 mr-2" />
          Sair da Conta
        </Button>
      </main>

      <ClientBottomNav />
    </div>
  )
}
