import Image from "next/image"
import { CalendarCheck, Award, Wine } from "lucide-react"

const features = [
  {
    icon: CalendarCheck,
    title: "Agendamento Online 24/7",
    description: "Agende seu horario a qualquer momento atraves do nosso sistema digital intuitivo.",
  },
  {
    icon: Award,
    title: "Profissionais de Elite",
    description: "Barbeiros treinados constantemente nas ultimas tendencias e tecnicas classicas.",
  },
  {
    icon: Wine,
    title: "Ambiente Premium",
    description: "Climatizacao, cafe expresso e cervejas artesanais enquanto voce aguarda.",
  },
]

export function FeaturesSection() {
  return (
    <section className="py-24 bg-card relative overflow-hidden" id="diferenciais">
      <div className="max-w-7xl mx-auto px-6 relative z-10" suppressHydrationWarning>
        <div className="grid md:grid-cols-2 gap-16 items-center" suppressHydrationWarning>
          <div className="flex flex-col gap-8" suppressHydrationWarning>
            <h3 className="text-4xl font-extrabold leading-tight text-balance">
              Por que escolher a <span className="text-primary">Rodrigues</span>?
            </h3>
            <p className="text-muted-foreground">
              Nao somos apenas uma barbearia, somos um refugio para o homem moderno que busca excelencia.
            </p>
            <ul className="flex flex-col gap-6">
              {features.map((f) => (
                <li key={f.title} className="flex items-start gap-4">
                  <div className="bg-primary/20 p-2 rounded-lg mt-1" suppressHydrationWarning>
                    <f.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div suppressHydrationWarning>
                    <h5 className="font-bold text-lg">{f.title}</h5>
                    <p className="text-muted-foreground text-sm">{f.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4" suppressHydrationWarning>
            <Image
              src="https://images.unsplash.com/photo-1621605815971-fbc98d665033?q=80&w=2070&auto=format&fit=crop"
              alt="Ferramentas de barbeiro de alta qualidade"
              width={300}
              height={256}
              className="rounded-xl object-cover h-64 w-full"
            />
            <Image
              src="https://images.unsplash.com/photo-1599351431202-1e0f0137899a?q=80&w=1976&auto=format&fit=crop"
              alt="Barbeiro trabalhando com cliente"
              width={300}
              height={256}
              className="rounded-xl object-cover h-64 w-full mt-8"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
