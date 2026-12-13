import type { WorkingDay } from "@/lib/types"

function toMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return hour * 60 + minute
}

export function getWorkingDaySlots(day: WorkingDay, appointmentDuration = day.slotDuration || 40): string[] {
  if (!day.isOpen) return []

  const start = toMinutes(day.start)
  const end = toMinutes(day.end)
  const interval = Number(day.slotDuration) || 40
  const duration = Number(appointmentDuration)
  if (start === null || end === null || start >= end || interval <= 0 || duration <= 0) return []

  const lunchStart = day.lunchStart ? toMinutes(day.lunchStart) : null
  const lunchEnd = day.lunchEnd ? toMinutes(day.lunchEnd) : null
  const hasLunch = lunchStart !== null && lunchEnd !== null && lunchStart < lunchEnd
  const slots: string[] = []

  for (let slotStart = start; slotStart + duration <= end; slotStart += interval) {
    const slotEnd = slotStart + duration
    if (hasLunch && slotStart < lunchEnd! && slotEnd > lunchStart!) continue
    slots.push(`${String(Math.floor(slotStart / 60)).padStart(2, "0")}:${String(slotStart % 60).padStart(2, "0")}`)
  }

  return slots
}

export function getDefaultWorkingDay(dayOfWeek: number): WorkingDay {
  return {
    isOpen: dayOfWeek === 6,
    start: "09:00",
    end: "17:00",
    lunchStart: "12:00",
    lunchEnd: "13:00",
    slotDuration: 40,
  }
}
