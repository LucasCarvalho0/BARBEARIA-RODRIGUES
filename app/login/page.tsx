"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import {
  Scissors,
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  KeyRound,
  MessageCircle,
  MapPin,
  Instagram,
  Phone,
  Clock,
  ExternalLink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import {
  loginUser,
  setCurrentUser,
  getCurrentUser,
  getRememberedEmail,
  setRememberedEmail,
  getBusinessSettings,
} from "@/lib/store"
import type { BusinessSettings } from "@/lib/types"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [forgotEmail, setForgotEmail] = useState("")
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    const user = getCurrentUser()
    if (user) {
      router.push(user.role === "admin" ? "/admin" : "/inicio")
      return
    }
    const remembered = getRememberedEmail()
    if (remembered) {
      setEmail(remembered)
      setForgotEmail(remembered)
    }
    getBusinessSettings().then(setSettings)
  }, [router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    if (!email || !password) {
      toast.error("Preencha todos os campos")
      setLoading(false)
      return
    }

    try {
      const user = await loginUser(email.trim(), password.trim())
      if (rememberMe) setRememberedEmail(email)
      setCurrentUser(user)
      toast.success(`Bem-vindo, ${user!.name}!`)
      router.push(user!.role === "admin" ? "/admin" : "/inicio")
    } catch (error: any) {
      toast.error(error.message || "E-mail ou senha incorretos")
    } finally {
      setLoading(false)
    }
  }

  const rawPhone = (settings?.whatsapp || settings?.phone || "24998597539").replace(/\D/g, "")
  const whatsappNumber = rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`

  const instagramHandle = settings?.instagram || "@barbeariarodrigues"
  const instagramUrl = instagramHandle.startsWith("http")
    ? instagramHandle
    : `https://instagram.com/${instagramHandle.replace(/^@/, "")}`

  const mapsUrl = settings?.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`
    : "https://maps.google.com"

  const handleForgotWhatsApp = () => {
    const msg = encodeURIComponent(
      `Olá! Preciso recuperar a senha da minha conta na ${settings?.name || "Barbearia Rodrigues"}.\nMeu e-mail: ${forgotEmail || "não informado"}`
    )
    window.open(`https://wa.me/${whatsappNumber}?text=${msg}`, "_blank")
    setForgotOpen(false)
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col lg:flex-row" suppressHydrationWarning>
      {/* Left Visual Panel (Desktop) + Top Hero Banner (Mobile) */}
      <div className="relative lg:w-1/2 h-44 sm:h-56 lg:h-auto lg:min-h-screen overflow-hidden shrink-0">
        <Image
          src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?q=80&w=1600&auto=format&fit=crop"
          alt="Barbearia Rodrigues"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#050505] via-[#050505]/70 to-[#050505]/30" />

        <div className="relative z-10 h-full p-6 lg:p-12 flex flex-col justify-between">
          <div className="flex items-center gap-2.5 w-fit">
            <div className="w-10 h-10 bg-[#FFD500] rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(255,213,0,0.3)]">
              <Scissors className="h-5 w-5 text-[#050505]" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight uppercase block leading-none">
                {settings?.name?.split(" ")[0] || "Barbearia"}{" "}
                <span className="text-[#FFD500]">
                  {settings?.name?.split(" ").slice(1).join(" ") || "Rodrigues"}
                </span>
              </span>
              <span className="text-[10px] text-[#A5A5A5] tracking-widest uppercase">Desde 2017</span>
            </div>
          </div>

          <div className="hidden lg:block max-w-md animate-fade-up">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFD500]/15 border border-[#FFD500]/30 text-[#FFD500] text-xs font-bold uppercase tracking-wider mb-4">
              Agendamento Online
            </span>
            <h2 className="text-4xl font-extrabold leading-tight mb-3">
              Faça login e agende seu horário aos sábados.
            </h2>
            <p className="text-[#A5A5A5] text-sm leading-relaxed">
              Escolha seus serviços ou assine o plano mensal VIP com rapidez e praticidade.
            </p>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 lg:p-12 gap-4">
        <div className="w-full max-w-md animate-fade-up space-y-4" suppressHydrationWarning>
          <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-1">
                Entrar na Barbearia
              </h1>
              <p className="text-sm text-[#A5A5A5]">
                Acesse sua conta para fazer seu agendamento
              </p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                  E-mail
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 rounded-xl bg-[#1B1B1B] border-[#242424] text-white placeholder:text-[#A5A5A5]/60 focus:border-[#FFD500] focus:ring-[#FFD500]/20"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                    Senha
                  </Label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-xs font-semibold text-[#FFD500] hover:underline"
                  >
                    Esqueci a senha
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-11 h-12 rounded-xl bg-[#1B1B1B] border-[#242424] text-white placeholder:text-[#A5A5A5]/60 focus:border-[#FFD500] focus:ring-[#FFD500]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white transition-colors"
                    aria-label={showPassword ? "Esconder senha" : "Mostrar senha"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label htmlFor="remember" className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#242424] bg-[#1B1B1B] accent-[#FFD500]"
                />
                <span className="text-sm text-[#A5A5A5]">Lembrar meu e-mail</span>
              </label>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold text-sm uppercase tracking-wider btn-yellow-glow mt-1"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-[#050505] border-t-transparent rounded-full animate-spin" />
                    Entrando...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Entrar <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>

            <div className="mt-5 pt-5 border-t border-[#242424] text-center">
              <p className="text-sm text-[#A5A5A5]">
                Ainda não tem conta?{" "}
                <Link href="/cadastro" className="text-[#FFD500] font-bold hover:underline">
                  Cadastre-se agora
                </Link>
              </p>
            </div>
          </div>

          {/* Localização & Contato Button / Card */}
          <div className="bg-[#111111] border border-[#242424] rounded-3xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#FFD500]" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                  Localização & Contato
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="text-xs font-bold text-[#FFD500] hover:underline flex items-center gap-1"
              >
                Ver detalhes <ExternalLink className="h-3 w-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#1B1B1B] border border-[#242424] hover:border-[#FFD500]/60 transition-colors"
              >
                <Instagram className="h-4 w-4 text-[#FFD500] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-[#A5A5A5] block">Instagram</span>
                  <span className="font-bold text-white truncate block">{instagramHandle}</span>
                </div>
              </a>

              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#1B1B1B] border border-[#242424] hover:border-green-500/60 transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-green-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-[#A5A5A5] block">WhatsApp</span>
                  <span className="font-bold text-white truncate block">
                    {settings?.whatsapp || settings?.phone || "(24) 99859-7539"}
                  </span>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Password Recovery Modal */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="bg-[#111111] border-[#242424] text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#FFD500]" />
              Recuperar Senha
            </DialogTitle>
            <DialogDescription className="text-[#A5A5A5]">
              Informe seu e-mail e fale diretamente com o administrador pelo WhatsApp para redefinir seu acesso.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label className="text-xs uppercase font-bold text-[#A5A5A5]">Seu e-mail cadastrado</Label>
            <Input
              type="email"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="seu@email.com"
              className="bg-[#1B1B1B] border-[#242424] text-white"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setForgotOpen(false)} className="border-[#242424] bg-transparent text-white hover:bg-[#1B1B1B]">
              Cancelar
            </Button>
            <Button onClick={handleForgotWhatsApp} className="bg-[#FFD500] text-[#050505] font-bold hover:bg-[#EBC400]">
              <MessageCircle className="h-4 w-4 mr-2" />
              Solicitar via WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Location & Contact Full Modal */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="bg-[#111111] border-[#242424] text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#FFD500]" />
              {settings?.name || "Barbearia Rodrigues"}
            </DialogTitle>
            <DialogDescription className="text-[#A5A5A5]">
              Localização, horários e redes sociais da barbearia.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-sm">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#1B1B1B] border border-[#242424]">
              <MapPin className="h-4 w-4 text-[#FFD500] shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-[11px] font-bold uppercase text-[#A5A5A5]">Endereço</p>
                <p className="font-semibold text-white mt-0.5">{settings?.address || "Endereço da Barbearia"}</p>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#FFD500] font-bold mt-1.5 hover:underline"
                >
                  Abrir no Google Maps <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#1B1B1B] border border-[#242424]">
              <Clock className="h-4 w-4 text-[#FFD500] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-bold uppercase text-[#A5A5A5]">Atendimento</p>
                <p className="font-semibold text-white mt-0.5">
                  Sábados: {settings?.workingHours?.[6]?.start || "09:00"} às {settings?.workingHours?.[6]?.end || "17:00"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-xl bg-green-600/15 border border-green-500/30 hover:bg-green-600/25 transition-colors"
              >
                <Phone className="h-4 w-4 text-green-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-green-400 uppercase font-bold block">WhatsApp</span>
                  <span className="font-bold text-white text-xs truncate block">
                    {settings?.whatsapp || settings?.phone || "(24) 99859-7539"}
                  </span>
                </div>
              </a>

              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFD500]/10 border border-[#FFD500]/30 hover:bg-[#FFD500]/20 transition-colors"
              >
                <Instagram className="h-4 w-4 text-[#FFD500] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-[#FFD500] uppercase font-bold block">Instagram</span>
                  <span className="font-bold text-white text-xs truncate block">{instagramHandle}</span>
                </div>
              </a>
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => setContactOpen(false)} className="bg-[#FFD500] text-[#050505] font-bold w-full sm:w-auto">
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
