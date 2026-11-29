"use client"

import { useState } from "react"
import Link from "next/link"
import { Scissors, Mail, ArrowLeft, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { requestPasswordReset } from "@/lib/auth-client"

export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) {
      toast.error("Informe seu e-mail")
      return
    }
    setLoading(true)
    try {
      const { error } = await requestPasswordReset({
        email: email.trim().toLowerCase(),
        redirectTo: "/redefinir-senha",
      })
      if (error) {
        toast.error("Não foi possível enviar o e-mail agora. Tente novamente mais tarde.")
        return
      }
      // A resposta de sucesso permanece genérica para não revelar se a conta existe.
      setSent(true)
    } catch {
      toast.error("Não foi possível enviar o e-mail agora. Tente novamente mais tarde.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] text-white px-4 py-10">
      <div className="w-full max-w-md flex flex-col gap-6 animate-fade-up">
        {/* Logo */}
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
          {!sent ? (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-extrabold tracking-tight mb-1">Recuperar Senha</h1>
                <p className="text-sm text-[#A5A5A5]">
                  Informe seu e-mail cadastrado para receber um link seguro para criar ou redefinir sua senha.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-[#FFD500] text-[#050505] font-extrabold text-sm uppercase tracking-wider btn-yellow-glow"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-[#050505] border-t-transparent rounded-full animate-spin" />
                      Enviando...
                    </span>
                  ) : (
                    "Enviar link por e-mail"
                  )}
                </Button>
              </form>
            </>
          ) : (
            <div className="flex flex-col items-center text-center gap-4 py-4">
              <div className="w-16 h-16 rounded-2xl bg-[#FFD500]/15 border border-[#FFD500]/30 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-[#FFD500]" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold mb-2">Instruções Enviadas!</h2>
                <p className="text-sm text-[#A5A5A5] leading-relaxed">
                  Se existe uma conta com o e-mail <strong className="text-white">{email}</strong>,
                  você receberá um link para criar ou redefinir sua senha em instantes.
                </p>
                <p className="text-xs text-[#A5A5A5] mt-3">
                  Verifique também sua caixa de spam.
                  O link é válido por <span className="text-[#FFD500] font-bold">1 hora</span>.
                </p>
              </div>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[#242424] text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-sm text-[#A5A5A5] hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar para o login
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
