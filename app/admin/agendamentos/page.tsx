"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import {
  Search,
  MessageCircle,
  Pencil,
  X,
  Filter,
  CalendarDays,
  User,
  Clock,
  Scissors,
  DollarSign,
  CreditCard,
  Eye,
  Info,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  getAppointments,
  updateAppointment,
  deleteAppointment,
} from "@/lib/store";
import type { Appointment } from "@/lib/types";

const statusLabels: Record<string, string> = {
  confirmed: "Confirmado",
  pending: "Pendente",
  cancelled: "Cancelado",
  completed: "Concluído",
};

const statusColors: Record<string, string> = {
  confirmed: "text-green-500 bg-green-500/10 border-green-500/20",
  pending: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  cancelled: "text-red-500 bg-red-500/10 border-red-500/20",
  completed: "text-[#A5A5A5] bg-[#1B1B1B] border-[#242424]",
};

const dotColors: Record<string, string> = {
  confirmed: "bg-green-500 animate-pulse",
  pending: "bg-amber-500",
  cancelled: "bg-red-500",
  completed: "bg-[#A5A5A5]",
};

const paymentLabels: Record<string, string> = {
  pix: "Pix",
  credit: "Cartão de Crédito",
  debit: "Cartão de Débito",
  cash: "Dinheiro",
  promo_natal_2026: "Corte grátis (Especial de Natal)",
};

const paymentLabel = (method: string) =>
  method.startsWith("promo_natal_")
    ? "Serviço grátis (Especial de Natal)"
    : paymentLabels[method] || method;

export default function AdminAgendamentosPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal com todos os detalhes do cliente/agendamento
  const [detailsApt, setDetailsApt] = useState<Appointment | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    apt: Appointment | null;
  }>({
    open: false,
    apt: null,
  });
  const [cancelDialog, setCancelDialog] = useState<{
    open: boolean;
    id: string;
  }>({
    open: false,
    id: "",
  });
  const [cancelReason, setCancelReason] = useState("");
  const [editDialog, setEditDialog] = useState<{
    open: boolean;
    id: string;
    time: string;
    obs: string;
  }>({ open: false, id: "", time: "", obs: "" });

  useEffect(() => {
    const load = async () => {
      const data = await getAppointments();
      setAppointments(
        data.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
      );
    };
    load();
  }, []);

  const confirmAppointment = (apt: Appointment) => {
    setConfirmDialog({ open: true, apt });
  };

  const handleActualConfirm = async () => {
    const apt = confirmDialog.apt;
    if (!apt) return;
    try {
      await updateAppointment(apt.id, { status: "confirmed" });
      setAppointments((prev) =>
        prev.map((a) => (a.id === apt.id ? { ...a, status: "confirmed" } : a)),
      );
      if (detailsApt && detailsApt.id === apt.id) {
        setDetailsApt({ ...detailsApt, status: "confirmed" });
      }

      const phone = (apt.clientWhatsapp || "").replace(/\D/g, "");
      const msg = encodeURIComponent(
        `Sua reserva na Barbearia Rodrigues foi confirmada.\nData: ${new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR")}\nHorário: ${apt.time}\nChegue com 10 minutos de antecedência.`,
      );
      if (phone) window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank");
      setConfirmDialog({ open: false, apt: null });
      toast.success("Agendamento confirmado!");
    } catch {
      toast.error("Erro ao confirmar agendamento.");
    }
  };

  const handleComplete = async (apt: Appointment) => {
    try {
      await updateAppointment(apt.id, { status: "completed" });
      setAppointments((prev) =>
        prev.map((item) =>
          item.id === apt.id ? { ...item, status: "completed" } : item,
        ),
      );
      if (detailsApt?.id === apt.id) {
        setDetailsApt({ ...detailsApt, status: "completed" });
      }
      toast.success("Agendamento marcado como concluído.");
    } catch {
      toast.error("Não foi possível concluir o agendamento.");
    }
  };
  const handleCancel = async () => {
    await updateAppointment(cancelDialog.id, { status: "cancelled" });
    const apt = appointments.find((a) => a.id === cancelDialog.id);
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === cancelDialog.id ? { ...a, status: "cancelled" } : a,
      ),
    );
    if (detailsApt && detailsApt.id === cancelDialog.id) {
      setDetailsApt({ ...detailsApt, status: "cancelled" });
    }
    if (apt) {
      const phone = (apt.clientWhatsapp || "").replace(/\D/g, "");
      const msg = encodeURIComponent(
        `Sua reserva na Barbearia Rodrigues foi cancelada.\nMotivo: ${cancelReason || "Não informado"}\nEntre em contato para reagendar.`,
      );
      if (phone) window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank");
    }
    setCancelDialog({ open: false, id: "" });
    setCancelReason("");
    toast.success("Agendamento cancelado");
  };

  const handleEdit = async () => {
    await updateAppointment(editDialog.id, { time: editDialog.time });
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === editDialog.id ? { ...a, time: editDialog.time } : a,
      ),
    );
    const apt = appointments.find((a) => a.id === editDialog.id);
    if (detailsApt && detailsApt.id === editDialog.id) {
      setDetailsApt({ ...detailsApt, time: editDialog.time });
    }
    if (apt) {
      const phone = (apt.clientWhatsapp || "").replace(/\D/g, "");
      const msg = encodeURIComponent(
        `Sua reserva na Barbearia Rodrigues foi alterada.\nNovo horário: ${editDialog.time}\n${editDialog.obs ? `Observação: ${editDialog.obs}` : ""}\nChegue com 10 minutos de antecedência.`,
      );
      if (phone) window.open(`https://wa.me/55${phone}?text=${msg}`, "_blank");
    }
    setEditDialog({ open: false, id: "", time: "", obs: "" });
    toast.success("Agendamento alterado");
  };

  const handleDelete = async (id: string) => {
    await deleteAppointment(id);
    setAppointments((prev) => prev.filter((a) => a.id !== id));
    if (detailsApt && detailsApt.id === id) {
      setDetailsApt(null);
    }
    toast.success("Agendamento removido");
  };

  const filtered = appointments
    .filter(
      (a) =>
        (a.clientName?.toLowerCase() || "").includes(search.toLowerCase()) ||
        (a.clientWhatsapp || "").includes(search) ||
        (a.services || []).some((s) =>
          s.name?.toLowerCase().includes(search.toLowerCase()),
        ),
    )
    .filter((a) => (statusFilter === "all" ? true : a.status === statusFilter));

  return (
    <div suppressHydrationWarning className="min-w-0">
      {/* Header */}
      <header
        className="px-4 md:px-8 py-4 border-b border-[#242424] sticky top-0 bg-[#050505]/95 backdrop-blur-xl z-10"
        suppressHydrationWarning
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[#FFD500]" />
              Todos os Agendamentos
            </h2>
            <p className="text-xs md:text-sm text-[#A5A5A5]">
              {filtered.length} agendamento{filtered.length !== 1 ? "s" : ""}{" "}
              encontrado{filtered.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5A5A5]" />
              <Input
                className="bg-[#111111] border-[#242424] text-white rounded-xl pl-10 pr-4 py-2 text-sm w-full focus:border-[#FFD500]"
                placeholder="Buscar cliente, WhatsApp ou serviço..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1">
              <Filter className="h-4 w-4 text-[#A5A5A5] shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#111111] border border-[#242424] text-white rounded-xl px-3 py-2 text-sm focus:border-[#FFD500] focus:outline-none"
              >
                <option value="all">Todos</option>
                <option value="pending">Pendentes</option>
                <option value="confirmed">Confirmados</option>
                <option value="cancelled">Cancelados</option>
                <option value="completed">Concluídos</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <div
        className="p-4 md:p-8 max-w-7xl mx-auto w-full min-w-0"
        suppressHydrationWarning
      >
        {/* Mobile: Cards responsivos com toque para abrir detalhes completos */}
        <div className="flex flex-col gap-3 md:hidden">
          {filtered.map((apt) => (
            <div
              key={apt.id}
              className="bg-[#111111] border border-[#242424] hover:border-[#FFD500]/40 rounded-2xl p-4 flex flex-col gap-3 transition-colors shadow-lg"
            >
              {/* Top row: Cliente e Status */}
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDetailsApt(apt)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1 group cursor-pointer"
                  title="Clique para ver todos os detalhes"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FFD500]/15 flex items-center justify-center text-xs font-black text-[#FFD500] border border-[#FFD500]/30 shrink-0 group-hover:scale-105 transition-transform">
                    {(apt.clientName || "??")
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-sm text-white truncate group-hover:text-[#FFD500] transition-colors flex items-center gap-1">
                      {apt.clientName || "Cliente sem nome"}
                      <Eye className="h-3 w-3 text-[#A5A5A5] opacity-60 group-hover:opacity-100 shrink-0" />
                    </p>
                    <span className="text-[11px] text-[#A5A5A5] block">
                      Toque para abrir detalhes
                    </span>
                  </div>
                </button>

                <span
                  className={`flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border shrink-0 ${statusColors[apt.status] || ""}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[apt.status] || "bg-[#A5A5A5]"}`}
                  />
                  {statusLabels[apt.status] || apt.status}
                </span>
              </div>

              {/* Linha do WhatsApp dedicada e que não quebra */}
              <div className="pt-2 border-t border-[#242424] flex items-center justify-between gap-2">
                <span className="text-xs text-[#A5A5A5] font-semibold">
                  WhatsApp:
                </span>
                {apt.clientWhatsapp ? (
                  <a
                    href={`https://wa.me/55${apt.clientWhatsapp.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-white hover:text-green-400 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1B1B1B] border border-[#242424] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-green-400 shrink-0" />
                    <span className="font-mono tracking-tight">
                      {apt.clientWhatsapp}
                    </span>
                  </a>
                ) : (
                  <span className="text-xs text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-md">
                    Não informado
                  </span>
                )}
              </div>

              {/* Informações em grade */}
              <div className="grid grid-cols-2 gap-2.5 text-xs bg-[#1B1B1B]/60 p-3 rounded-xl border border-[#242424]">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                    Serviço
                  </span>
                  <p
                    className="font-bold text-white truncate"
                    title={apt.services?.map((s) => s.name).join(", ")}
                  >
                    {apt.services?.map((s) => s.name).join(" + ") || "—"}
                  </p>
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                    Data / Hora
                  </span>
                  <p className="font-bold text-white truncate">
                    {apt.date
                      ? new Date(apt.date + "T12:00:00").toLocaleDateString(
                          "pt-BR",
                        )
                      : "—"}{" "}
                    · <span className="text-[#FFD500]">{apt.time || "—"}</span>
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                    Valor
                  </span>
                  <p className="font-black text-[#FFD500]">
                    R$ {(apt.totalPrice || 0).toFixed(2).replace(".", ",")}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                    Pagamento
                  </span>
                  <p className="font-semibold text-white capitalize">
                    {paymentLabel(apt.paymentMethod) ||
                      apt.paymentMethod ||
                      "—"}
                  </p>
                </div>
              </div>

              {/* Ações */}
              {apt.status !== "cancelled" && apt.status !== "completed" && (
                <div className="flex gap-2 pt-1 border-t border-[#242424]">
                  <button
                    onClick={() => confirmAppointment(apt)}
                    className="flex-1 py-2 text-xs font-extrabold bg-green-500/15 text-green-400 hover:bg-green-500 hover:text-white rounded-xl transition-all flex items-center justify-center gap-1.5 border border-green-500/30"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Confirmar
                  </button>
                  <button
                    onClick={() => void handleComplete(apt)}
                    className="flex-1 py-2 text-xs font-extrabold bg-blue-500/15 text-blue-300 hover:bg-blue-500 hover:text-white rounded-xl transition-all flex items-center justify-center gap-1.5 border border-blue-500/30"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Concluir corte
                  </button>
                  <button
                    onClick={() =>
                      setEditDialog({
                        open: true,
                        id: apt.id,
                        time: apt.time,
                        obs: "",
                      })
                    }
                    className="flex-1 py-2 text-xs font-extrabold bg-[#FFD500]/15 text-[#FFD500] hover:bg-[#FFD500] hover:text-[#050505] rounded-xl transition-all flex items-center justify-center gap-1.5 border border-[#FFD500]/30"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Editar
                  </button>
                  <button
                    onClick={() => setCancelDialog({ open: true, id: apt.id })}
                    className="flex-1 py-2 text-xs font-extrabold bg-red-500/15 text-red-400 hover:bg-red-500 hover:text-white rounded-xl transition-all flex items-center justify-center gap-1.5 border border-red-500/30"
                  >
                    <X className="h-3.5 w-3.5" /> Cancelar
                  </button>
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="p-12 text-center text-[#A5A5A5] bg-[#111111] border border-[#242424] rounded-2xl">
              Nenhum agendamento encontrado.
            </div>
          )}
        </div>

        {/* Desktop: Table responsiva com overflow horizontal suave */}
        <div className="hidden md:block bg-[#111111] border border-[#242424] rounded-3xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[900px]">
              <thead>
                <tr className="bg-[#1B1B1B] text-[#A5A5A5] text-[11px] uppercase tracking-wider font-extrabold border-b border-[#242424]">
                  <th className="px-5 py-3.5">Cliente</th>
                  <th className="px-5 py-3.5">WhatsApp</th>
                  <th className="px-5 py-3.5">Serviço</th>
                  <th className="px-5 py-3.5">Data / Hora</th>
                  <th className="px-5 py-3.5">Valor</th>
                  <th className="px-5 py-3.5">Pagamento</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242424]">
                {filtered.map((apt) => (
                  <tr
                    key={apt.id}
                    className="hover:bg-[#1B1B1B]/60 transition-colors"
                  >
                    {/* Cliente (clicável para abrir modal com detalhes) */}
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setDetailsApt(apt)}
                        className="flex items-center gap-3 text-left group cursor-pointer max-w-[220px]"
                        title="Clique para ver todos os detalhes do cliente"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[#FFD500]/15 flex items-center justify-center text-xs font-black text-[#FFD500] border border-[#FFD500]/30 shrink-0 group-hover:scale-105 transition-transform">
                          {(apt.clientName || "??")
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <span className="font-extrabold text-sm text-white group-hover:text-[#FFD500] transition-colors truncate flex items-center gap-1">
                            {apt.clientName || "Cliente sem nome"}
                            <Eye className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-[#FFD500] shrink-0" />
                          </span>
                          <span className="text-[11px] text-[#A5A5A5] group-hover:underline">
                            Ver detalhes
                          </span>
                        </div>
                      </button>
                    </td>

                    {/* WhatsApp */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      {apt.clientWhatsapp ? (
                        <a
                          href={`https://wa.me/55${apt.clientWhatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1B1B1B] border border-[#242424] hover:border-green-500/50 text-white hover:text-green-400 font-mono text-xs transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-green-400 shrink-0" />
                          <span>{apt.clientWhatsapp}</span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold text-amber-400 bg-amber-500/10">
                          Não informado
                        </span>
                      )}
                    </td>

                    {/* Serviços (responsivo: badges empilhados ou lista clara) */}
                    <td className="px-5 py-4 max-w-[240px]">
                      <div className="flex flex-wrap gap-1">
                        {apt.services && apt.services.length > 0 ? (
                          apt.services.map((s, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-[#1B1B1B] text-[#FFD500] text-[10px] font-extrabold rounded-md border border-[#242424] whitespace-nowrap"
                            >
                              {s.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#A5A5A5]">—</span>
                        )}
                      </div>
                    </td>

                    {/* Data / Hora */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="text-xs font-extrabold text-white">
                          {apt.date
                            ? new Date(
                                apt.date + "T12:00:00",
                              ).toLocaleDateString("pt-BR")
                            : "—"}
                        </span>
                        <span className="text-[11px] font-bold text-[#FFD500]">
                          {apt.time || "—"}
                        </span>
                      </div>
                    </td>

                    {/* Valor */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="text-sm font-black text-[#FFD500]">
                        R$ {(apt.totalPrice || 0).toFixed(2).replace(".", ",")}
                      </span>
                    </td>

                    {/* Pagamento */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="text-xs font-semibold text-[#A5A5A5] capitalize">
                        {paymentLabel(apt.paymentMethod) ||
                          apt.paymentMethod ||
                          "—"}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-tight px-2.5 py-1 rounded-full border ${statusColors[apt.status] || ""}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${dotColors[apt.status] || "bg-[#A5A5A5]"}`}
                        />
                        {statusLabels[apt.status] || apt.status}
                      </span>
                    </td>

                    {/* Ações */}
                    <td className="px-5 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setDetailsApt(apt)}
                          className="p-2 bg-[#1B1B1B] text-white hover:text-[#FFD500] hover:border-[#FFD500]/50 border border-[#242424] transition-all rounded-xl"
                          title="Ver todas as informações"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                        {apt.status !== "cancelled" &&
                          apt.status !== "completed" && (
                            <>
                              <button
                                onClick={() => confirmAppointment(apt)}
                                className="p-2 bg-green-500/15 text-green-400 hover:bg-green-500 hover:text-white transition-all rounded-xl border border-green-500/30"
                                title="Confirmar via WhatsApp"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => void handleComplete(apt)}
                                className="p-2 bg-blue-500/15 text-blue-300 hover:bg-blue-500 hover:text-white transition-all rounded-xl border border-blue-500/30"
                                title="Marcar como concluído; contar corte na campanha"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() =>
                                  setEditDialog({
                                    open: true,
                                    id: apt.id,
                                    time: apt.time,
                                    obs: "",
                                  })
                                }
                                className="p-2 bg-[#FFD500]/15 text-[#FFD500] hover:bg-[#FFD500] hover:text-[#050505] transition-all rounded-xl border border-[#FFD500]/30"
                                title="Editar horário"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() =>
                                  setCancelDialog({ open: true, id: apt.id })
                                }
                                className="p-2 bg-red-500/15 text-red-400 hover:bg-red-500 hover:text-white transition-all rounded-xl border border-red-500/30"
                                title="Cancelar agendamento"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="p-12 text-center text-[#A5A5A5]">
              Nenhum agendamento encontrado.
            </div>
          )}
          <div className="p-5 border-t border-[#242424] flex items-center justify-between text-xs text-[#A5A5A5]">
            <span>
              Exibindo {filtered.length} agendamento
              {filtered.length !== 1 ? "s" : ""}
            </span>
            <span className="text-[11px]">
              Dica: clique no nome do cliente para ver todas as informações
              detalhadas.
            </span>
          </div>
        </div>
      </div>

      {/* MODAL COMPLETO: Detalhes do Cliente e Agendamento */}
      <Dialog
        open={!!detailsApt}
        onOpenChange={(open) => !open && setDetailsApt(null)}
      >
        <DialogContent className="bg-[#111111] border-[#242424] text-white w-[calc(100vw-1rem)] max-w-2xl h-[calc(100dvh-1rem)] sm:h-auto max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-2rem)] overflow-hidden flex flex-col p-4 sm:p-6">
          {detailsApt && (
            <>
              <DialogHeader className="shrink-0 pr-8">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFD500] text-[#050505] font-black text-base flex items-center justify-center shrink-0">
                    {(detailsApt.clientName || "??")
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <DialogTitle className="text-xl font-extrabold text-white truncate">
                      {detailsApt.clientName || "Cliente"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-[#A5A5A5]">
                      Detalhes completos do agendamento
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="min-h-0 flex-1 overflow-y-auto space-y-4 my-2 text-sm overscroll-contain">
                {/* Status + ID */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#1B1B1B] border border-[#242424]">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                      Status Atual
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-extrabold uppercase mt-0.5 px-2.5 py-0.5 rounded-full border ${statusColors[detailsApt.status] || ""}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${dotColors[detailsApt.status] || "bg-[#A5A5A5]"}`}
                      />
                      {statusLabels[detailsApt.status] || detailsApt.status}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                      Criado em
                    </span>
                    <span className="text-xs text-white">
                      {detailsApt.createdAt
                        ? new Date(detailsApt.createdAt).toLocaleDateString(
                            "pt-BR",
                          )
                        : "—"}
                    </span>
                  </div>
                </div>

                {/* Contatos do Cliente */}
                <div className="p-4 rounded-xl bg-[#1B1B1B] border border-[#242424] space-y-2.5">
                  <span className="text-xs uppercase font-extrabold text-[#FFD500] tracking-wider block">
                    Dados do Cliente
                  </span>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="text-xs text-[#A5A5A5]">E-mail</span>
                    <span className="text-xs font-semibold text-white break-all sm:text-right sm:min-w-0">
                      {detailsApt.clientEmail || "Não informado"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <span className="text-xs text-[#A5A5A5]">WhatsApp</span>
                    {detailsApt.clientWhatsapp ? (
                      <a
                        href={`https://wa.me/55${detailsApt.clientWhatsapp.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-green-400 hover:underline flex items-center gap-1 break-all"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {detailsApt.clientWhatsapp}
                      </a>
                    ) : (
                      <span className="text-xs text-amber-400 font-bold">
                        Não informado
                      </span>
                    )}
                  </div>
                </div>

                {/* Serviços Solicitados */}
                <div className="p-4 rounded-xl bg-[#1B1B1B] border border-[#242424] space-y-2">
                  <span className="text-xs uppercase font-extrabold text-[#FFD500] tracking-wider block">
                    Serviços Solicitados ({detailsApt.services?.length || 0})
                  </span>
                  <div className="flex flex-col gap-2">
                    {detailsApt.services && detailsApt.services.length > 0 ? (
                      detailsApt.services.map((s, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded-lg bg-[#111111] border border-[#242424] text-xs"
                        >
                          <span className="font-bold text-white min-w-0 break-words">{s.name}</span>
                          <span className="text-[#FFD500] font-black whitespace-nowrap shrink-0">
                            R$ {(s.price || 0).toFixed(2).replace(".", ",")}
                          </span>
                        </div>
                      ))
                    ) : (
                      <span className="text-xs text-[#A5A5A5]">
                        Nenhum serviço listado
                      </span>
                    )}
                  </div>
                </div>

                {/* Data, Horário, Valor e Pagamento */}
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#1B1B1B] border border-[#242424]">
                    <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                      Data do Atendimento
                    </span>
                    <p className="font-bold text-white text-xs mt-0.5">
                      {detailsApt.date
                        ? new Date(
                            detailsApt.date + "T12:00:00",
                          ).toLocaleDateString("pt-BR", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                          })
                        : "—"}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#1B1B1B] border border-[#242424]">
                    <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                      Horário Marcado
                    </span>
                    <p className="font-black text-[#FFD500] text-sm mt-0.5">
                      {detailsApt.time || "—"}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#1B1B1B] border border-[#242424]">
                    <span className="text-[10px] uppercase font-bold text-[#A5A5A5] block">
                      Modo de Pagamento
                    </span>
                    <p className="font-semibold text-white text-xs capitalize mt-0.5">
                      {paymentLabel(detailsApt.paymentMethod) ||
                        detailsApt.paymentMethod}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#1B1B1B] border border-[#FFD500]/40">
                    <span className="text-[10px] uppercase font-bold text-[#FFD500] block">
                      Valor Total
                    </span>
                    <p className="font-black text-base text-[#FFD500] mt-0.5">
                      R${" "}
                      {(detailsApt.totalPrice || 0)
                        .toFixed(2)
                        .replace(".", ",")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Botões de Ação dentro do Modal */}
              <DialogFooter className="shrink-0 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2 pt-3 border-t border-[#242424]">
                {detailsApt.status !== "cancelled" &&
                  detailsApt.status !== "completed" && (
                    <>
                      <Button
                        onClick={() => {
                          confirmAppointment(detailsApt);
                        }}
                        className="w-full min-w-0 h-auto min-h-10 whitespace-normal bg-green-600 hover:bg-green-700 text-white font-bold text-xs"
                      >
                        <MessageCircle className="h-4 w-4 mr-1.5" /> Confirmar
                        via WhatsApp
                      </Button>
                      <Button
                        onClick={() => void handleComplete(detailsApt)}
                        className="w-full min-w-0 h-auto min-h-10 whitespace-normal bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1.5" /> Marcar como
                        concluído
                      </Button>
                      <Button
                        onClick={() => {
                          setEditDialog({
                            open: true,
                            id: detailsApt.id,
                            time: detailsApt.time,
                            obs: "",
                          });
                        }}
                        className="w-full min-w-0 h-auto min-h-10 whitespace-normal bg-[#FFD500] hover:bg-[#FFD500]/90 text-[#050505] font-extrabold text-xs"
                      >
                        <Pencil className="h-4 w-4 mr-1.5" /> Editar Horário
                      </Button>
                      <Button
                        onClick={() => {
                          setCancelDialog({ open: true, id: detailsApt.id });
                        }}
                        variant="destructive"
                        className="w-full min-w-0 h-auto min-h-10 whitespace-normal font-bold text-xs"
                      >
                        <X className="h-4 w-4 mr-1.5" /> Cancelar
                      </Button>
                    </>
                  )}
                <Button
                  variant="outline"
                  onClick={() => setDetailsApt(null)}
                  className="w-full min-w-0 border-[#242424] bg-[#1B1B1B] text-white hover:bg-[#242424]"
                >
                  Fechar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog
        open={cancelDialog.open}
        onOpenChange={(open) => setCancelDialog({ ...cancelDialog, open })}
      >
        <DialogContent className="bg-[#111111] border-[#242424] text-white">
          <DialogHeader>
            <DialogTitle>Cancelar Agendamento</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <label className="text-sm font-medium text-[#A5A5A5]">
              Motivo do cancelamento (opcional)
            </label>
            <Textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Informe o motivo para o cliente..."
              className="bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelDialog({ open: false, id: "" })}
              className="border-[#242424] bg-[#1B1B1B] text-white"
            >
              Voltar
            </Button>
            <Button
              onClick={handleCancel}
              className="bg-destructive text-destructive-foreground font-bold"
            >
              Cancelar Agendamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={editDialog.open}
        onOpenChange={(open) => setEditDialog({ ...editDialog, open })}
      >
        <DialogContent className="bg-[#111111] border-[#242424] text-white">
          <DialogHeader>
            <DialogTitle>Alterar Horário do Agendamento</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium text-[#A5A5A5]">
                Novo Horário
              </label>
              <select
                value={editDialog.time}
                onChange={(e) =>
                  setEditDialog({ ...editDialog, time: e.target.value })
                }
                className="w-full mt-1 bg-[#1B1B1B] border border-[#242424] rounded-xl px-3 py-2 text-sm text-white focus:border-[#FFD500] focus:outline-none"
              >
                {[
                  "09:00",
                  "09:30",
                  "10:00",
                  "10:30",
                  "11:00",
                  "11:30",
                  "13:00",
                  "13:30",
                  "14:00",
                  "14:30",
                  "15:00",
                  "15:30",
                  "16:00",
                  "16:30",
                  "17:00",
                ].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-[#A5A5A5]">
                Observação
              </label>
              <Textarea
                value={editDialog.obs}
                onChange={(e) =>
                  setEditDialog({ ...editDialog, obs: e.target.value })
                }
                placeholder="Ex: adiantado 30 minutos a pedido do cliente..."
                className="bg-[#1B1B1B] border-[#242424] text-white focus:border-[#FFD500]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                setEditDialog({ open: false, id: "", time: "", obs: "" })
              }
              className="border-[#242424] bg-[#1B1B1B] text-white"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleEdit}
              className="bg-[#FFD500] text-[#050505] font-extrabold"
            >
              Salvar Alteração
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog */}
      <Dialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
      >
        <DialogContent className="bg-[#111111] border-[#242424] text-white">
          <DialogHeader>
            <DialogTitle>Confirmar Agendamento</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <p className="text-sm text-[#A5A5A5]">
              Deseja confirmar o agendamento de{" "}
              <strong className="text-white">
                {confirmDialog.apt?.clientName}
              </strong>
              ?
            </p>
            <div className="text-xs text-[#A5A5A5] bg-[#1B1B1B] p-3.5 rounded-xl border border-[#242424] space-y-1">
              <p>
                <strong className="text-white">WhatsApp:</strong>{" "}
                <span className="font-mono text-[#FFD500] font-bold">
                  {confirmDialog.apt?.clientWhatsapp || "Não informado"}
                </span>
              </p>
              <p className="text-[11px] text-[#A5A5A5]">
                Uma janela do WhatsApp será aberta com a mensagem pronta de
                confirmação para o cliente.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDialog({ open: false, apt: null })}
              className="border-[#242424] bg-[#1B1B1B] text-white"
            >
              Voltar
            </Button>
            <Button
              onClick={handleActualConfirm}
              className="bg-green-600 hover:bg-green-700 text-white font-bold"
            >
              Confirmar e Enviar WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
