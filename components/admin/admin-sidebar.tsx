"use client"

import { useRouter, usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import {
  LayoutDashboard,
  CalendarCheck,
  Users,
  Scissors,
  Crown,
  DollarSign,
  Settings,
  LogOut,
  X,
  Gift,
  CalendarDays,
} from "lucide-react"
import { setCurrentUser, getBusinessSettings } from "@/lib/store"
import { signOut } from "@/lib/auth-client"
import type { BusinessSettings } from "@/lib/types"

const getNavItems = (vipPlanName: string) => [
  { href: "/admin", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/admin/agendamentos", icon: CalendarCheck, label: "Agendamentos" },
  { href: "/admin/datas-especiais", icon: CalendarDays, label: "Datas especiais e feriados" },
  { href: "/admin/promocao-natal", icon: Gift, label: "Especial de Natal" },
  { href: "/admin/clientes", icon: Users, label: "Clientes" },
  { href: "/admin/servicos", icon: Scissors, label: "Serviços" },
  { href: "/admin/vip", icon: Crown, label: `Planos ${vipPlanName}` },
  { href: "/admin/financeiro", icon: DollarSign, label: "Financeiro" },
  { href: "/admin/configuracoes", icon: Settings, label: "Configurações" },
]

export function AdminSidebar({
  open,
  setOpen,
}: {
  open: boolean
  setOpen: (open: boolean) => void
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [settings, setSettings] = useState<BusinessSettings | null>(null)

  useEffect(() => {
    getBusinessSettings().then(setSettings)
  }, [])

  const navItems = getNavItems(settings?.vipPlanName || "VIP")

  const handleLogout = async () => {
    setCurrentUser(null)
    try {
      await signOut()
    } catch {}
    router.push("/")
  }

  const navigate = (href: string) => {
    router.push(href)
    setOpen(false)
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-[#050505]/80 backdrop-blur-sm z-[25] lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={`w-64 border-r border-[#242424] bg-[#0B0B0B] flex flex-col fixed h-full z-[30] transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        suppressHydrationWarning
      >
        <div className="p-5 flex items-center justify-between border-b border-[#242424]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FFD500] rounded-xl flex items-center justify-center shadow-[0_0_16px_rgba(255,213,0,0.2)]">
              <Scissors className="h-5 w-5 text-[#050505]" />
            </div>
            <div>
              <h1 className="font-extrabold text-base leading-tight tracking-tight text-white">
                Rodrigues
              </h1>
              <p className="text-[10px] text-[#FFD500] uppercase tracking-widest font-bold">
                Painel Admin
              </p>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-1.5 text-[#A5A5A5] hover:text-white rounded-lg"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 mt-4 px-3 flex flex-col gap-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <button
                key={item.href}
                onClick={() => navigate(item.href)}
                className={`flex items-center gap-3 px-3.5 py-2.5 transition-all rounded-xl text-left w-full text-sm ${
                  isActive
                    ? "bg-[#FFD500] text-[#050505] font-extrabold shadow-[0_0_20px_rgba(255,213,0,0.18)]"
                    : "text-[#A5A5A5] hover:text-white hover:bg-[#1B1B1B] font-medium"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-[#242424]">
          <div className="p-3.5 rounded-2xl bg-[#111111] border border-[#242424]">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-[#FFD500] flex items-center justify-center shrink-0">
                <span className="text-[#050505] font-black text-xs">CR</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">Caique R.</p>
                <p className="text-[10px] text-[#A5A5A5] uppercase tracking-wider font-semibold">
                  Administrador
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full text-xs py-2 bg-[#1B1B1B] hover:bg-red-500/15 hover:text-red-400 text-[#A5A5A5] font-bold rounded-xl transition-colors flex items-center justify-center gap-2 border border-[#242424]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sair
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
