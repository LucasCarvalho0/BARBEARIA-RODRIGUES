"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Scissors, Eye, EyeOff, Mail, Lock, User, Phone, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { registerUser, setCurrentUser, setRememberedEmail } from "@/lib/store"
import { generateId } from "@/lib/utils"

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

  const formatWhatsApp = (value: string) => {
    const digits = value.replace(/\D/g, "")
    if (digits.length <= 2) return digits
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    if (!name || !whatsapp || !email || !password || !confirmPassword) {
      toast.error("Preencha todos os campos")
      setLoading(false)
      return
    }

    if (password !== confirmPassword) {
      toast.error("As senhas não coincidem")
      setLoading(false)
      return
    }

    if (password.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres")
      setLoading(false)
      return
    }

    const userId = generateId()
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedPassword = password.trim()
    const trimmedName = name.trim()
    const trimmedWhatsapp = whatsapp.trim()

    try {
      const success = await registerUser({
        id: userId,
        name: trimmedName,
        email: trimmedEmail,
        whatsapp: trimmedWhatsapp,
        role: "client",
        password: trimmedPassword,
      })

      if (!success) {
        toast.error("Este e-mail já está cadastrado")
        setLoading(false)
        return
      }

      setRememberedEmail(trimmedEmail)
      setCurrentUser({
        id: userId,
        name: trimmedName,
        email: trimmedEmail,
        whatsapp: trimmedWhatsapp,
        role: "client",
      })

      toast.success("Conta criada com sucesso!")
      router.push("/inicio")
    } catch {
      toast.error("Erro ao criar conta. Tente novamente.")
    } finally {
      setLoading(false)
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

        <form
          onSubmit={handleRegister}
          className="bg-[#111111] border border-[#242424] rounded-3xl p-6 sm:p-8 flex flex-col gap-4 shadow-2xl"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
              Nome completo
            </Label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
              <Input
                id="name"
                type="text"
                placeholder="Seu nome completo"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="pl-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="whatsapp" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
              WhatsApp
            </Label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
              <Input
                id="whatsapp"
                type="tel"
                placeholder="(24) 99999-9999"
                value={whatsapp}
                onChange={(e) => setWhatsapp(formatWhatsApp(e.target.value))}
                maxLength={15}
                className="pl-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
              />
            </div>
          </div>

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
                className="pl-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
              Senha
            </Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white"
              >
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
              <Input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                placeholder="Repita sua senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pl-10 pr-10 h-11 rounded-xl bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 mt-2 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold uppercase tracking-wider btn-yellow-glow"
          >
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

        <p className="text-center text-xs text-[#A5A5A5]">
          <Link href="/login" className="hover:text-white transition-colors">
            Voltar para o login
          </Link>
        </p>
      </div>
    </div>
  )
}
