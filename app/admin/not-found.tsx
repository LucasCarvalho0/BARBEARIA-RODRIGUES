import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ShieldQuestion } from "lucide-react"

export default function AdminNotFound() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center" suppressHydrationWarning>
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6" suppressHydrationWarning>
                <ShieldQuestion className="h-10 w-10 text-primary" suppressHydrationWarning />
            </div>
            <h2 className="text-2xl font-bold mb-2" suppressHydrationWarning>Página administrativa não encontrada</h2>
            <p className="text-muted-foreground mb-8 max-w-sm" suppressHydrationWarning>
                A página que você tentou acessar no painel de administração não existe.
            </p>
            <Button asChild variant="outline" className="border-primary/20 text-primary">
                <Link href="/admin">Voltar para o Dashboard</Link>
            </Button>
        </div>
    )
}
