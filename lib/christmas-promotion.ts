export const CHRISTMAS_CAMPAIGN_KEY = "christmas_2026"
export const CHRISTMAS_PAYMENT_METHOD = "promo_natal_2026"
export const CHRISTMAS_CAMPAIGN_START = "2026-12-01"
export const CHRISTMAS_CAMPAIGN_END = "2026-12-31"
export const CHRISTMAS_CUT_GOAL = 10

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
