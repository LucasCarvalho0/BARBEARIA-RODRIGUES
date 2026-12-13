export interface Service {
  id: string
  name: string
  description: string
  price: number
  duration: number
  icon: string
  active: boolean
}

export interface Appointment {
  id: string
  clientName: string
  clientEmail: string
  clientWhatsapp: string
  barber: string
  services: Service[]
  date: string
  time: string
  totalPrice: number
  paymentMethod: "pix" | "credit" | "debit" | "cash" | `promo_natal_${number}`
  promotion?: string
  status: "pending" | "confirmed" | "cancelled" | "completed"
  createdAt: string
}

export interface User {
  id: string
  name: string
  email: string
  whatsapp: string
  role: "client" | "admin"
}

export interface VipPlan {
  id: string
  clientName: string
  clientEmail: string
  clientWhatsapp: string
  month: string
  year: number
  fixedTime: string
  price: number
  status: "pending" | "active" | "expired" | "cancelled"
  createdAt: string
  planType?: "simples" | "completo"
  usedCuts?: number
  usedBarba?: number
  usedPigmentacao?: number
  selectedSaturdays?: string[]
}

export interface WorkingDay {
  isOpen: boolean
  start: string
  end: string
  lunchStart?: string
  lunchEnd?: string
  slotDuration: number
  slotMinutes?: number[]
}

export interface SpecialDate {
  id: string
  date: string
  name: string
  isOpen: boolean
  start: string
  end: string
  lunchStart?: string
  lunchEnd?: string
}

export interface PlanTierConfig {
  name: string
  subtitle: string
  price: number
  includes: string[]
}

export interface BusinessSettings {
  name: string
  phone: string
  whatsapp: string
  address: string
  description: string
  instagram?: string
  vipPlanName: string
  vipPrice: number
  pixKey: string
  workingHours: Record<number, WorkingDay> // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  specialDates: SpecialDate[]
  planTiers?: {
    simples: PlanTierConfig
    completo: PlanTierConfig
  }
}
