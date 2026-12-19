"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Scissors, Eye, EyeOff, Mail, Lock, User, Phone, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { signUp, signIn } from "@/lib/auth-client"
import { getPostAuthPath } from "@/lib/auth-redirect"
import { setCurrentUser, setRememberedEmail } from "@/lib/store"

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  )
}

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const formatWhatsApp = (value: string) => {
    const digits = value.replace(/\D/g, "")
    if (digits.length <= 2) return digits
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !whatsapp || !email || !password || !confirmPassword) {
      toast.error("Preencha todos os campos")
      return
    }
    if (password !== confirmPassword) {
      toast.error("As senhas não coincidem")
      return
    }
    if (password.length < 8) {
      toast.error("A senha deve ter pelo menos 8 caracteres")
      return
    }

    setLoading(true)
    try {
      const { data, error } = await signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: password.trim(),
        callbackURL: getPostAuthPath("client", window.location.search),
        // Campos extras
        whatsapp: whatsapp.trim(),
        role: "client",
      } as any)

      if (error) {
        if (error.message?.toLowerCase().includes("already") || error.message?.toLowerCase().includes("existe")) {
          toast.error("Este e-mail já está cadastrado")
        } else {
          toast.error(error.message || "Erro ao criar conta")
        }
        return
      }

      if (data?.user) {
        const role = (data.user as any).role === "admin" ? "admin" : "client"
        setCurrentUser({
          id: data.user.id,
          name: data.user.name || name.trim(),
          email: data.user.email,
          whatsapp: (data.user as any).whatsapp ?? whatsapp.trim(),
          role,
        })
        if (role !== "admin") setRememberedEmail(data.user.email)
        toast.success(`Bem-vindo, ${data.user.name || name.trim()}!`)
        router.push(getPostAuthPath(role, window.location.search))
      }
    } catch {
      toast.error("Erro ao criar conta. Tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleRegister = async () => {
    setGoogleLoading(true)
    try {
      await signIn.social({
        provider: "google",
        callbackURL: getPostAuthPath("client", window.location.search),
      })
    } catch {
      toast.error("Erro ao entrar com Google")
      setGoogleLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] text-white px-4 py-10">
      <div className="w-full max-w-md flex flex-col gap-6 animate-fade-up">
        <div className="flex flex-col items-center gap-3 text-center">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-[#FFD500] rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(255,213,0,0.25)]">
              <Scissors className="h-5 w-5 text-[#050505]" />
            </div>
            <span className="text-xl font-extrabold tracking-tight uppercase">
              Barbearia <span className="text-[#FFD500]">Rodrigues</span>
            </span>
          </Link>
          <p className="text-[#A5A5A5] text-sm">Crie sua conta para agendar seu horário</p>
        </div>

        <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 sm:p-8 flex flex-col gap-4 shadow-2xl">
          {/* Botão Google */}
          <Button
            type="button"
            onClick={handleGoogleRegister}
            disabled={googleLoading}
            className="w-full h-12 rounded-xl bg-[#1B1B1B] border border-[#242424] hover:border-[#FFD500]/60 text-white font-semibold text-sm flex items-center justify-center gap-3 transition-colors"
          >
            {googleLoading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <GoogleIcon className="w-5 h-5" />
            )}
            Continuar com Google
          </Button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[#242424]" />
            <span className="text-xs text-[#A5A5A5] font-medium">ou cadastre-se com e-mail</span>
            <div className="flex-1 h-px bg-[#242424]" />
          </div>

          <form onSubmit={handleRegister} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                Nome completo
              </Label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                <Input id="name" type="text" placeholder="Seu nome completo" value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="whatsapp" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                WhatsApp
              </Label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                <Input id="whatsapp" type="tel" placeholder="(24) 99999-9999" value={whatsapp}
                  onChange={(e) => setWhatsapp(formatWhatsApp(e.target.value))}
                  maxLength={15}
                  className="pl-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                E-mail
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                <Input id="email" type="email" placeholder="seu@email.com" value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                Senha
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                <Input id="password" type={showPassword ? "text" : "password"} placeholder="Mínimo 8 caracteres"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]" />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
                Confirmar senha
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
                <Input id="confirmPassword" type={showConfirm ? "text" : "password"} placeholder="Repita sua senha"
                  value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]" />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white">
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={loading}
              className="w-full h-12 mt-2 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold uppercase tracking-wider btn-yellow-glow">
              {loading ? "Criando conta..." : (
                <span className="flex items-center gap-2">
                  Criar Conta <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>

            <div className="text-center pt-2 border-t border-[#242424]">
              <p className="text-sm text-[#A5A5A5]">
                Já tem uma conta?{" "}
                <Link href="/login" className="text-[#FFD500] font-bold hover:underline">
                  Fazer login
                </Link>
              </p>
            </div>
          </form>
        </div>

        <p className="text-center text-xs text-[#A5A5A5]">
          <Link href="/login" className="hover:text-white transition-colors">
            Voltar para o login
          </Link>
        </p>
      </div>
    </div>
  )
}
