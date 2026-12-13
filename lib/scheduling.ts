import type { WorkingDay } from "@/lib/types"

function toMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return hour * 60 + minute
}

export function getWorkingDaySlots(day: WorkingDay): string[] {
  if (!day.isOpen) return []

  const start = toMinutes(day.start)
  const end = toMinutes(day.end)
  if (start === null || end === null || start > end) return []

  const lunchStart = day.lunchStart ? toMinutes(day.lunchStart) : null
  const lunchEnd = day.lunchEnd ? toMinutes(day.lunchEnd) : null
  const hasLunch = lunchStart !== null && lunchEnd !== null && lunchStart < lunchEnd
  const slotMinutes = [...new Set((day.slotMinutes?.length ? day.slotMinutes : [0, 40])
    .filter((minute) => Number.isInteger(minute) && minute >= 0 && minute < 60))].sort((a, b) => a - b)
  const slots: string[] = []

  for (let hour = Math.floor(start / 60); hour * 60 <= end; hour++) {
    for (const minute of slotMinutes) {
      const slotStart = hour * 60 + minute
      if (slotStart < start || slotStart > end) continue
      if (hasLunch && slotStart >= lunchStart! && slotStart < lunchEnd!) continue
      slots.push(`${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`)
    }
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
    slotMinutes: [0, 40],
  }
}

export function getCurrentBusinessDateTime() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date())
  const value = (type: string) => parts.find((part) => part.type === type)?.value || "00"
  return {
    date: `${value("year")}-${value("month")}-${value("day")}`,
    time: `${value("hour")}:${value("minute")}`,
  }
}
