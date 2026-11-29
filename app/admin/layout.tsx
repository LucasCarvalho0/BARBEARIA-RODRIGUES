"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Menu, Scissors } from "lucide-react"
import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { getCurrentUser, setCurrentUser } from "@/lib/store"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
    const user = getCurrentUser()
    if (user && user.role === "admin") {
      // Usuário admin já está no localStorage
      setAuthorized(true)
      return
    }
    // Verifica se tem cookie de admin hardcoded (sessão server-side)
    fetch("/api/auth/admin-session-check")
      .then((res) => res.json())
      .then((data) => {
        if (data?.isAdmin) {
          // Restaura no localStorage para compatibilidade
          setCurrentUser({ id: "admin", name: "Caique Rodrigues", email: "barbeariarodrigues2026@gmail.com", whatsapp: "", role: "admin" })
          setAuthorized(true)
        } else {
          router.push("/login")
        }
      })
      .catch(() => router.push("/login"))
  }, [router])

  if (!mounted || !authorized) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center" suppressHydrationWarning>
        <div className="w-8 h-8 border-4 border-[#FFD500] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col lg:flex-row" suppressHydrationWarning={true}>
      <AdminSidebar open={sidebarOpen} setOpen={setSidebarOpen} />

      {/* Mobile Top Bar */}
      <header className="lg:hidden h-16 border-b border-[#242424] bg-[#0B0B0B]/95 backdrop-blur-xl flex items-center justify-between px-4 sticky top-0 z-[20]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#FFD500] rounded-lg flex items-center justify-center">
            <Scissors className="h-4 w-4 text-[#050505]" />
          </div>
          <span className="font-extrabold text-sm tracking-tight">Barbearia Rodrigues</span>
        </div>
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 bg-[#111111] border border-[#242424] hover:border-[#FFD500] rounded-xl transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5 text-[#FFD500]" />
        </button>
      </header>

      <main className="flex-1 flex flex-col lg:ml-64 min-w-0" suppressHydrationWarning={true}>
        <div className="flex-1 flex flex-col" suppressHydrationWarning={true}>
          {children}
        </div>
      </main>
    </div>
  )
}
