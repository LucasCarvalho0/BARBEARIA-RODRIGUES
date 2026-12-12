"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Scissors, CalendarDays, User } from "lucide-react"

const navItems = [
  { href: "/inicio", label: "Início", icon: Home },
  { href: "/agendar", label: "Serviços", icon: Scissors },
  { href: "/meus-agendamentos", label: "Agendamentos", icon: CalendarDays },
  { href: "/perfil", label: "Perfil", icon: User },
]

export function ClientBottomNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Navegação principal do cliente"
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md z-50 md:hidden"
    >
      <div className="bg-[#111111]/95 backdrop-blur-xl border border-[#242424] rounded-2xl p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.8)] flex items-center justify-between gap-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href === "/agendar" && pathname === "/vip")
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 transition-all duration-200 active:scale-95 ${
                isActive
                  ? "bg-[#FFD500] text-[#050505] font-bold px-4 flex-1 shadow-[0_0_20px_rgba(255,213,0,0.25)]"
                  : "text-[#A5A5A5] hover:text-white px-3.5"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {isActive && (
                <span className="text-xs font-extrabold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              )}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
