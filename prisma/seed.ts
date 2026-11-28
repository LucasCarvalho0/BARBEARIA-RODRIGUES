import { config } from "dotenv"
import { resolve } from "path"

// Carrega .env.local antes de qualquer coisa
config({ path: resolve(process.cwd(), ".env.local") })

import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
})

const services = [
  {
    id: "1",
    name: "Máquina",
    description: "Corte prático e rápido feito inteiramente na máquina.",
    price: 30.0,
    duration: 20,
    icon: "content_cut",
    active: true,
  },
  {
    id: "2",
    name: "Tesoura",
    description: "Corte clássico e detalhado feito inteiramente na tesoura.",
    price: 33.0,
    duration: 30,
    icon: "content_cut",
    active: true,
  },
  {
    id: "3",
    name: "Corte Navalhado",
    description: "Corte com acabamento ultra liso utilizando navalha.",
    price: 30.0,
    duration: 30,
    icon: "content_cut",
    active: true,
  },
  {
    id: "4",
    name: "Pezinho",
    description: "Acabamento e contorno do cabelo para um visual sempre limpo.",
    price: 10.0,
    duration: 15,
    icon: "face",
    active: true,
  },
  {
    id: "5",
    name: "Barba",
    description: "Aparagem e modelagem completa da barba.",
    price: 15.0,
    duration: 20,
    icon: "face",
    active: true,
  },
  {
    id: "6",
    name: "Pigmentação",
    description: "Técnica para realçar o contorno do cabelo e barba.",
    price: 15.0,
    duration: 20,
    icon: "palette",
    active: true,
  },
  {
    id: "7",
    name: "Sobrancelha",
    description: "Design e limpeza das sobrancelhas com navalha.",
    price: 10.0,
    duration: 15,
    icon: "visibility",
    active: true,
  },
  {
    id: "8",
    name: "Luzes a partir de",
    description: "Mechas descoloridas para iluminar o visual.",
    price: 40.0,
    duration: 60,
    icon: "wb_incandescent",
    active: true,
  },
  {
    id: "9",
    name: "Nevou",
    description: "Descoloração total dos fios para o efeito platinado global.",
    price: 100.0,
    duration: 120,
    icon: "ac_unit",
    active: true,
  },
  {
    id: "10",
    name: "Coloração",
    description: "Aplicação de cor para cobrir fios brancos ou mudar o tom.",
    price: 30.0,
    duration: 60,
    icon: "color_lens",
    active: true,
  },
]

async function main() {
  console.log("🌱 Iniciando seed dos serviços...")

  for (const service of services) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: service,
      create: service,
    })
    console.log(`  ✓ ${service.name} — R$ ${service.price.toFixed(2)}`)
  }

  console.log(`\n✅ ${services.length} serviços inseridos com sucesso!`)
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await pool.end()
  })
