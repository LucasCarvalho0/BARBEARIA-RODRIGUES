import * as webpush from "web-push"

export function getVapidPublicKey() {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? ""
}

export function isWebPushConfigured() {
  return Boolean(
    getVapidPublicKey() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      process.env.VAPID_SUBJECT?.trim(),
  )
}

export function configureWebPush() {
  const publicKey = getVapidPublicKey()
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim()
  const subject = process.env.VAPID_SUBJECT?.trim()
  if (!publicKey || !privateKey || !subject) {
    throw new Error("Web Push não está configurado no servidor")
  }
  webpush.setVapidDetails(subject, publicKey, privateKey)
  return webpush
}

export function errorStatusCode(error: unknown) {
  if (typeof error === "object" && error !== null && "statusCode" in error) {
    const statusCode = (error as { statusCode?: unknown }).statusCode
    return typeof statusCode === "number" ? statusCode : undefined
  }
  return undefined
}
