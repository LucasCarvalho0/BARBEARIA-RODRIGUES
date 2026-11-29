"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Scissors,
  User as UserIcon,
  LogOut,
  CalendarDays,
  Home,
  Crown,
} from "lucide-react"
import { getCurrentUser, setCurrentUser, getBusinessSettings } from "@/lib/store"
import { signOut } from "@/lib/auth-client"
import type { User, BusinessSettings } from "@/lib/types"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ClientHeader() {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<User | null>(null)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    setUser(getCurrentUser())
    getBusinessSettings().then(setSettings)
  }, [])

  const handleLogout = async () => {
    setCurrentUser(null)
    try {
      await signOut()
    } catch {}
    router.push("/")
  }

  const initials = (user?.name || "CL")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  const desktopLinks = [
    { href: "/inicio", label: "Início", icon: Home },
    { href: "/agendar", label: "Agendar", icon: Scissors },
    { href: "/vip", label: "Planos VIP", icon: Crown },
    { href: "/meus-agendamentos", label: "Agendamentos", icon: CalendarDays },
  ]

  return (
    <header className="border-b border-[#242424] bg-[#050505]/90 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/inicio" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 bg-[#FFD500] rounded-xl flex items-center justify-center shadow-[0_0_16px_rgba(255,213,0,0.2)] group-hover:scale-105 transition-transform">
            <Scissors className="h-4 w-4 text-[#050505]" />
          </div>
          <div className="leading-none">
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight uppercase text-white">
              Barbearia <span className="text-[#FFD500]">Rodrigues</span>
            </h1>
            <p className="text-[10px] text-[#A5A5A5] hidden sm:block">Desde 2017</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-[#111111] border border-[#242424] rounded-xl p-1">
          {desktopLinks.map((link) => {
            const active = pathname === link.href
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  active
                    ? "bg-[#FFD500] text-[#050505] shadow-sm"
                    : "text-[#A5A5A5] hover:text-white hover:bg-[#1B1B1B]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2.5 bg-[#111111] border border-[#242424] hover:border-[#FFD500]/50 pl-3 pr-1.5 py-1.5 rounded-full transition-all active:scale-95">
                <span className="text-xs font-medium text-[#A5A5A5] hidden sm:inline">
                  Olá, <span className="font-bold text-white">{user?.name?.split(" ")[0] || "Cliente"}</span>
                </span>
                <div className="w-7 h-7 rounded-full bg-[#FFD500] text-[#050505] flex items-center justify-center font-extrabold text-[11px]">
                  {initials}
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-[#111111] border-[#242424] text-white">
              <DropdownMenuItem asChild className="focus:bg-[#1B1B1B] focus:text-white cursor-pointer">
                <Link href="/inicio">
                  <Home className="mr-2 h-4 w-4 text-[#FFD500]" />
                  Início
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="focus:bg-[#1B1B1B] focus:text-white cursor-pointer">
                <Link href="/meus-agendamentos">
                  <CalendarDays className="mr-2 h-4 w-4 text-[#FFD500]" />
                  Meus Agendamentos
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="focus:bg-[#1B1B1B] focus:text-white cursor-pointer">
                <Link href="/vip">
                  <Crown className="mr-2 h-4 w-4 text-[#FFD500]" />
                  Plano {settings?.vipPlanName || "VIP"}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="focus:bg-[#1B1B1B] focus:text-white cursor-pointer">
                <Link href="/perfil">
                  <UserIcon className="mr-2 h-4 w-4 text-[#FFD500]" />
                  Meu Perfil
                </Link>
              </DropdownMenuItem>
              <div className="mx-2 my-2 p-2.5 rounded-lg bg-[#1B1B1B] border border-[#242424]">
                <p className="text-[10px] font-bold text-[#FFD500] uppercase tracking-tight mb-1">
                  Observação
                </p>
                <p className="text-[10px] text-[#A5A5A5] leading-relaxed whitespace-normal">
                  Pagamentos em <strong className="text-white">crédito/débito</strong> têm acréscimo de <strong className="text-white">R$ 2,00</strong> (cortes) e <strong className="text-white">R$ 5,00</strong> (Luzes/Nevou).
                </p>
              </div>
              <DropdownMenuSeparator className="bg-[#242424]" />
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-red-400 focus:bg-red-500/10 focus:text-red-400"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
