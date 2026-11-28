import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center" suppressHydrationWarning>
            <h1 className="text-9xl font-black text-primary/10 absolute -z-10 select-none" suppressHydrationWarning>404</h1>
            <div className="z-10 space-y-6" suppressHydrationWarning>
                <h2 className="text-3xl font-bold tracking-tight" suppressHydrationWarning>Página não encontrada</h2>
                <p className="text-muted-foreground max-w-md mx-auto" suppressHydrationWarning>
                    Desculpe, a página que você está procurando não existe ou foi movida.
                </p>
                <Button asChild className="bg-primary text-primary-foreground font-bold">
                    <Link href="/">Voltar para o Início</Link>
                </Button>
            </div>
        </div>
    )
}
