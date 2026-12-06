export const CHRISTMAS_CUT_GOAL = 10

export function getSaoPauloDate(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date())
}

export function getChristmasCampaign(today = getSaoPauloDate()) {
  const year = Number(today.slice(0, 4))
  const startDate = `${year}-12-01`
  const endDate = `${year}-12-31`
  return {
    year,
    key: `christmas_${year}`,
    paymentMethod: `promo_natal_${year}`,
    startDate,
    endDate,
    active: today >= startDate && today <= endDate,
    startsLater: today < startDate && today.slice(5, 7) === "11",
  }
}

export function isChristmasCutService(name: string): boolean {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()

  return ["corte", "maquina", "tesoura", "navalhado", "pezinho"].some((term) =>
    normalized.includes(term),
  )
}

export function appointmentHasChristmasCut(services: unknown): boolean {
  if (!Array.isArray(services)) return false
  return services.some(
    (service) =>
      typeof service === "object" &&
      service !== null &&
      "name" in service &&
      typeof service.name === "string" &&
      isChristmasCutService(service.name),
  )
}
