"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Clock } from "lucide-react"
import { getServices } from "@/lib/store"
import { getServiceImage } from "@/lib/service-images"
import type { Service } from "@/lib/types"

export function ServicesSection() {
  const [services, setServices] = useState<Service[]>([])

  useEffect(() => {
    const load = async () => {
      const data = await getServices()
      setServices(data.filter((s) => s.active))
    }
    load()
  }, [])

  return (
    <section className="py-20 bg-[#050505]" id="servicos" suppressHydrationWarning>
      <div className="max-w-7xl mx-auto px-6" suppressHydrationWarning>
        <div className="text-center mb-12 flex flex-col gap-3">
          <span className="text-[#FFD500] font-bold uppercase tracking-widest text-xs">
            O que fazemos de melhor
          </span>
          <h3 className="text-3xl sm:text-4xl font-extrabold text-white">Nossos Serviços</h3>
          <div className="w-20 h-1 bg-[#FFD500] mx-auto rounded-full" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {services.map((service) => (
            <Link
              key={service.id}
              href="/login"
              className="group bg-[#111111] rounded-3xl border border-[#242424] hover:border-[#FFD500]/60 overflow-hidden transition-all duration-300 flex flex-col"
            >
              <div className="relative h-40 w-full overflow-hidden bg-[#1B1B1B]">
                <Image
                  src={getServiceImage(service.name)}
                  alt={service.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-transparent" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#050505]/80 text-[10px] font-bold text-[#FFD500] border border-[#242424] flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {service.duration} min
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h4 className="text-lg font-bold text-white mb-1">{service.name}</h4>
                  <p className="text-[#A5A5A5] text-xs leading-relaxed line-clamp-2">
                    {service.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#242424]">
                  <span className="text-[#FFD500] font-black text-xl">
                    R$ {service.price?.toFixed(2).replace(".", ",") || "0,00"}
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#1B1B1B] group-hover:bg-[#FFD500] text-white group-hover:text-[#050505] flex items-center justify-center transition-colors">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
