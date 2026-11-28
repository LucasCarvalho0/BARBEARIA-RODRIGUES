"use client"

export const dynamic = "force-dynamic"

import { useState, useEffect } from "react"
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { getServices, saveServices } from "@/lib/store"
import { generateId } from "@/lib/utils"
import type { Service } from "@/lib/types"

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [dialog, setDialog] = useState<{
    open: boolean
    service: Service | null
  }>({ open: false, service: null })
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    duration: "",
    icon: "content_cut",
  })

  useEffect(() => {
    const load = async () => {
      const data = await getServices()
      setServices(data)
    }
    load()
  }, [])

  const openNew = () => {
    setForm({ name: "", description: "", price: "", duration: "", icon: "content_cut" })
    setDialog({ open: true, service: null })
  }

  const openEdit = (service: Service) => {
    setForm({
      name: service.name,
      description: service.description,
      price: service.price.toString(),
      duration: service.duration.toString(),
      icon: service.icon,
    })
    setDialog({ open: true, service })
  }

  const handleSave = async () => {
    if (!form.name || !form.price) {
      toast.error("Preencha nome e preco")
      return
    }

    let updated: Service[]
    if (dialog.service) {
      updated = services.map((s) =>
        s.id === dialog.service!.id
          ? {
            ...s,
            name: form.name,
            description: form.description,
            price: parseFloat(form.price),
            duration: parseInt(form.duration) || 30,
            icon: form.icon,
          }
          : s
      )
    } else {
      const newService: Service = {
        id: generateId(),
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        duration: parseInt(form.duration) || 30,
        icon: form.icon,
        active: true,
      }
      updated = [...services, newService]
    }

    try {
      await saveServices(updated)
      setServices(updated)
      setDialog({ open: false, service: null })
      toast.success(dialog.service ? "Servico atualizado!" : "Servico criado!")
    } catch (error) {
      toast.error("Erro ao salvar servico")
    }
  }

  const toggleActive = async (id: string) => {
    const updated = services.map((s) =>
      s.id === id ? { ...s, active: !s.active } : s
    )
    try {
      await saveServices(updated)
      setServices(updated)
    } catch (error) {
      toast.error("Erro ao atualizar status")
    }
  }

  const deleteService = async (id: string) => {
    const updated = services.filter((s) => s.id !== id)
    try {
      await saveServices(updated)
      setServices(updated)
      toast.success("Servico removido")
    } catch (error) {
      toast.error("Erro ao remover servico")
    }
  }


  return (
    <div suppressHydrationWarning>
      <header className="px-4 md:px-8 py-4 border-b border-primary/10 sticky top-0 bg-background/90 backdrop-blur-xl z-10 flex items-center justify-between" suppressHydrationWarning>
        <div>
          <h2 className="text-lg md:text-xl font-bold">Gerenciar Servicos</h2>
          <p className="text-xs md:text-sm text-muted-foreground">Crie, edite e gerencie seus servicos</p>
        </div>
        <Button onClick={openNew} className="bg-primary text-primary-foreground font-bold text-sm">
          <Plus className="mr-1 md:mr-2 h-4 w-4" />
          <span className="hidden sm:inline">Novo Servico</span>
          <span className="sm:hidden">Novo</span>
        </Button>
      </header>
      <div className="p-4 md:p-8 max-w-4xl mx-auto w-full" suppressHydrationWarning>
        <div className="flex flex-col gap-3 md:gap-4">
          {services.map((service) => (
            <div
              key={service.id}
              className={`bg-card border border-border rounded-xl p-4 md:p-6 flex items-center justify-between transition-all gap-3 ${!service.active ? "opacity-50" : ""}`}
            >
              <div className="flex items-center gap-3 md:gap-4 min-w-0">
                <div className="bg-primary/10 w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center shrink-0">
                  <span className="text-primary font-bold text-base md:text-lg">
                    {service.name[0]}
                  </span>
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm md:text-lg truncate">{service.name}</h4>
                  <p className="text-xs md:text-sm text-muted-foreground line-clamp-1">{service.description}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-primary font-bold text-sm">
                      R$ {service.price.toFixed(2).replace(".", ",")}
                    </span>
                    <span className="text-xs text-muted-foreground">{service.duration} min</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 md:gap-2 shrink-0">
                <button
                  onClick={() => toggleActive(service.id)}
                  className={`p-2 rounded-lg transition-all ${service.active
                    ? "text-green-500 hover:bg-green-500/10"
                    : "text-muted-foreground hover:bg-muted"
                    }`}
                  title={service.active ? "Desativar" : "Ativar"}
                >
                  {service.active ? (
                    <ToggleRight className="h-5 w-5" />
                  ) : (
                    <ToggleLeft className="h-5 w-5" />
                  )}
                </button>
                <button
                  onClick={() => openEdit(service)}
                  className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-all"
                  title="Editar"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => deleteService(service.id)}
                  className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-all"
                  title="Remover"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={dialog.open} onOpenChange={(open) => setDialog({ ...dialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog.service ? "Editar Servico" : "Novo Servico"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div>
              <Label>Nome</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nome do servico"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Descricao</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Descricao do servico"
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Preco (R$)</Label>
                <Input
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="50.00"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Duracao (min)</Label>
                <Input
                  type="number"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="30"
                  className="mt-1"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog({ open: false, service: null })}>
              Cancelar
            </Button>
            <Button onClick={handleSave} className="bg-primary text-primary-foreground">
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
