const CLIENT_ROUTES = [
  "/inicio",
  "/agendar",
  "/meus-agendamentos",
  "/vip",
  "/perfil",
]

export function getPostAuthPath(role: string, search: string): string {
  const fallback = role === "admin" ? "/admin" : "/inicio"
  const callback = new URLSearchParams(search).get("callbackUrl")

  if (!callback || !callback.startsWith("/") || callback.startsWith("//")) {
    return fallback
  }

  try {
    const target = new URL(callback, "https://app.invalid")
    if (target.origin !== "https://app.invalid") return fallback

    const allowedRoutes = role === "admin" ? ["/admin"] : CLIENT_ROUTES
    const isAllowed = allowedRoutes.some(
      (route) => target.pathname === route || target.pathname.startsWith(`${route}/`),
    )

    return isAllowed ? `${target.pathname}${target.search}${target.hash}` : fallback
  } catch {
    return fallback
  }
}

export function getCallbackQuery(search: string): string {
  const callback = getPostAuthPath("client", search)
  return callback === "/inicio"
    ? ""
    : `?callbackUrl=${encodeURIComponent(callback)}`
}
