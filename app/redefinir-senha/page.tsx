"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Scissors, Lock, Eye, EyeOff, CheckCircle, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { resetPassword } from "@/lib/auth-client"

function RedefinirSenhaForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get("token")

  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [tokenError, setTokenError] = useState(!token)

  useEffect(() => {
    if (!token) setTokenError(true)
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password || !confirmPassword) {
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
    if (!token) {
      toast.error("Token inválido ou expirado")
      return
    }

    setLoading(true)
    try {
      const { error } = await resetPassword({
        token,
        newPassword: password,
      })

      if (error) {
        toast.error(error.message || "Token inválido ou expirado")
        setTokenError(true)
        return
      }

      setSuccess(true)
      toast.success("Senha redefinida com sucesso!")
      setTimeout(() => router.push("/login"), 3000)
    } catch {
      toast.error("Erro ao redefinir senha. O link pode ter expirado.")
      setTokenError(true)
    } finally {
      setLoading(false)
    }
  }

  if (tokenError) {
    return (
      <div className="flex flex-col items-center text-center gap-4 py-4">
        <div className="w-16 h-16 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center">
          <AlertCircle className="h-8 w-8 text-red-400" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold mb-2">Link Inválido ou Expirado</h2>
          <p className="text-sm text-[#A5A5A5] leading-relaxed">
            Este link de recuperação é inválido ou já expirou.
            Solicite um novo link de recuperação.
          </p>
        </div>
        <Link href="/recuperar-senha">
          <Button className="bg-[#FFD500] text-[#050505] font-bold rounded-xl">
            Solicitar Novo Link
          </Button>
        </Link>
      </div>
    )
  }

  if (success) {
    return (
      <div className="flex flex-col items-center text-center gap-4 py-4">
        <div className="w-16 h-16 rounded-2xl bg-[#FFD500]/15 border border-[#FFD500]/30 flex items-center justify-center">
          <CheckCircle className="h-8 w-8 text-[#FFD500]" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold mb-2">Senha Redefinida!</h2>
          <p className="text-sm text-[#A5A5A5] leading-relaxed">
            Sua senha foi alterada com sucesso. Redirecionando para o login...
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight mb-1">Redefinir Senha</h1>
        <p className="text-sm text-[#A5A5A5]">
          Escolha uma nova senha para sua conta.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
            Nova Senha
          </Label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10 pr-10 h-12 rounded-xl bg-[#1B1B1B] border-[#242424] text-white placeholder:text-[#A5A5A5]/60 focus:border-[#FFD500]"
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-[#A5A5A5]">
            Confirmar Nova Senha
          </Label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
            <Input
              id="confirmPassword"
              type={showConfirm ? "text" : "password"}
              placeholder="Repita a nova senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="pl-10 pr-10 h-12 rounded-xl bg-[#1B1B1B] border-[#242424] text-white placeholder:text-[#A5A5A5]/60 focus:border-[#FFD500]"
            />
            <button type="button" onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-white">
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold text-sm uppercase tracking-wider btn-yellow-glow"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-[#050505] border-t-transparent rounded-full animate-spin" />
              Redefinindo...
            </span>
          ) : (
            "Redefinir Senha"
          )}
        </Button>
      </form>
    </>
  )
}

export default function RedefinirSenhaPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] text-white px-4 py-10">
      <div className="w-full max-w-md flex flex-col gap-6 animate-fade-up">
        <div className="flex flex-col items-center gap-3 text-center">
          <Link href="/login" className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-[#FFD500] rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(255,213,0,0.25)]">
              <Scissors className="h-5 w-5 text-[#050505]" />
            </div>
            <span className="text-xl font-extrabold tracking-tight uppercase">
              Barbearia <span className="text-[#FFD500]">Rodrigues</span>
            </span>
          </Link>
        </div>

        <div className="bg-[#111111] border border-[#242424] rounded-3xl p-6 sm:p-8 shadow-2xl">
          <Suspense fallback={
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
            </div>
          }>
            <RedefinirSenhaForm />
          </Suspense>

          <div className="mt-6 pt-5 border-t border-[#242424] text-center">
            <Link href="/login" className="text-sm text-[#A5A5A5] hover:text-white transition-colors">
              Voltar para o login
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
