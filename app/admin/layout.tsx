"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Menu, Scissors } from "lucide-react"
import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { NotificationBell } from "@/components/admin/notification-bell"
import { setCurrentUser } from "@/lib/store"
import { useSession } from "@/lib/auth-client"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const [authorized, setAuthorized] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (isPending) return
    const user = session?.user as { id: string; name: string; email: string; role?: string; whatsapp?: string } | undefined
    if (user?.role === "admin") {
      setCurrentUser({
        id: user.id,
        name: user.name,
        email: user.email,
        whatsapp: user.whatsapp || "",
        role: "admin",
      })
      setAuthorized(true)
      return
    }
    setCurrentUser(null)
    router.push("/login")
  }, [isPending, session, router])

  if (!mounted || isPending || !authorized) {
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
        <div className="flex items-center gap-2">
          <NotificationBell />
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 bg-[#111111] border border-[#242424] hover:border-[#FFD500] rounded-xl transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5 text-[#FFD500]" />
          </button>
        </div>
      </header>

      <div className="fixed right-6 top-4 z-50 hidden lg:block">
        <NotificationBell />
      </div>

      <main className="flex-1 flex flex-col lg:ml-64 min-w-0" suppressHydrationWarning={true}>
        <div className="flex-1 flex flex-col" suppressHydrationWarning={true}>
          {children}
        </div>
      </main>
    </div>
  )
}
