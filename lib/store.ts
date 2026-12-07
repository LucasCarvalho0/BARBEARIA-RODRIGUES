/**
 * store.ts — Camada de acesso a dados via API Routes (Prisma + PostgreSQL)
 * Todas as funções async fazem fetch para /api/* no servidor.
 * Funções síncronas de localStorage são mantidas para sessão do usuário.
 */

import type {
  Service,
  Appointment,
  User,
  VipPlan,
  BusinessSettings,
  WorkingDay,
} from "./types"

// ─── Chaves localStorage ───────────────────────────────────────────────────
const USER_KEY = "br_user"
const REMEMBERED_EMAIL_KEY = "br_remembered_client_email_v2"
const LEGACY_REMEMBERED_EMAIL_KEY = "br_remembered_email"

// ─── Default values ────────────────────────────────────────────────────────
export const defaultSettings: BusinessSettings = {
  name: "Nome da Barbearia",
  phone: "(24) 99859-7539",
  whatsapp: "(24) 99859-7539",
  address: "Endereço da Barbearia",
  description: "Descrição da sua barbearia.",
  instagram: "@seuinstagram",
  vipPlanName: "VIP",
  vipPrice: 130,
  pixKey: "barbeariarodrigues2026@gmail.com",
  workingHours: {
    0: { isOpen: false, start: "09:00", end: "17:00", lunchStart: "12:00", lunchEnd: "13:00", slotDuration: 60 },
    1: { isOpen: false, start: "09:00", end: "17:00", lunchStart: "12:00", lunchEnd: "13:00", slotDuration: 60 },
    2: { isOpen: false, start: "09:00", end: "17:00", lunchStart: "12:00", lunchEnd: "13:00", slotDuration: 60 },
    3: { isOpen: false, start: "09:00", end: "17:00", lunchStart: "12:00", lunchEnd: "13:00", slotDuration: 60 },
    4: { isOpen: false, start: "09:00", end: "17:00", lunchStart: "12:00", lunchEnd: "13:00", slotDuration: 60 },
    5: { isOpen: false, start: "09:00", end: "17:00", lunchStart: "12:00", lunchEnd: "13:00", slotDuration: 60 },
    6: { isOpen: true,  start: "09:00", end: "17:00", lunchStart: "12:00", lunchEnd: "13:00", slotDuration: 60 },
  },
  specialDates: [],
  planTiers: {
    simples: {
      name: "Plano Simples",
      subtitle: "Corte + Pigmentação",
      price: 120,
      includes: ["4 cortes de cabelo (1 por sábado)", "2 pigmentações no mês"],
    },
    completo: {
      name: "Plano Completo",
      subtitle: "Corte + Barba + Pigmentação",
      price: 150,
      includes: ["4 cortes de cabelo (1 por sábado)", "4 barbas (1 por sábado)", "2 pigmentações no mês"],
    },
  },
}

const defaultServices: Service[] = [
  { id: "1", name: "Máquina",        description: "Corte prático e rápido feito inteiramente na máquina.",            price: 30,  duration: 20,  icon: "content_cut",    active: true },
  { id: "2", name: "Tesoura",        description: "Corte clássico e detalhado feito inteiramente na tesoura.",         price: 33,  duration: 30,  icon: "content_cut",    active: true },
  { id: "3", name: "Corte Navalhado",description: "Corte com acabamento ultra liso utilizando navalha.",              price: 30,  duration: 30,  icon: "content_cut",    active: true },
  { id: "4", name: "Pezinho",        description: "Acabamento e contorno do cabelo para um visual sempre limpo.",     price: 10,  duration: 15,  icon: "face",           active: true },
  { id: "5", name: "Barba",          description: "Aparagem e modelagem completa da barba.",                          price: 15,  duration: 20,  icon: "face",           active: true },
  { id: "6", name: "Pigmentação",    description: "Técnica para realçar o contorno do cabelo e barba.",               price: 15,  duration: 20,  icon: "palette",        active: true },
  { id: "7", name: "Sobrancelha",    description: "Design e limpeza das sobrancelhas com navalha.",                   price: 10,  duration: 15,  icon: "visibility",     active: true },
  { id: "8", name: "Luzes a partir de", description: "Mechas descoloridas para iluminar o visual.",                  price: 40,  duration: 60,  icon: "wb_incandescent",active: true },
  { id: "9", name: "Nevou",          description: "Descoloração total dos fios para o efeito platinado global.",      price: 100, duration: 120, icon: "ac_unit",        active: true },
  { id: "10", name: "Coloração",     description: "Aplicação de cor para cobrir fios brancos ou mudar o tom.",       price: 30,  duration: 60,  icon: "color_lens",     active: true },
]

// ─── Plan Tiers ────────────────────────────────────────────────────────────
export const DEFAULT_PLAN_TIERS = defaultSettings.planTiers!
export type PlanTierId = "simples" | "completo"
export function getEffectivePlanTiers(settings: BusinessSettings | null) {
  return settings?.planTiers || DEFAULT_PLAN_TIERS
}

// ─── Helpers localStorage (cliente apenas) ─────────────────────────────────
function normalizeStr(str: string): string {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
}

function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue
  try {
    const stored = localStorage.getItem(key)
    if (!stored || stored === "null" || stored === "undefined") return defaultValue
    return JSON.parse(stored) as T
  } catch {
    return defaultValue
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return
  localStorage.setItem(key, JSON.stringify(value))
}

// ─── Helper fetch ──────────────────────────────────────────────────────────
async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || res.statusText)
  }
  return res.json() as Promise<T>
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICES
// ═══════════════════════════════════════════════════════════════════════════

export async function getServices(): Promise<Service[]> {
  try {
    return await apiFetch<Service[]>("/api/services")
  } catch (error: any) {
    console.error("getServices error:", error.message)
    return defaultServices
  }
}

export async function saveServices(services: Service[]): Promise<void> {
  await apiFetch("/api/services", {
    method: "POST",
    body: JSON.stringify(services),
  })
}

// ═══════════════════════════════════════════════════════════════════════════
// APPOINTMENTS
// ═══════════════════════════════════════════════════════════════════════════

export async function getAppointments(): Promise<Appointment[]> {
  try {
    const data = await apiFetch<any[]>("/api/appointments")
    return data.map((a) => ({
      ...a,
      services: Array.isArray(a.services) ? a.services : JSON.parse(a.services || "[]"),
    })) as Appointment[]
  } catch (error: any) {
    console.error("getAppointments error:", error.message)
    return []
  }
}

export async function saveAppointment(appointment: Appointment): Promise<void> {
  await apiFetch("/api/appointments", {
    method: "POST",
    body: JSON.stringify(appointment),
  })
}

export async function updateAppointment(id: string, updates: Partial<Appointment>): Promise<void> {
  await apiFetch(`/api/appointments/${id}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  })
}

export async function deleteAppointment(id: string): Promise<void> {
  await apiFetch(`/api/appointments/${id}`, { method: "DELETE" })
}

// ═══════════════════════════════════════════════════════════════════════════
// USERS
// ═══════════════════════════════════════════════════════════════════════════

export async function getUsers(): Promise<User[]> {
  try {
    return await apiFetch<User[]>("/api/users")
  } catch (error: any) {
    console.error("getUsers error:", error.message)
    return []
  }
}

export async function deleteUser(id: string): Promise<void> {
  await apiFetch(`/api/users/${id}`, { method: "DELETE" })
}

export async function updateUserProfile(id: string, updates: { whatsapp?: string; name?: string }): Promise<User> {
  const updated = await apiFetch<User>(`/api/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  })
  const current = getCurrentUser()
  if (current && current.id === id) {
    setCurrentUser({ ...current, ...updated })
  }
  return updated
}

export async function loginUser(email: string, password: string): Promise<User | null> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })

  if (res.status === 401) {
    const body = await res.json().catch(() => ({}))
    // Retorna null com a mensagem para a UI mostrar
    throw new Error(body.error || "Credenciais inválidas")
  }

  if (!res.ok) {
    throw new Error("Erro ao conectar ao servidor")
  }

  return res.json() as Promise<User>
}

// ─── Sessão local ──────────────────────────────────────────────────────────
export function getCurrentUser(): User | null {
  return getFromStorage(USER_KEY, null)
}

export function setCurrentUser(user: User | null): void {
  setToStorage(USER_KEY, user)
}

/**
 * Sincroniza a sessão do Better Auth (cookie no servidor) para o localStorage.
 * Essencial após login OAuth (Google), onde o redirect volta sem localStorage preenchido.
 */
export async function syncCurrentUser(): Promise<User | null> {
  try {
    const res = await fetch("/api/auth/get-session", {
      credentials: "include",
      cache: "no-store",
    })
    if (!res.ok) {
      setCurrentUser(null)
      return null
    }
    const data = await res.json()
    if (data?.user) {
      const synced: User = {
        id: data.user.id,
        name: data.user.name || "Cliente",
        email: data.user.email,
        whatsapp: data.user.whatsapp || "",
        role: data.user.role === "admin" ? "admin" : "client",
      }
      setCurrentUser(synced)
      return synced
    }
  } catch {}
  setCurrentUser(null)
  return null
}

export function getRememberedEmail(): string {
  if (typeof window === "undefined") return ""
  // Remove the shared legacy value, which could contain the administrator's email.
  localStorage.removeItem(LEGACY_REMEMBERED_EMAIL_KEY)
  return localStorage.getItem(REMEMBERED_EMAIL_KEY) || ""
}

export function setRememberedEmail(email: string): void {
  if (typeof window === "undefined") return
  localStorage.removeItem(LEGACY_REMEMBERED_EMAIL_KEY)
  const normalizedEmail = email.trim().toLowerCase()
  if (normalizedEmail) localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail)
  else localStorage.removeItem(REMEMBERED_EMAIL_KEY)
}

// ═══════════════════════════════════════════════════════════════════════════
// VIP PLANS
// ═══════════════════════════════════════════════════════════════════════════

export async function getVipPlans(): Promise<VipPlan[]> {
  try {
    const data = await apiFetch<any[]>("/api/vip-plans")
    return data.map((p) => ({
      ...p,
      selectedSaturdays: Array.isArray(p.selectedSaturdays)
        ? p.selectedSaturdays
        : p.selectedSaturdays
        ? JSON.parse(p.selectedSaturdays)
        : [],
    })) as VipPlan[]
  } catch (error: any) {
    console.error("getVipPlans error:", error.message)
    return []
  }
}

export async function saveVipPlan(plan: VipPlan): Promise<void> {
  await apiFetch("/api/vip-plans", {
    method: "POST",
    body: JSON.stringify(plan),
  })
}

export async function updateVipPlan(id: string, updates: Partial<VipPlan>): Promise<void> {
  await apiFetch(`/api/vip-plans/${id}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  })
}

// ═══════════════════════════════════════════════════════════════════════════
// SETTINGS — Datas bloqueadas
// ═══════════════════════════════════════════════════════════════════════════

export async function getBlockedDates(): Promise<string[]> {
  try {
    const data = await apiFetch<string[] | null>("/api/settings/blocked_dates")
    return data || []
  } catch (error: any) {
    console.error("getBlockedDates error:", error.message)
    return []
  }
}

export async function setBlockedDates(dates: string[]): Promise<void> {
  await apiFetch("/api/settings/blocked_dates", {
    method: "PUT",
    body: JSON.stringify(dates),
  })
}

// ═══════════════════════════════════════════════════════════════════════════
// SETTINGS — Configurações do negócio
// ═══════════════════════════════════════════════════════════════════════════

export async function getBusinessSettings(): Promise<BusinessSettings> {
  try {
    const data = await apiFetch<BusinessSettings | null>("/api/settings/business_settings")
    if (!data) return defaultSettings

    // Garantir workingHours completo
    const settings = { ...defaultSettings, ...data }
    if (!settings.workingHours) settings.workingHours = defaultSettings.workingHours
    for (let i = 0; i <= 6; i++) {
      if (!settings.workingHours[i]) {
        settings.workingHours[i] = { ...defaultSettings.workingHours[i] }
      }
    }
    return settings
  } catch (error: any) {
    console.error("getBusinessSettings error:", error.message)
    return defaultSettings
  }
}

export async function saveBusinessSettings(settings: BusinessSettings): Promise<void> {
  await apiFetch("/api/settings/business_settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  })
}

// ═══════════════════════════════════════════════════════════════════════════
// RESET / CLEAR
// ═══════════════════════════════════════════════════════════════════════════

export async function resetSystemData(): Promise<void> {
  // Apaga via fetch para cada entidade
  const [appointments, users, vipPlans] = await Promise.all([
    getAppointments(),
    getUsers(),
    getVipPlans(),
  ])
  await Promise.all([
    ...appointments.map((a) => deleteAppointment(a.id)),
    ...users.map((u) => deleteUser(u.id)),
    // VIP plans: usar updateVipPlan para cancelar ou apagar via DELETE
  ])
  await setBlockedDates([])
  localStorage.clear()
  window.location.reload()
}

export function clearAllData(): void {
  if (typeof window === "undefined") return
  localStorage.clear()
  window.location.reload()
}

// ═══════════════════════════════════════════════════════════════════════════
// VIP OCCUPIED SLOTS
// ═══════════════════════════════════════════════════════════════════════════

export async function getVipOccupiedSlots(monthName: string, year: number): Promise<string[]> {
  const [plans, appointments] = await Promise.all([getVipPlans(), getAppointments()])

  const MONTHS_PT = [
    "janeiro","fevereiro","marco","abril","maio","junho",
    "julho","agosto","setembro","outubro","novembro","dezembro",
  ]
  const targetMonthNormalized = normalizeStr(monthName)
  const targetMonthIndex = MONTHS_PT.indexOf(targetMonthNormalized)
  if (targetMonthIndex === -1) return []

  const vipTimes = plans
    .filter(
      (p) =>
        normalizeStr(p.month || "") === targetMonthNormalized &&
        p.year === year &&
        (p.status === "active" || p.status === "pending")
    )
    .map((p) => p.fixedTime)

  const appointmentTimes = appointments
    .filter((a) => {
      if (a.status === "cancelled" || !a.date) return false
      const d = new Date(a.date + "T12:00:00")
      if (isNaN(d.getTime())) return false
      return d.getFullYear() === year && d.getMonth() === targetMonthIndex && d.getDay() === 6
    })
    .map((a) => a.time)

  return Array.from(new Set([...vipTimes, ...appointmentTimes]))
}

// ═══════════════════════════════════════════════════════════════════════════
// TIME SLOTS
// ═══════════════════════════════════════════════════════════════════════════

export function getSlotsForWorkingDay(day: WorkingDay): string[] {
  if (!day.isOpen) return []
  const slots: string[] = []
  const [startHour, startMin] = day.start.split(":").map(Number)
  const [endHour, endMin] = day.end.split(":").map(Number)
  let current = new Date(2000, 0, 1, startHour, startMin)
  const end = new Date(2000, 0, 1, endHour, endMin)

  // O horário de fechamento também pode ser escolhido como início do último atendimento.
  while (current <= end) {
    const hh = current.getHours().toString().padStart(2, "0")
    const mm = current.getMinutes().toString().padStart(2, "0")
    const time = `${hh}:${mm}`
    let isLunch = false
    if (day.lunchStart && day.lunchEnd) {
      const [lsH, lsM] = day.lunchStart.split(":").map(Number)
      const [leH, leM] = day.lunchEnd.split(":").map(Number)
      const lunchStart = new Date(2000, 0, 1, lsH, lsM)
      const lunchEnd = new Date(2000, 0, 1, leH, leM)
      if (current >= lunchStart && current < lunchEnd) isLunch = true
    }
    if (!isLunch) slots.push(time)
    current.setMinutes(current.getMinutes() + (day.slotDuration || 30))
  }
  return slots
}

export interface TimeSlotAvailability {
  allSlots: string[]
  availableSlots: string[]
  bookedSlots: string[]
}

export async function getTimeSlotAvailability(date: string): Promise<TimeSlotAvailability> {
  const [availability, settings] = await Promise.all([
    apiFetch<{ bookedSlots: string[] }>(
      `/api/appointments/availability?date=${encodeURIComponent(date)}`,
      { cache: "no-store" },
    ),
    getBusinessSettings(),
  ])

  const d = new Date(`${date}T12:00:00`)
  const dayOfWeek = d.getDay()
  const specialDate = settings.specialDates?.find((sd) => sd.date === date)
  let hours: WorkingDay | null = null

  if (specialDate) {
    if (specialDate.isOpen) {
      hours = {
        isOpen: true,
        start: specialDate.start,
        end: specialDate.end,
        lunchStart: specialDate.lunchStart,
        lunchEnd: specialDate.lunchEnd,
        slotDuration: settings.workingHours[dayOfWeek]?.slotDuration || 60,
      }
    } else {
      return { allSlots: [], availableSlots: [], bookedSlots: [] }
    }
  } else {
    const standardHours = settings.workingHours[dayOfWeek]
    if (standardHours?.isOpen) hours = standardHours
    else return { allSlots: [], availableSlots: [], bookedSlots: [] }
  }

  if (!hours) return { allSlots: [], availableSlots: [], bookedSlots: [] }

  const allSlots = getSlotsForWorkingDay(hours)
  const occupied = new Set(availability.bookedSlots)

  const bookedSlots = allSlots.filter((slot) => occupied.has(slot))
  const availableSlots = allSlots.filter((slot) => !occupied.has(slot))
  return { allSlots, availableSlots, bookedSlots }
}

export async function getAvailableTimeSlots(date: string): Promise<string[]> {
  return (await getTimeSlotAvailability(date)).availableSlots
}

export interface ChristmasPromotionProgress {
  campaign: string
  startDate: string
  endDate: string
  active: boolean
  startsLater: boolean
  completedCuts: number
  cutGoal: number
  cutProgress: number
  earnedRewards: number
  usedRewards: number
  availableRewards: number
  rewards: { date: string; time: string; status: string }[]
}

export async function getChristmasPromotionProgress(): Promise<ChristmasPromotionProgress> {
  return apiFetch<ChristmasPromotionProgress>("/api/promotions/christmas-2026/progress", {
    cache: "no-store",
  })
}

// ═══════════════════════════════════════════════════════════════════════════
// SATURDAY UTILS
// ═══════════════════════════════════════════════════════════════════════════

export function getSaturdaysForMonth(year: number, month: number): Date[] {
  const saturdays: Date[] = []
  const date = new Date(year, month, 1)
  while (date.getMonth() === month) {
    if (date.getDay() === 6) saturdays.push(new Date(date))
    date.setDate(date.getDate() + 1)
  }
  return saturdays
}

export async function getUpcomingSaturdays(count: number = 16): Promise<Date[]> {
  const dates: Date[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const current = new Date(today)

  const [blockedDates, settings] = await Promise.all([
    getBlockedDates(),
    getBusinessSettings(),
  ])

  const maxDate = new Date(today)
  maxDate.setMonth(maxDate.getMonth() + 6)

  while (dates.length < count && current < maxDate) {
    const dateStr = current.toISOString().split("T")[0]
    const dayOfWeek = current.getDay()

    if (blockedDates.includes(dateStr)) {
      current.setDate(current.getDate() + 1)
      continue
    }

    const specialDate = settings.specialDates?.find((sd) => sd.date === dateStr)
    if (specialDate) {
      if (specialDate.isOpen) dates.push(new Date(current))
    } else {
      const dayConfig = settings.workingHours[dayOfWeek]
      if (dayConfig?.isOpen) dates.push(new Date(current))
    }
    current.setDate(current.getDate() + 1)
  }
  return dates
}
